'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { isConfigured } from '@/lib/supabase'
import Sidebar from '@/components/Sidebar'
import { ToastContainer } from '@/components/Toast'
import ThemeToggle from '@/components/ThemeToggle'

const PAGE_META: Record<string, { title: string; subtitle: string }> = {
  '/':              { title: 'Dashboard',      subtitle: 'Overview of your pharmacy platform' },
  '/products':      { title: 'Products',       subtitle: 'Manage your pharmacy inventory' },
  '/categories':    { title: 'Categories',     subtitle: 'Organise product categories' },
  '/inventory':     { title: 'Inventory',      subtitle: 'Monitor stock levels and alerts' },
  '/orders':        { title: 'Orders',         subtitle: 'Track and manage customer orders' },
  '/prescriptions': { title: 'Prescriptions',  subtitle: 'Review and approve prescriptions' },
  '/consultations': { title: 'Consultations',  subtitle: 'Monitor teleconsultation sessions' },
  '/doctors':       { title: 'Doctors',        subtitle: 'Manage doctor profiles and verification' },
  '/patients':      { title: 'Patients',       subtitle: 'View and manage patient accounts' },
  '/analytics':     { title: 'Analytics',      subtitle: 'Sales and platform performance metrics' },
  '/settings':      { title: 'Settings',       subtitle: 'Configure platform settings' },
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router   = useRouter()
  const pathname = usePathname()
  const [checking, setChecking] = useState(true)
  const [authed,   setAuthed]   = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  /* Auth check */
  useEffect(() => {
    if (!isConfigured()) {
      setAuthed(true)
      setChecking(false)
      return
    }
    import('@/lib/supabase').then(({ createClient }) => {
      createClient().auth.getSession().then(({ data }) => {
        if (data.session) setAuthed(true)
        else router.replace('/login')
        setChecking(false)
      })
    })
  }, [pathname, router])

  /* Close sidebar on route change */
  useEffect(() => { setSidebarOpen(false) }, [pathname])

  if (checking) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, background: 'var(--bg-primary)' }}>
        <div className="spinner" style={{ width: 36, height: 36 }} />
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Loading…</p>
      </div>
    )
  }
  if (!authed) return null

  const { title, subtitle } = PAGE_META[pathname] ?? { title: 'PharmaAdmin', subtitle: '' }

  return (
    <div>
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="layout-main">
        {/* ── Topbar ── */}
        <header className="topbar">
          {/* Hamburger — hidden on desktop via CSS */}
          <button
            className="hamburger-btn"
            onClick={() => setSidebarOpen(s => !s)}
            aria-label="Toggle menu"
            aria-expanded={sidebarOpen}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              {sidebarOpen
                ? <><path d="M18 6L6 18"/><path d="M6 6l12 12"/></>
                : <><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></>
              }
            </svg>
          </button>

          {/* Page title */}
          <div className="topbar-title">
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>

          {/* Right side */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginLeft: 'auto' }}>
            <ThemeToggle />

            {/* Notification bell */}
            <button
              className="btn-icon"
              style={{
                background: 'var(--bg-hover)',
                border: '1px solid var(--border)', display: 'flex', alignItems: 'center',
                justifyContent: 'center', color: 'var(--text-secondary)', position: 'relative',
              }}
              title="Notifications"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/>
              </svg>
              {/* dot */}
              <div style={{ position: 'absolute', top: 7, right: 7, width: 7, height: 7, borderRadius: '50%', background: 'var(--danger)', border: '2px solid var(--bg-secondary)' }} />
            </button>

            {/* Avatar */}
            <div className="avatar" style={{ width: 34, height: 34, fontSize: 12 }}>AD</div>
          </div>
        </header>

        {/* ── Page Content ── */}
        <main>{children}</main>
      </div>

      <ToastContainer />
    </div>
  )
}
