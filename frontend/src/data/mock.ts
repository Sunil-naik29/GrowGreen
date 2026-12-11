export type ProductType = 'PLANT' | 'PRODUCT'

export type Product = {
  id: string
  type: ProductType
  name: string
  slug: string
  price: number
  image: string
  shortInfo: string
  plantInfo?: {
    sunlight: string
    watering: string
    soil: string
    difficulty: 'Easy' | 'Medium' | 'Hard'
  }
  tags?: string[]
}

export const mockProducts: Product[] = [
  {
    id: 'p1',
    type: 'PLANT',
    name: 'Monstera Deliciosa',
    slug: 'monstera-deliciosa',
    price: 799,
    image:
      'https://images.unsplash.com/photo-1524594150409-7a38c5f5a33b?auto=format&fit=crop&w=900&q=80',
    shortInfo: 'Iconic split-leaf plant for bright, indirect light.',
    plantInfo: { sunlight: 'Bright indirect', watering: 'Weekly', soil: 'Well-draining', difficulty: 'Easy' },
    tags: ['Best Seller'],
  },
  {
    id: 'p2',
    type: 'PLANT',
    name: 'Snake Plant (Sansevieria)',
    slug: 'snake-plant',
    price: 499,
    image:
      'https://images.unsplash.com/photo-1501004318641-b39e6451bec6?auto=format&fit=crop&w=900&q=80',
    shortInfo: 'Low-maintenance air purifier that thrives on neglect.',
    plantInfo: { sunlight: 'Low to bright', watering: 'Bi-weekly', soil: 'Cactus mix', difficulty: 'Easy' },
    tags: ['Air Purifier'],
  },
  {
    id: 'p3',
    type: 'PRODUCT',
    name: 'Organic Vermicompost (5kg)',
    slug: 'vermicompost-5kg',
    price: 299,
    image:
      'https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=900&q=80',
    shortInfo: 'Boost growth with nutrient-rich, odor-free compost.',
    tags: ['Soil Boost'],
  },
]

