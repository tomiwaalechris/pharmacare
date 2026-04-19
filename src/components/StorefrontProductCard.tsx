'use client'

import Link from 'next/link'
import { formatNaira } from '@/lib/supabase'

export interface StorefrontProduct {
  id: string
  name: string
  description: string | null
  price_cents: number
  requires_rx: boolean
  stock_qty: number
  image_urls: string[]
  categories: { name: string } | null
}

interface Props {
  product: StorefrontProduct
  onBuy: (product: StorefrontProduct) => void
  justAdded?: boolean
}

export function StorefrontProductCard({ product, onBuy, justAdded }: Props) {
  const outOfStock = product.stock_qty === 0

  return (
    <div className="store-product-card">
      {/* Clicking the image/name navigates to detail page */}
      <Link href={`/shop/${product.id}`} className="store-product-link">
        <div className="store-product-img">
          {product.image_urls[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.image_urls[0]}
              alt={product.name}
              className="store-product-image"
            />
          ) : (
            <span className="store-product-placeholder">💊</span>
          )}
          {product.requires_rx && (
            <span className="store-rx-badge">Rx</span>
          )}
        </div>

        <div className="store-product-info">
          <div className="store-product-name">{product.name}</div>
          <div className="store-product-cat">
            {product.categories?.name || 'General'}
          </div>
        </div>
      </Link>

      {/* Price + Buy stay outside the link */}
      <div className="store-product-bottom">
        <span className="store-product-price">
          {formatNaira(product.price_cents)}
        </span>
        <button
          className="store-buy-btn"
          onClick={() => onBuy(product)}
          disabled={outOfStock}
        >
          {outOfStock ? 'Out of stock' : justAdded ? '✓ Added' : 'Buy'}
        </button>
      </div>
    </div>
  )
}
