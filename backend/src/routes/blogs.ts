import { Router } from 'express'
import { z } from 'zod'
import { requireAuth, requireRole } from '../middleware/auth'
import { logActivity } from '../lib/activity'
import { query, safeJsonParse } from '../lib/db'
import { ulid } from 'ulid'

export const blogsRouter = Router()

// Admin: list posts (draft/published/archived)
blogsRouter.get('/admin/all', requireAuth, requireRole(['ADMIN']), async (req, res) => {
  const status = (req.query.status as string | undefined)?.trim()
  const q = (req.query.q as string | undefined)?.trim()
  const rows = await query<
    Array<{
      id: string
      title: string
      slug: string
      excerpt: string | null
      coverImage: string | null
      tagsJson: any
      status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
      publishedAt: Date | null
      createdAt: Date
      updatedAt: Date
    }>
  >(
    `
    SELECT
      id,
      title,
      slug,
      excerpt,
      cover_image as coverImage,
      tags_json as tagsJson,
      status,
      published_at as publishedAt,
      created_at as createdAt,
      updated_at as updatedAt
    FROM blog_posts
    WHERE 1=1
      ${status ? 'AND status = :status' : ''}
      ${
        q
          ? `AND (title LIKE :q OR slug LIKE :q OR excerpt LIKE :q OR content_md LIKE :q)`
          : ''
      }
    ORDER BY created_at DESC
    LIMIT 200
    `,
    {
      ...(status ? { status } : {}),
      ...(q ? { q: `%${q}%` } : {}),
    }
  )
  return res.json(
    rows.map((p) => ({
      ...p,
      tags: safeJsonParse<string[]>(p.tagsJson) ?? [],
    }))
  )
})

blogsRouter.get('/', async (req, res) => {
  const q = (req.query.q as string | undefined)?.trim()
  const posts = await query<
    Array<{
      id: string
      title: string
      slug: string
      excerpt: string | null
      coverImage: string | null
      tagsJson: any
      publishedAt: Date | null
    }>
  >(
    `
    SELECT
      id,
      title,
      slug,
      excerpt,
      cover_image as coverImage,
      tags_json as tagsJson,
      published_at as publishedAt
    FROM blog_posts
    WHERE status = 'PUBLISHED'
      ${q ? 'AND (title LIKE :q OR slug LIKE :q OR excerpt LIKE :q OR content_md LIKE :q)' : ''}
    ORDER BY published_at DESC
    LIMIT 50
    `,
    q ? { q: `%${q}%` } : undefined
  )
  return res.json(
    posts.map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      excerpt: p.excerpt,
      coverImage: p.coverImage,
      tags: safeJsonParse<string[]>(p.tagsJson) ?? [],
      publishedAt: p.publishedAt,
    }))
  )
})

blogsRouter.get('/:slug', async (req, res) => {
  const rows = await query<
    Array<{
      id: string
      title: string
      slug: string
      excerpt: string | null
      contentMd: string
      coverImage: string | null
      tagsJson: any
      status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
      publishedAt: Date | null
      createdAt: Date
      updatedAt: Date
    }>
  >(
    `
    SELECT
      id,
      title,
      slug,
      excerpt,
      content_md as contentMd,
      cover_image as coverImage,
      tags_json as tagsJson,
      status,
      published_at as publishedAt,
      created_at as createdAt,
      updated_at as updatedAt
    FROM blog_posts
    WHERE slug = :slug
    LIMIT 1
    `,
    { slug: req.params.slug }
  )
  const post = rows[0]
  if (!post || post.status !== 'PUBLISHED') return res.status(404).json({ message: 'Not found' })
  const { tagsJson, ...rest } = post
  return res.json({ ...rest, tags: safeJsonParse<string[]>(tagsJson) ?? [] })
})

// Admin content management
blogsRouter.post('/', requireAuth, requireRole(['ADMIN']), async (req, res) => {
  const body = z
    .object({
      title: z.string().min(2),
      slug: z.string().min(2),
      excerpt: z.string().optional(),
      contentMd: z.string().min(10),
      coverImage: z.string().url().optional(),
      tags: z.array(z.string()).optional(),
      status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
    })
    .parse(req.body)

  const id = ulid()
  const publishedAt = body.status === 'PUBLISHED' ? new Date() : null

  try {
    await query(
      `
      INSERT INTO blog_posts (id, title, slug, excerpt, content_md, cover_image, tags_json, status, published_at)
      VALUES (:id, :title, :slug, :excerpt, :contentMd, :coverImage, :tagsJson, :status, :publishedAt)
      `,
      {
        id,
        title: body.title,
        slug: body.slug,
        excerpt: body.excerpt ?? null,
        contentMd: body.contentMd,
        coverImage: body.coverImage ?? null,
        tagsJson: body.tags ? JSON.stringify(body.tags) : null,
        status: body.status,
        publishedAt,
      }
    )
  } catch (e: any) {
    if (e?.code === 'ER_DUP_ENTRY' || e?.errno === 1062) {
      return res.status(400).json({ message: 'Slug already exists' })
    }
    throw e
  }

  await logActivity(req, 'blog.create', { id })

  return res.json({
    id,
    ...body,
    coverImage: body.coverImage ?? null,
    excerpt: body.excerpt ?? null,
    tags: body.tags ?? [],
    publishedAt,
    createdAt: new Date(),
    updatedAt: new Date(),
  })
})
