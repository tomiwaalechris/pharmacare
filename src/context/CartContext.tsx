'use client'

import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import type { StorefrontProduct } from '@/components/StorefrontProductCard'

export interface CartItem {
  product: StorefrontProduct
  qty: number
}

interface CartContextValue {
  items: CartItem[]
  prescriptions: Record<string, File>
  addToCart: (product: StorefrontProduct) => void
  removeFromCart: (productId: string) => void
  updateQty: (productId: string, qty: number) => void
  setPrescription: (productId: string, file: File | null) => void
  clearCart: () => void
  itemCount: number
  totalCents: number
  isOpen: boolean
  openCart: () => void
  closeCart: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [prescriptions, setPrescriptions] = useState<Record<string, File>>({})
  const [isOpen, setIsOpen] = useState(false)
  const hydratedRef = useRef(false)

  // Restore cart from localStorage on mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem('pharmacare_cart')
        if (saved) {
          setItems(JSON.parse(saved) as CartItem[])
        }
      } catch {
        // ignore
      }
      hydratedRef.current = true
    }, 0)

    return () => window.clearTimeout(timer)
  }, [])

  // Persist cart to localStorage (skip before hydration)
  useEffect(() => {
    if (!hydratedRef.current) return
    try {
      localStorage.setItem('pharmacare_cart', JSON.stringify(items))
    } catch {
      // ignore
    }
  }, [items])

  const addToCart = useCallback((product: StorefrontProduct) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id)
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i,
        )
      }
      return [...prev, { product, qty: 1 }]
    })
    setIsOpen(true)
  }, [])

  const removeFromCart = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.product.id !== productId))
    setPrescriptions((prev) => {
      const next = { ...prev }
      delete next[productId]
      return next
    })
  }, [])

  const updateQty = useCallback((productId: string, qty: number) => {
    if (qty <= 0) {
      setItems((prev) => prev.filter((i) => i.product.id !== productId))
      return
    }
    setItems((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, qty } : i)),
    )
  }, [])

  const setPrescription = useCallback((productId: string, file: File | null) => {
    setPrescriptions((prev) => {
      if (!file) {
        const next = { ...prev }
        delete next[productId]
        return next
      }
      return { ...prev, [productId]: file }
    })
  }, [])

  const clearCart = useCallback(() => {
    setItems([])
    setPrescriptions({})
  }, [])

  const itemCount = items.reduce((s, i) => s + i.qty, 0)
  const totalCents = items.reduce((s, i) => s + i.product.price_cents * i.qty, 0)

  return (
    <CartContext.Provider
      value={{
        items,
        prescriptions,
        addToCart,
        removeFromCart,
        updateQty,
        setPrescription,
        clearCart,
        itemCount,
        totalCents,
        isOpen,
        openCart: () => setIsOpen(true),
        closeCart: () => setIsOpen(false),
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}
