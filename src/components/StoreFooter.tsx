'use client'

import Link from 'next/link'

export function StoreFooter() {
  const year = new Date().getFullYear()

  return (
    <footer className="sf-root">
      {/* ── Trust strip ── */}
      <div className="sf-trust">
        <div className="sf-trust-inner">
          <div className="sf-trust-item">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            <div>
              <strong>NAFDAC Registered</strong>
              <span>All medicines certified</span>
            </div>
          </div>
          <div className="sf-trust-item">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
            <div>
              <strong>24/7 Support</strong>
              <span>Licensed pharmacists online</span>
            </div>
          </div>
          <div className="sf-trust-item">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            <div>
              <strong>Fast Delivery</strong>
              <span>Same-day in Lagos &amp; Abuja</span>
            </div>
          </div>
          <div className="sf-trust-item">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
            <div>
              <strong>Top Rated</strong>
              <span>4.9 · 12,000+ reviews</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Main columns ── */}
      <div className="sf-main">
        <div className="sf-main-inner">
          {/* Brand */}
          <div className="sf-col sf-col-brand">
            <Link href="/" className="sf-brand">
              <div className="sf-brand-mark">Rx</div>
              <div>
                <small>Trusted online pharmacy</small>
                <h3>Pharma<em>care.</em></h3>
              </div>
            </Link>
            <p className="sf-brand-desc">
              Nigeria&apos;s leading online pharmacy delivering genuine medicines, expert consultations, and wellness products to your door.
            </p>
            <div className="sf-socials">
              {/* Facebook */}
              <a href="#" aria-label="Facebook" className="sf-social-btn">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z"/></svg>
              </a>
              {/* Twitter/X */}
              <a href="#" aria-label="X / Twitter" className="sf-social-btn">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
              </a>
              {/* Instagram */}
              <a href="#" aria-label="Instagram" className="sf-social-btn">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>
              </a>
              {/* WhatsApp */}
              <a href="https://wa.me/2348100823124" aria-label="WhatsApp" className="sf-social-btn">
                <svg width="16" height="16" viewBox="0 0 32 32" fill="currentColor"><path d="M16 1C7.716 1 1 7.716 1 16c0 2.628.673 5.112 1.958 7.29L1 31l7.917-2.077A14.93 14.93 0 0016 31c8.284 0 15-6.716 15-15S24.284 1 16 1zm0 27.273a12.22 12.22 0 01-6.24-1.712l-.448-.266-4.641.972 1.155-4.52-.292-.465A12.22 12.22 0 013.727 16C3.727 9.748 8.748 4.727 16 4.727S28.273 9.748 28.273 16 23.252 28.273 16 28.273z"/><path d="M22.11 19.16c-.37-.185-2.19-1.08-2.53-1.203-.34-.124-.587-.185-.834.185-.247.37-.956 1.203-1.172 1.45-.216.247-.432.278-.802.093-.37-.185-1.563-.576-2.977-1.839-1.1-.981-1.843-2.193-2.06-2.563-.216-.37-.023-.57.162-.753.167-.166.37-.432.555-.648.185-.216.246-.37.37-.617.123-.247.061-.463-.031-.648-.093-.185-.834-2.01-1.143-2.75-.3-.72-.607-.622-.834-.633l-.71-.013c-.247 0-.648.093-.988.463s-1.296 1.266-1.296 3.088c0 1.822 1.327 3.583 1.512 3.83.185.247 2.607 3.982 6.317 5.585.883.38 1.571.608 2.108.779.886.282 1.692.242 2.33.146.71-.106 2.19-.895 2.499-1.76.308-.864.308-1.604.216-1.76-.093-.154-.34-.247-.71-.432z"/></svg>
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="sf-col">
            <h4 className="sf-col-title">Shop</h4>
            <ul className="sf-links">
              <li><Link href="/">All Medicines</Link></li>
              <li><Link href="/shop">Browse by Category</Link></li>
              <li><a href="#wellness">Vitamins &amp; Wellness</a></li>
              <li><a href="#refills">Prescription Refills</a></li>
              <li><a href="#">Baby &amp; Maternal</a></li>
              <li><a href="#">Personal Care</a></li>
            </ul>
          </div>

          {/* Services */}
          <div className="sf-col">
            <h4 className="sf-col-title">Services</h4>
            <ul className="sf-links">
              <li><a href="#consult">Teleconsultation</a></li>
              <li><Link href="/account">Upload Prescription</Link></li>
              <li><a href="#">Track My Order</a></li>
              <li><a href="#">Medication Reminders</a></li>
              <li><a href="#">Home Delivery</a></li>
              <li><a href="#">Corporate Wellness</a></li>
            </ul>
          </div>

          {/* Contact */}
          <div className="sf-col">
            <h4 className="sf-col-title">Contact Us</h4>
            <ul className="sf-contact">
              <li>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.81a19.79 19.79 0 01-3.07-8.67A2 2 0 012 .73h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.09 8.56a16 16 0 006.35 6.35l1.19-1.19a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/></svg>
                <span>+234 810 082 3124</span>
              </li>
              <li>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                <span>hello@pharmacare.ng</span>
              </li>
              <li>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
                <span>14 Adeola Odeku St,<br />Victoria Island, Lagos</span>
              </li>
            </ul>
            <a href="#consult" className="sf-cta-btn">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
              Chat with a Pharmacist
            </a>
          </div>
        </div>
      </div>

      {/* ── Bottom bar ── */}
      <div className="sf-bottom">
        <div className="sf-bottom-inner">
          <p className="sf-copyright">
            © {year} PharmaCare Ltd. All rights reserved. NAFDAC Reg. No. 01-7432.
          </p>
          <div className="sf-legal">
            <a href="#">Privacy Policy</a>
            <a href="#">Terms of Service</a>
            <a href="#">Cookie Policy</a>
            <Link href="/login">Admin</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
