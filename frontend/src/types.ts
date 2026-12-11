import { toMediaUrl } from './lib/media'

export type ApiProduct = {
  id: string
  type: 'PLANT' | 'PRODUCT'
  name: string
  slug: string
  description: string | null
  price: number
  stockQty: number
  isActive: boolean
  tags: string[]
  plantInfo: any
  images: string[]
  createdAt: string
}

// Product shape used by UI + cart (keeps image + shortInfo for display)
export type Product = {
  id: string
  type: 'PLANT' | 'PRODUCT'
  name: string
  slug: string
  price: number
  image: string
  shortInfo: string
  tags?: string[]
  plantInfo?: any
  images?: string[]
  description?: string | null
  stockQty?: number
}

export function toUiProduct(p: ApiProduct): Product {
  const first = Array.isArray(p.images) && p.images.length ? p.images[0] : null
  const img =
    toMediaUrl(first) ||
    'https://images.unsplash.com/photo-1446071103084-c257b5f70672?auto=format&fit=crop&w=1200&q=80'

  return {
    id: p.id,
    type: p.type,
    name: p.name,
    slug: p.slug,
    price: p.price,
    image: img,
    shortInfo: (p.description ?? '').slice(0, 90) || 'Fresh and healthy plant product.',
    tags: p.tags ?? [],
    plantInfo: p.plantInfo ?? undefined,
    images: (p.images ?? []).map((x) => toMediaUrl(x) ?? x),
    description: p.description,
    stockQty: p.stockQty,
  }
}
