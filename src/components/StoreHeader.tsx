'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCart } from '@/context/CartContext'

export function StoreHeader() {
  const { itemCount, openCart } = useCart()
  const pathname = usePathname()
  const isHome = pathname === '/'
  const isShop = pathname?.startsWith('/shop')

  return (
    <header className="store-header">
      <div className="D__rail">
        <div className="inner">
          <span className="pip">Free same-day delivery in Lagos &amp; Abuja</span>
          <span className="sep"></span>
          <span>Licensed pharmacists online — avg reply 42s</span>
          <span className="sep"></span>
          <span>24/7 emergency line</span>
          <span className="right">
            <a href="#">Track order</a>
            <span className="sep"></span>
            <a href="#">NG · ₦ NGN</a>
          </span>
        </div>
      </div>
      <div className="D__main">
        <div className="D__inner">
          <Link href="/" className="D__brand" aria-label="PharmaCare home">
            <div className="mark">Rx</div>
            <div>
              <small>Trusted online pharmacy</small>
              <h2>Pharma<em>care.</em></h2>
            </div>
          </Link>
          <nav className="D__nav">
            <Link href="/" className={isHome ? 'is-active' : ''}>Shop</Link>
            <Link href="/shop" className={isShop ? 'is-active' : ''}>All Medicines</Link>
            <a href="#consult">Consult<span className="hot">NEW</span></a>
            <a href="#refills">Refills</a>
            <a href="#wellness">Wellness</a>
          </nav>
          <div className="D__right">
            <button className="D__iconbtn" aria-label="Search">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0B1220" strokeWidth="2"><circle cx="11" cy="11" r="7"></circle><path d="M21 21l-4-4"></path></svg>
            </button>
            <button className="D__iconbtn D__cart" onClick={openCart} aria-label={`Cart — ${itemCount} items`}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0B1220" strokeWidth="1.8"><path d="M6 6h15l-2 10H8L6 6z"></path><path d="M6 6L5 3H2"></path><circle cx="10" cy="20" r="1.3"></circle><circle cx="18" cy="20" r="1.3"></circle></svg>
              {itemCount > 0 && <span className="D__cart-badge">{itemCount}</span>}
            </button>
            <Link href="/auth/login" className="D__login">Login</Link>
            <a href="#consult" className="D__appt"><span className="av">A</span>Book pharmacist</a>
            <Link href="/auth/register" className="D__register">Register</Link>
          </div>
        </div>
      </div>
    </header>
  )
}
