import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Product } from '../types'

export type CartItem = {
  product: Product
  qty: number
}

type CartState = {
  items: CartItem[]
  add: (product: Product, qty?: number) => void
  remove: (productId: string) => void
  setQty: (productId: string, qty: number) => void
  clear: () => void
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      add: (product, qty = 1) => {
        const items = [...get().items]
        const existing = items.find((x) => x.product.id === product.id)
        const max = typeof product.stockQty === 'number' ? Math.max(0, product.stockQty) : Infinity
        if (existing) {
          existing.qty = Math.min(existing.qty + qty, max)
        } else {
          items.push({ product, qty: Math.min(qty, max) })
        }
        // Remove items that are effectively unavailable
        const cleaned = items.filter((x) => x.qty > 0)
        set({ items: cleaned })
      },
      remove: (productId) => set({ items: get().items.filter((x) => x.product.id !== productId) }),
      setQty: (productId, qty) =>
        set({
          items: get()
            .items.map((x) => {
              if (x.product.id !== productId) return x
              const max = typeof x.product.stockQty === 'number' ? Math.max(0, x.product.stockQty) : Infinity
              return { ...x, qty: Math.min(Math.max(1, qty), max) }
            })
            .filter((x) => x.qty > 0),
        }),
      clear: () => set({ items: [] }),
    }),
    { name: 'gg_cart_v1' }
  )
)

export function cartTotal(items: CartItem[]) {
  return items.reduce((sum, it) => sum + it.product.price * it.qty, 0)
}
