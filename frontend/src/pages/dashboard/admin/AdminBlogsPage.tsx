import { FileText, PlusCircle, RefreshCw, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import Button from '../../../components/ui/Button'
import { Card, CardContent } from '../../../components/ui/Card'
import Input from '../../../components/ui/Input'
import { apiFetch } from '../../../lib/api'

type BlogPostRow = {
  id: string
  title: string
  slug: string
  excerpt: string | null
  coverImage: string | null
  tags: string[]
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
  publishedAt: string | null
  createdAt: string
  updatedAt: string
}

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')
}

export default function AdminBlogsPage() {
  const [loading, setLoading] = useState(false)
  const [posts, setPosts] = useState<BlogPostRow[]>([])
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'>('ALL')
  const [q, setQ] = useState('')
  const [showNew, setShowNew] = useState(false)

  // New blog form
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [coverImage, setCoverImage] = useState('')
  const [tags, setTags] = useState('')
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED' | 'ARCHIVED'>('DRAFT')
  const [contentMd, setContentMd] = useState('')

  const tagArr = useMemo(
    () =>
      tags
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean),
    [tags]
  )

  async function load() {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (statusFilter !== 'ALL') params.set('status', statusFilter)
      if (q.trim()) params.set('q', q.trim())
      const qs = params.toString() ? `?${params.toString()}` : ''
      const r = await apiFetch<BlogPostRow[]>(`/api/blogs/admin/all${qs}`)
      setPosts(Array.isArray(r) ? r : [])
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to load blog posts')
    } finally {
      setLoading(false)
    }
  }

  async function submit() {
    try {
      const slugFinal = (slug || slugify(title)).trim()
      if (!title.trim()) return toast.error('Title required')
      if (!slugFinal) return toast.error('Slug required')
      if (!contentMd.trim() || contentMd.trim().length < 10) return toast.error('Content is too short')

      await apiFetch('/api/blogs', {
        method: 'POST',
        json: {
          title: title.trim(),
          slug: slugFinal,
          excerpt: excerpt.trim() || undefined,
          contentMd: contentMd.trim(),
          coverImage: coverImage.trim() || undefined,
          tags: tagArr.length ? tagArr : undefined,
          status,
        },
      })

      toast.success('Blog post saved')
      setShowNew(false)
      setTitle('')
      setSlug('')
      setExcerpt('')
      setCoverImage('')
      setTags('')
      setStatus('DRAFT')
      setContentMd('')
      await load()
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to save blog post')
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter])

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-2xl font-semibold">Content • Blogs</div>
          <div className="mt-1 text-sm text-white/60">Create new blog posts and track published content.</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => {
              setShowNew(true)
            }}
          >
            <PlusCircle className="h-4 w-4" /> New blog post
          </Button>
          <Button variant="outline" onClick={load} disabled={loading}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-5">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div className="text-sm font-semibold">All posts</div>
            <div className="flex flex-wrap gap-2">
              {(['ALL', 'DRAFT', 'PUBLISHED', 'ARCHIVED'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`rounded-xl border px-3 py-2 text-xs transition-all ${
                    statusFilter === s
                      ? 'border-neon-cyan/30 bg-neon-cyan/10 text-white shadow-neon'
                      : 'border-white/10 bg-white/4 text-white/70 hover:bg-white/6'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3">
            <div className="relative max-w-lg">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search title, slug, content..."
                className="pl-9"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') load()
                }}
              />
            </div>
            <div className="mt-2">
              <Button size="sm" variant="outline" onClick={load} disabled={loading}>
                Search
              </Button>
            </div>
          </div>

          <div className="mt-4 grid gap-2">
            {posts.length === 0 && <div className="text-sm text-white/60">No posts</div>}
            {posts.map((p) => (
              <div
                key={p.id}
                className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-bg-900/50 p-4 md:flex-row md:items-center md:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <div className="text-sm font-semibold">{p.title}</div>
                    <div className="text-xs text-white/55">({p.status})</div>
                  </div>
                  <div className="mt-1 text-xs text-white/55">
                    /blogs/{p.slug} • {p.publishedAt ? `published ${new Date(p.publishedAt).toLocaleString()}` : 'not published'}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard?.writeText(`/blogs/${p.slug}`)
                      toast.success('Link copied')
                    }}
                  >
                    <FileText className="h-4 w-4" /> Copy link
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {showNew && (
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold">New blog post</div>
                <div className="mt-1 text-xs text-white/55">Markdown content is supported.</div>
              </div>
              <Button variant="outline" onClick={() => setShowNew(false)}>
                Close
              </Button>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <Input
                placeholder="Title"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value)
                  if (!slug) setSlug(slugify(e.target.value))
                }}
              />
              <Input placeholder="Slug (unique)" value={slug} onChange={(e) => setSlug(e.target.value)} />
              <Input placeholder="Cover image URL (optional)" value={coverImage} onChange={(e) => setCoverImage(e.target.value)} />
              <Input placeholder="Tags (comma separated)" value={tags} onChange={(e) => setTags(e.target.value)} />
              <div className="md:col-span-2">
                <Input placeholder="Excerpt (optional)" value={excerpt} onChange={(e) => setExcerpt(e.target.value)} />
              </div>
              <div className="md:col-span-2">
                <div className="text-xs text-white/60">Status</div>
                <div className="mt-2 flex gap-2">
                  {(['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const).map((s) => (
                    <Button key={s} variant={status === s ? 'primary' : 'outline'} onClick={() => setStatus(s)}>
                      {s}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="md:col-span-2">
                <div className="text-xs text-white/60">Content (Markdown)</div>
                <textarea
                  className="mt-2 min-h-[240px] w-full rounded-xl border border-white/10 bg-bg-900/70 px-4 py-3 text-sm text-white/90 outline-none transition-all duration-300 placeholder:text-white/35 focus:border-neon-cyan/35 focus:ring-2 focus:ring-neon-cyan/10"
                  placeholder="Write your blog in Markdown..."
                  value={contentMd}
                  onChange={(e) => setContentMd(e.target.value)}
                />
              </div>
            </div>

            <Button className="mt-4" onClick={submit}>
              Save blog post
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
