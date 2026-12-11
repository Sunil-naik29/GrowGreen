import { motion } from 'framer-motion'
import {
  ArrowRight,
  Bot,
  Leaf,
  Package,
  Search,
  ShieldCheck,
  Sparkles,
  Sprout,
  Star,
  Truck,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { Link, useNavigate } from 'react-router-dom'
import BuyerAiChatWidget from '../components/BuyerAiChatWidget'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import { Card, CardContent } from '../components/ui/Card'
import Input from '../components/ui/Input'
import { apiFetch } from '../lib/api'
import { useCartStore } from '../stores/cartStore'
import type { ApiProduct, Product } from '../types'
import { toUiProduct } from '../types'

import slideDoddappa from '../assets/home-slider/doddappa.png'
import slideLohit from '../assets/home-slider/lohit.jpeg'
import slideOmkar from '../assets/home-slider/omkar.jpeg'
import slideSunil from '../assets/home-slider/sunil.jpeg'

type PublicBlog = {
  id: string
  title: string
  slug: string
  excerpt: string | null
  coverImage: string | null
  tags: string[]
  publishedAt: string | null
}

const HERO_SLIDES = [
  slideDoddappa,
  slideLohit,
  slideOmkar,
  slideSunil,
]

function pseudoRating(id: string) {
  // Stable pseudo rating 4.2–5.0 (we don't store ratings in DB yet)
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return Math.round((4.2 + (h % 80) / 100) * 10) / 10
}

function StarPicker({
  value,
  onChange,
  size = 20,
}: {
  value: number
  onChange: (v: number) => void
  size?: number
}) {
  return (
    <div className="inline-flex items-center gap-1">
      {Array.from({ length: 5 }).map((_, i) => {
        const v = i + 1
        const active = v <= value
        return (
          <button
            key={v}
            type="button"
            className="rounded-md p-1 hover:bg-white/5"
            aria-label={`Rate ${v} stars`}
            onClick={() => onChange(v)}
          >
            <Star className={active ? 'text-yellow-300' : 'text-white/30'} style={{ width: size, height: size }} />
          </button>
        )
      })}
    </div>
  )
}

export default function HomePage() {
  const navigate = useNavigate()
  const addToCart = useCartStore((s) => s.add)

  const [slide, setSlide] = useState(0)
  const [query, setQuery] = useState('')
  const [userStars, setUserStars] = useState<number>(() => {
    try {
      const raw = localStorage.getItem('gg_home_rating_stars')
      const n = raw ? Number(raw) : 0
      return Number.isFinite(n) ? Math.max(0, Math.min(5, n)) : 0
    } catch {
      return 0
    }
  })
  const [userReview, setUserReview] = useState<string>(() => {
    try {
      return localStorage.getItem('gg_home_rating_text') ?? ''
    } catch {
      return ''
    }
  })

  const [products, setProducts] = useState<Product[]>([])
  const [blogs, setBlogs] = useState<PublicBlog[]>([])
  const [loadingProducts, setLoadingProducts] = useState(false)

  useEffect(() => {
    const t = setInterval(() => setSlide((s) => (s + 1) % HERO_SLIDES.length), 4500)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    let mounted = true
    async function load() {
      setLoadingProducts(true)
      try {
        const [p, b] = await Promise.all([
          apiFetch<ApiProduct[]>('/api/products'),
          apiFetch<PublicBlog[]>('/api/blogs'),
        ])
        if (!mounted) return
        setProducts((Array.isArray(p) ? p : []).map(toUiProduct))
        setBlogs(Array.isArray(b) ? b : [])
      } catch (e: any) {
        toast.error(e?.message ?? 'Failed to load homepage data')
      } finally {
        if (mounted) setLoadingProducts(false)
      }
    }
    load()
    return () => {
      mounted = false
    }
  }, [])

  const featured = useMemo(() => products.slice(0, 12), [products])
  const popularPlants = useMemo(
    () => ['Hibiscus', 'Rose', 'Mango', 'Guava', 'Lemon', 'Tulsi'],
    []
  )
  const categories = useMemo(
    () => [
      { label: 'Flower Plants', emoji: '🌺', q: 'flower' },
      { label: 'Fruit Plants', emoji: '🥭', q: 'fruit' },
      { label: 'Medicinal Plants', emoji: '🌿', q: 'medicinal' },
      { label: 'Shade Trees', emoji: '🌳', q: 'shade tree' },
      { label: 'Indoor Plants', emoji: '🪴', q: 'indoor' },
      { label: 'Agricultural Crops', emoji: '🌾', q: 'crop' },
    ],
    []
  )

  const defaultReviews = useMemo(
    () => [
      { stars: 5, text: 'Healthy plants and excellent packaging.', by: 'Verified buyer' },
      { stars: 5, text: 'AI assistant helped identify my plant disease.', by: 'Verified buyer' },
      { stars: 5, text: 'Fast delivery. Great quality and support.', by: 'Verified buyer' },
    ],
    []
  )

  const allReviews = useMemo(() => {
    const extra =
      userStars > 0
        ? [{ stars: userStars, text: userReview?.trim() || 'Great experience with GrowGreen!', by: 'You' }]
        : []
    return [...extra, ...defaultReviews]
  }, [defaultReviews, userStars, userReview])

  const avgStars = useMemo(() => {
    if (!allReviews.length) return 0
    const sum = allReviews.reduce((s, r) => s + (r.stars ?? 0), 0)
    return Math.round((sum / allReviews.length) * 10) / 10
  }, [allReviews])

  return (
    <div className="grid gap-12">
      {/* 1) HERO */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-white/6 via-white/4 to-transparent shadow-[0_1px_0_rgba(255,255,255,0.08)_inset]">
        <div className="absolute inset-0 opacity-60 [mask-image:radial-gradient(520px_circle_at_30%_10%,black,transparent)]">
          <div className="absolute -left-20 -top-20 h-80 w-80 rounded-full bg-neon-green/20 blur-3xl" />
          <div className="absolute right-0 top-0 h-80 w-80 rounded-full bg-neon-cyan/18 blur-3xl" />
        </div>

        <div className="relative">
          {/* Hero content overlay */}
          <div className="px-6 pt-6 md:px-12 md:pt-8">
            <div className="w-full max-w-6xl">
              <div className="max-w-3xl rounded-3xl border border-white/10 bg-bg-950/35 p-6 backdrop-blur-xl md:p-8">
                <Badge className="w-fit border-neon-green/25 bg-neon-green/10 text-white">
                  <Sparkles className="h-3.5 w-3.5 text-neon-green" />
                  Plant nursery + farming guidance
                </Badge>

                <h1 className="mt-4 text-balance text-3xl font-semibold tracking-tight md:text-6xl">
                  Grow Green, Grow Healthy – Your Trusted Plant Nursery &amp; Farming Companion
                </h1>
                <p className="mt-3 max-w-2xl text-pretty text-base text-white/75 md:text-lg">
                  Buy quality plants, get expert farming guidance, and grow naturally with GrowGreen.
                </p>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <Button size="lg" onClick={() => navigate('/catalog')}>
                    🌱 Shop Plants <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => {
                      const el = document.getElementById('ai-assistant')
                      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
                      else navigate('/search')
                    }}
                  >
                    🤖 Ask AI Plant Assistant
                  </Button>
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                  {[
                    {
                      icon: <ShieldCheck className="h-4 w-4 text-neon-cyan" />,
                      title: 'Trusted sellers',
                      desc: 'Verified listing workflow.',
                    },
                    { icon: <Truck className="h-4 w-4 text-neon-green" />, title: 'Fast delivery', desc: 'Safe packing for plants.' },
                    { icon: <Leaf className="h-4 w-4 text-neon-violet" />, title: 'Organic focus', desc: 'Sustainable growing tips.' },
                  ].map((x) => (
                    <div key={x.title} className="rounded-2xl border border-white/10 bg-bg-900/40 p-4">
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        {x.icon} {x.title}
                      </div>
                      <div className="mt-1 text-xs text-white/60">{x.desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

          {/* Large horizontal slideshow */}
          <motion.div
            className="relative h-[360px] w-full overflow-hidden bg-bg-900 md:h-[460px]"
            key={slide}
            initial={{ opacity: 0.0, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            <img
              className="h-full w-full object-contain"
              src={HERO_SLIDES[slide]}
              alt="GrowGreen slideshow"
              width={1200}
              height={750}
              loading="lazy"
            />
          </motion.div>

          <div className="flex items-center gap-2 p-4">
            {HERO_SLIDES.map((_, i) => (
              <button
                key={i}
                type="button"
                className={
                  'h-2.5 w-2.5 rounded-full border border-white/20 transition ' +
                  (i === slide ? 'bg-neon-green/80' : 'bg-white/10 hover:bg-white/20')
                }
                aria-label={`Slide ${i + 1}`}
                onClick={() => setSlide(i)}
              />
            ))}
            <span className="ml-2 text-xs text-white/60">Auto</span>
          </div>

          </div>
        </div>
      </section>

      {/* 2) SEARCH BAR */}
      <section className="grid gap-3">
        <div className="text-lg font-semibold">Search</div>
        <div className="relative max-w-2xl">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Plants, Seeds, Fertilizers..."
            className="pl-9"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const q = query.trim()
                navigate(q ? `/catalog?q=${encodeURIComponent(q)}` : '/catalog')
              }
            }}
          />
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-white/60">
          {['Hibiscus', 'Mango Plant', 'Rose Plant', 'Organic Fertilizer'].map((x) => (
            <button
              key={x}
              type="button"
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1 hover:bg-white/10"
              onClick={() => navigate(`/catalog?q=${encodeURIComponent(x)}`)}
            >
              {x}
            </button>
          ))}
        </div>
      </section>

      {/* 3) CATEGORIES */}
      <section className="grid gap-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="text-lg font-semibold">Categories</div>
            <div className="mt-1 text-sm text-white/60">Explore plants by type.</div>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('/catalog')}>
            View all
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <button
              key={c.label}
              type="button"
              className="text-left"
              onClick={() => navigate(`/catalog?q=${encodeURIComponent(c.q)}`)}
            >
              <Card className="hover:shadow-neon">
                <CardContent className="pt-5">
                  <div className="flex items-center justify-between">
                    <div className="text-base font-semibold">
                      <span className="mr-2">{c.emoji}</span>
                      {c.label}
                    </div>
                    <ArrowRight className="h-4 w-4 text-white/40" />
                  </div>
                  <div className="mt-2 text-sm text-white/65">Browse {c.label.toLowerCase()} and best sellers.</div>
                </CardContent>
              </Card>
            </button>
          ))}
        </div>
      </section>

      {/* 4) FEATURED PRODUCTS */}
      <section className="grid gap-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="text-lg font-semibold">Featured Products</div>
            <div className="mt-1 text-sm text-white/60">Best-selling plants and nursery essentials.</div>
            <div className="mt-1 text-xs text-white/45">
              {loadingProducts ? 'Loading products…' : `${featured.length} featured`}
            </div>
          </div>
          <Button size="sm" onClick={() => navigate('/catalog')}>
            Shop now <ArrowRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((p, idx) => {
            const rating = pseudoRating(p.id)
            const out = typeof p.stockQty === 'number' && p.stockQty <= 0
            return (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              >
                <Card className="overflow-hidden hover:shadow-neon">
                  <Link to={`/p/${p.slug}`} className="block">
                    <div className="relative aspect-[4/3] overflow-hidden">
                      <img
                        className="h-full w-full object-cover"
                        src={p.image}
                        alt={p.name}
                        width={1200}
                        height={750}
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-bg-950/75 via-transparent to-transparent" />
                      <div className="absolute left-3 top-3 flex gap-2">
                        <Badge className="border-neon-cyan/25 bg-neon-cyan/10">{p.type}</Badge>
                        {out && <Badge className="border-red-500/25 bg-red-500/10 text-red-200">Out of stock</Badge>}
                      </div>
                    </div>
                  </Link>

                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="line-clamp-1 text-base font-semibold">{p.name}</div>
                        <div className="mt-1 line-clamp-2 text-sm text-white/60">{p.shortInfo}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-semibold text-neon-green">₹{p.price}</div>
                        <div className="mt-1 inline-flex items-center gap-1 text-xs text-white/70">
                          <Star className="h-3.5 w-3.5 text-yellow-300" />
                          {rating}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <Button
                        size="sm"
                        disabled={out}
                        onClick={() => {
                          addToCart(p, 1)
                          toast.success('Added to cart')
                        }}
                      >
                        Add to Cart
                      </Button>
                      <Link className="text-sm text-white/70 hover:text-white" to={`/p/${p.slug}`}>
                        View details →
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )
          })}
        </div>
      </section>

      {/* 5) WHY CHOOSE */}
      <section className="grid gap-4">
        <div>
          <div className="text-lg font-semibold">Why Choose GrowGreen?</div>
          <div className="mt-1 text-sm text-white/60">Quality, guidance, delivery, and sustainability.</div>
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          {[
            {
              icon: <Sprout className="h-5 w-5 text-neon-green" />,
              title: 'Quality Plants',
              desc: 'Healthy nursery-grown plants.',
            },
            {
              icon: <Bot className="h-5 w-5 text-neon-cyan" />,
              title: 'Expert Guidance',
              desc: 'Plant care and farming support.',
            },
            {
              icon: <Truck className="h-5 w-5 text-neon-violet" />,
              title: 'Fast Delivery',
              desc: 'Safe packaging and quick shipping.',
            },
            {
              icon: <Leaf className="h-5 w-5 text-neon-green" />,
              title: 'Organic Farming',
              desc: 'Promoting sustainable agriculture.',
            },
          ].map((x) => (
            <Card key={x.title} className="hover:shadow-neon">
              <CardContent className="pt-5">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  {x.icon} {x.title}
                </div>
                <div className="mt-2 text-sm text-white/65">{x.desc}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* 6) AI ASSISTANT */}
      <section id="ai-assistant" className="grid gap-4 md:grid-cols-[1fr_1fr] md:items-start scroll-mt-24">
        <div className="grid gap-3">
          <div className="text-lg font-semibold">Ask GrowGreen AI</div>
          <div className="text-sm text-white/60">
            Get instant farming and plant care advice. Examples:
          </div>
          <div className="grid gap-2 text-sm text-white/70">
            {[
              'Why are my leaves turning yellow?',
              'Which plant grows best in Karnataka?',
              'How much water does hibiscus need?',
              'Organic fertilizer recommendations.',
            ].map((x) => (
              <div key={x} className="rounded-2xl border border-white/10 bg-bg-900/40 p-3">
                {x}
              </div>
            ))}
          </div>
          <div className="text-xs text-white/45">
            Note: AI replies are informational—confirm for commercial farming decisions.
          </div>
        </div>
        <BuyerAiChatWidget product={{}} />
      </section>

      {/* 7) POPULAR PLANTS */}
      <section className="grid gap-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="text-lg font-semibold">Popular Plants</div>
            <div className="mt-1 text-sm text-white/60">Trending picks customers love.</div>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('/catalog')}>
            Explore catalog
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          {popularPlants.map((p) => (
            <button
              key={p}
              type="button"
              className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/75 hover:bg-white/10"
              onClick={() => navigate(`/catalog?q=${encodeURIComponent(p)}`)}
            >
              {p}
            </button>
          ))}
        </div>
      </section>

      {/* 8) FARMING KNOWLEDGE */}
      <section className="grid gap-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="text-lg font-semibold">Farming Knowledge</div>
            <div className="mt-1 text-sm text-white/60">Guides and tips to grow better.</div>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('/search')}>
            View all tips
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {(blogs ?? []).slice(0, 4).map((b) => (
            <Card key={b.id} className="hover:shadow-neon">
              <CardContent className="pt-5">
                <div className="text-base font-semibold">{b.title}</div>
                <div className="mt-2 text-sm text-white/65">{b.excerpt ?? 'Practical plant care and farming tips.'}</div>
                <div className="mt-3 text-xs text-white/45">Find more in Search → Blogs</div>
              </CardContent>
            </Card>
          ))}
          {blogs.length === 0 && (
            <div className="rounded-2xl border border-white/10 bg-bg-900/40 p-5 text-sm text-white/65">
              No blogs yet. Admin can publish blogs from the Admin panel.
            </div>
          )}
        </div>
      </section>

      {/* 9) REVIEWS */}
      <section className="grid gap-4">
        <div>
          <div className="text-lg font-semibold">Customer Reviews</div>
          <div className="mt-1 text-sm text-white/60">
            Real feedback from gardeners &amp; farmers. Average rating: <span className="text-white">{avgStars}</span> / 5
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {/* rating form */}
          <Card className="hover:shadow-neon md:col-span-1">
            <CardContent className="pt-5">
              <div className="text-sm font-semibold">Rate GrowGreen</div>
              <div className="mt-2 text-sm text-white/65">Tap stars to rate and share your feedback.</div>

              <div className="mt-3">
                <StarPicker value={userStars} onChange={(v) => setUserStars(v)} />
                {userStars > 0 && <div className="mt-1 text-xs text-white/55">You selected {userStars} / 5</div>}
              </div>

              <div className="mt-3">
                <Input
                  value={userReview}
                  onChange={(e) => setUserReview(e.target.value)}
                  placeholder="Write a short review (optional)…"
                />
              </div>

              <div className="mt-3 flex gap-2">
                <Button
                  size="sm"
                  onClick={() => {
                    if (userStars <= 0) return toast.error('Please select a star rating')
                    try {
                      localStorage.setItem('gg_home_rating_stars', String(userStars))
                      localStorage.setItem('gg_home_rating_text', userReview)
                    } catch {
                      // ignore
                    }
                    toast.success('Thanks for your rating!')
                  }}
                >
                  Submit
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setUserStars(0)
                    setUserReview('')
                    try {
                      localStorage.removeItem('gg_home_rating_stars')
                      localStorage.removeItem('gg_home_rating_text')
                    } catch {
                      // ignore
                    }
                  }}
                >
                  Reset
                </Button>
              </div>
              <div className="mt-2 text-xs text-white/45">Saved locally in your browser.</div>
            </CardContent>
          </Card>

          {/* reviews list */}
          <div className="grid gap-4 md:col-span-2 md:grid-cols-2">
            {allReviews.slice(0, 4).map((r, i) => (
              <Card key={i} className="hover:shadow-neon">
                <CardContent className="pt-5">
                  <div className="flex items-center gap-1 text-yellow-300">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4" style={{ opacity: idx < r.stars ? 1 : 0.25 }} />
                    ))}
                  </div>
                  <div className="mt-3 text-sm text-white/75">“{r.text}”</div>
                  <div className="mt-2 text-xs text-white/45">{r.by}</div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 10) STATS + 11) OFFER */}
      <section className="grid gap-4 md:grid-cols-[1fr_1fr]">
        <Card className="hover:shadow-neon">
          <CardContent className="pt-5">
            <div className="text-lg font-semibold">GrowGreen in numbers</div>
            <div className="mt-4 grid grid-cols-2 gap-4">
              {[
                { label: 'Plants Sold', value: '5000+' },
                { label: 'Happy Farmers', value: '1000+' },
                { label: 'Plant Varieties', value: '100+' },
                { label: 'AI Support', value: '24/7' },
              ].map((x) => (
                <div key={x.label} className="rounded-2xl border border-white/10 bg-bg-900/40 p-4">
                  <div className="text-2xl font-semibold text-neon-green">{x.value}</div>
                  <div className="mt-1 text-xs text-white/60">{x.label}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-neon-green/25 bg-gradient-to-br from-neon-green/10 via-white/4 to-transparent hover:shadow-neon">
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Package className="h-4 w-4 text-neon-green" />
              Special Offer
            </div>
            <div className="mt-3 text-2xl font-semibold">🌱 Flat 20% Off on Flower Plants</div>
            <div className="mt-2 text-sm text-white/70">Limited-time deal on selected nursery items.</div>
            <Button className="mt-5" onClick={() => navigate('/catalog?q=flower')}>
              Shop Now <ArrowRight className="h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      </section>

      {/* 12) ABOUT + 13) CONTACT */}
      <section className="grid gap-4 md:grid-cols-2 md:items-start">
        <Card className="hover:shadow-neon">
          <CardContent className="pt-5">
            <div className="text-lg font-semibold">About GrowGreen</div>
            <div className="mt-2 text-sm text-white/70">
              GrowGreen is an agriculture and plant nursery platform helping farmers and gardeners purchase healthy
              plants, receive expert guidance, and practice sustainable farming.
            </div>
            <div className="mt-4 grid gap-2 text-sm text-white/70">
              <div className="flex items-center gap-2">
                <Sprout className="h-4 w-4 text-neon-green" /> Plants, seeds, fertilizers, tools
              </div>
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-neon-cyan" /> AI assistant for care &amp; farming questions
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-neon-violet" /> Verified seller workflow for trust
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-neon">
          <CardContent className="pt-5">
            <div className="text-lg font-semibold">Contact</div>
            <div className="mt-2 text-sm text-white/70">Need help? Reach us anytime.</div>
            <div className="mt-4 grid gap-2 text-sm text-white/70">
              <div>Phone: +91 90000 00000</div>
              <div>Email: support@growgreen.com</div>
              <div>Address: GrowGreen Nursery, India</div>
            </div>
            <div className="mt-5">
              <Button variant="outline" onClick={() => navigate('/search')}>
                Open Search / Help
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Extra features (coming soon) */}
      <section className="grid gap-4">
        <div className="text-lg font-semibold">Coming Soon</div>
        <div className="grid gap-4 md:grid-cols-4">
          {[
            { title: 'Weather Widget', desc: 'Local farming weather insights.' },
            { title: 'Disease Detection', desc: 'Upload leaf photo → AI diagnosis.' },
            { title: 'Care Calendar', desc: 'Watering & fertilizing reminders.' },
            { title: 'Multi-language', desc: 'English • Kannada • Hindi.' },
          ].map((x) => (
            <Card key={x.title} className="hover:shadow-neon">
              <CardContent className="pt-5">
                <div className="text-sm font-semibold">{x.title}</div>
                <div className="mt-2 text-sm text-white/65">{x.desc}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  )
}
