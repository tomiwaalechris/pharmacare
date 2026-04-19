'use client'

import { useCart } from '@/context/CartContext'
import { formatNaira } from '@/lib/supabase'

const WA_NUMBER = '2348100823124'

export function CartDrawer() {
  const {
    items,
    prescriptions,
    isOpen,
    closeCart,
    removeFromCart,
    updateQty,
    setPrescription,
    clearCart,
    totalCents,
    itemCount,
  } = useCart()

  if (!isOpen) return null

  const rxItems = items.filter((i) => i.product.requires_rx)
  const hasMissingRx = rxItems.some((i) => !prescriptions[i.product.id])

  function buildMessage() {
    const lines: string[] = [
      'Hello PharmaCare! 👋',
      '',
      'I would like to place an order:',
      '',
    ]

    items.forEach(({ product, qty }) => {
      const line = `💊 ${product.name} × ${qty} — ${formatNaira(product.price_cents * qty)}`
      lines.push(line)
    })

    lines.push('')
    lines.push(`*Total: ${formatNaira(totalCents)}*`)
    lines.push('')

    if (rxItems.length > 0) {
      lines.push(
        `⚠️ Prescription required for: ${rxItems.map((i) => i.product.name).join(', ')}`,
      )
      lines.push('📄 I will send my prescription in this chat.')
      lines.push('')
    }

    lines.push('Please confirm availability and delivery details. Thank you!')
    return encodeURIComponent(lines.join('\n'))
  }

  function handleCheckout() {
    window.open(`https://wa.me/${WA_NUMBER}?text=${buildMessage()}`, '_blank')
  }

  return (
    <>
      {/* Backdrop */}
      <div className="cart-overlay" onClick={closeCart} />

      {/* Drawer */}
      <aside className="cart-drawer">
        {/* Header */}
        <div className="cart-header">
          <h2>Your Cart ({itemCount})</h2>
          <button onClick={closeCart} aria-label="Close cart" className="cart-close-btn">
            ✕
          </button>
        </div>

        {items.length === 0 ? (
          <div className="cart-empty">
            <span>🛒</span>
            <p>Your cart is empty</p>
            <button className="cart-continue-btn" onClick={closeCart}>
              Continue shopping
            </button>
          </div>
        ) : (
          <>
            {/* Items */}
            <div className="cart-items">
              {items.map(({ product, qty }) => (
                <div key={product.id} className="cart-item">
                  {/* Thumbnail */}
                  <div className="cart-item-img">
                    {product.image_urls[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={product.image_urls[0]} alt={product.name} />
                    ) : (
                      '💊'
                    )}
                  </div>

                  {/* Info */}
                  <div className="cart-item-info">
                    <div className="cart-item-name">
                      {product.name}
                      {product.requires_rx && (
                        <span className="cart-rx-chip">Rx</span>
                      )}
                    </div>

                    <div className="cart-item-price">
                      {formatNaira(product.price_cents * qty)}
                      <span className="cart-unit-price">
                        {' '}· ₦{(product.price_cents / 100).toLocaleString()} each
                      </span>
                    </div>

                    {/* Qty controls */}
                    <div className="cart-qty-row">
                      <button
                        onClick={() => updateQty(product.id, qty - 1)}
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span>{qty}</span>
                      <button
                        onClick={() => updateQty(product.id, qty + 1)}
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                      <button
                        className="cart-remove-btn"
                        onClick={() => removeFromCart(product.id)}
                      >
                        Remove
                      </button>
                    </div>

                    {/* Prescription upload for Rx items */}
                    {product.requires_rx && (
                      <div className="cart-rx-section">
                        <label className="cart-rx-label">
                          {prescriptions[product.id] ? (
                            <>
                              ✅ <strong>{prescriptions[product.id].name}</strong>
                            </>
                          ) : (
                            <>📄 Upload prescription</>
                          )}
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            style={{ display: 'none' }}
                            onChange={(e) =>
                              setPrescription(product.id, e.target.files?.[0] || null)
                            }
                          />
                        </label>
                        {prescriptions[product.id] && (
                          <button
                            className="cart-rx-remove"
                            onClick={() => setPrescription(product.id, null)}
                            aria-label="Remove prescription"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="cart-footer">
              {hasMissingRx && (
                <div className="cart-rx-notice">
                  ⚠️ Some items require a prescription. Upload above or send it via WhatsApp after checkout.
                </div>
              )}

              <div className="cart-total-row">
                <span>Total</span>
                <strong>{formatNaira(totalCents)}</strong>
              </div>

              <button className="cart-checkout-btn" onClick={handleCheckout}>
                <WhatsAppIcon />
                Checkout via WhatsApp
              </button>

              <button className="cart-clear-btn" onClick={clearCart}>
                Clear cart
              </button>
            </div>
          </>
        )}
      </aside>
    </>
  )
}

function WhatsAppIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 32 32"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M16 1C7.716 1 1 7.716 1 16c0 2.628.673 5.112 1.958 7.29L1 31l7.917-2.077A14.93 14.93 0 0016 31c8.284 0 15-6.716 15-15S24.284 1 16 1zm0 27.273a12.22 12.22 0 01-6.24-1.712l-.448-.266-4.641.972 1.155-4.52-.292-.465A12.22 12.22 0 013.727 16C3.727 9.748 8.748 4.727 16 4.727S28.273 9.748 28.273 16 23.252 28.273 16 28.273z" />
      <path d="M22.11 19.16c-.37-.185-2.19-1.08-2.53-1.203-.34-.124-.587-.185-.834.185-.247.37-.956 1.203-1.172 1.45-.216.247-.432.278-.802.093-.37-.185-1.563-.576-2.977-1.839-1.1-.981-1.843-2.193-2.06-2.563-.216-.37-.023-.57.162-.753.167-.166.37-.432.555-.648.185-.216.246-.37.37-.617.123-.247.061-.463-.031-.648-.093-.185-.834-2.01-1.143-2.75-.3-.72-.607-.622-.834-.633l-.71-.013c-.247 0-.648.093-.988.463s-1.296 1.266-1.296 3.088c0 1.822 1.327 3.583 1.512 3.83.185.247 2.607 3.982 6.317 5.585.883.38 1.571.608 2.108.779.886.282 1.692.242 2.33.146.71-.106 2.19-.895 2.499-1.76.308-.864.308-1.604.216-1.76-.093-.154-.34-.247-.71-.432z" />
    </svg>
  )
}
