'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { isConfigured, createClient } from '@/lib/supabase'
import { StoreHeader } from '@/components/StoreHeader'
import { StoreFooter } from '@/components/StoreFooter'

export default function CustomerLoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPw, setShowPw] = useState(false)
  const demo = !isConfigured()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    if (demo) {
      await new Promise(r => setTimeout(r, 700))
      router.push('/account')
      return
    }
    try {
      const supabase = createClient()
      const { error: err } = await supabase.auth.signInWithPassword({ email, password })
      if (err) { setError(err.message); setLoading(false) }
      else router.push('/account')
    } catch {
      setError('Sign in failed. Please try again.')
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#f8fafc', fontFamily: "'Inter', system-ui, sans-serif" }}>
      <StoreHeader />

      <main style={{ flex: 1, display: 'flex', alignItems: 'stretch' }}>
        {/* Left — brand panel */}
        <div style={{
          display: 'none',
          flex: '0 0 460px',
          background: 'linear-gradient(160deg, #1e3a8a 0%, #1d4ed8 50%, #2563eb 100%)',
          padding: '56px 48px',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }} className="auth-left-panel">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 56 }}>
              <div style={{ width: 44, height: 44, background: 'rgba(255,255,255,0.2)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 15, color: '#fff', backdropFilter: 'blur(8px)' }}>Rx</div>
              <div>
                <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase', letterSpacing: '1px' }}>Trusted online pharmacy</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: '#fff' }}>Pharma<em style={{ fontStyle: 'italic', color: '#93c5fd' }}>care.</em></div>
              </div>
            </div>
            <h2 style={{ fontSize: 34, fontWeight: 800, color: '#fff', lineHeight: 1.25, marginBottom: 16 }}>
              Your health,<br />delivered.
            </h2>
            <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.75)', lineHeight: 1.7, marginBottom: 40 }}>
              Get genuine medicines, expert pharmacist consultations, and wellness products — right to your door.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {[
                ['🛡️', 'NAFDAC certified medicines', 'Every product is verified & licensed'],
                ['⚡', 'Same-day delivery', 'Lagos & Abuja, 7 days a week'],
                ['💬', '24/7 pharmacist support', 'Licensed professionals on call'],
              ].map(([icon, title, sub]) => (
                <div key={title} style={{ display: 'flex', alignItems: 'flex-start', gap: 14, background: 'rgba(255,255,255,0.1)', borderRadius: 12, padding: '14px 16px', backdropFilter: 'blur(4px)' }}>
                  <span style={{ fontSize: 20 }}>{icon}</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#fff', marginBottom: 2 }}>{title}</div>
                    <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)' }}>{sub}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', marginTop: 40 }}>© {new Date().getFullYear()} PharmaCare Ltd · NAFDAC Reg. 01-7432</p>
        </div>

        {/* Right — form panel */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 24px' }}>
          <div style={{ width: '100%', maxWidth: 420 }}>

            {/* Top link */}
            <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#6b7280', textDecoration: 'none', marginBottom: 32, transition: 'color .15s' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
              Back to shop
            </Link>

            {/* Heading */}
            <div style={{ marginBottom: 32 }}>
              <div style={{ width: 48, height: 48, background: '#2563eb', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 15, color: '#fff', marginBottom: 20 }}>Rx</div>
              <h1 style={{ fontSize: 26, fontWeight: 800, color: '#111827', margin: '0 0 6px' }}>Welcome back</h1>
              <p style={{ fontSize: 14, color: '#6b7280', margin: 0 }}>Sign in to your PharmaCare account</p>
            </div>

            {demo && (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, padding: '12px 14px', marginBottom: 24, fontSize: 13, color: '#92400e' }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0, marginTop: 1 }}><circle cx="12" cy="12" r="10"/><path d="M12 8v4m0 4h.01"/></svg>
                Demo mode — any credentials will sign you in.
              </div>
            )}

            {/* Card */}
            <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: '32px', boxShadow: '0 4px 24px rgba(0,0,0,0.07)' }}>
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label htmlFor="email" style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>Email address</label>
                  <input
                    id="email" type="email" required autoComplete="email"
                    placeholder="you@example.com"
                    value={email} onChange={e => setEmail(e.target.value)}
                    style={{ padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: 8, fontSize: 14, color: '#111827', outline: 'none', width: '100%', boxSizing: 'border-box', fontFamily: 'inherit' }}
                    onFocus={e => { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3px rgba(37,99,235,0.1)' }}
                    onBlur={e => { e.target.style.borderColor = '#e5e7eb'; e.target.style.boxShadow = 'none' }}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label htmlFor="password" style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>Password</label>
                    <a href="#" style={{ fontSize: 12, color: '#2563eb', textDecoration: 'none' }}>Forgot password?</a>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <input
                      id="password" type={showPw ? 'text' : 'password'} required autoComplete="current-password"
                      placeholder="••••••••"
                      value={password} onChange={e => setPassword(e.target.value)}
                      style={{ padding: '10px 42px 10px 14px', border: '1.5px solid #e5e7eb', borderRadius: 8, fontSize: 14, color: '#111827', outline: 'none', width: '100%', boxSizing: 'border-box', fontFamily: 'inherit' }}
                      onFocus={e => { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3px rgba(37,99,235,0.1)' }}
                      onBlur={e => { e.target.style.borderColor = '#e5e7eb'; e.target.style.boxShadow = 'none' }}
                    />
                    <button type="button" onClick={() => setShowPw(v => !v)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 0, display: 'flex' }}>
                      {showPw
                        ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                        : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                      }
                    </button>
                  </div>
                </div>

                {error && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#b91c1c' }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4m0 4h.01"/></svg>
                    {error}
                  </div>
                )}

                <button type="submit" disabled={loading} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '12px', background: loading ? '#93c5fd' : '#2563eb', color: '#fff', fontSize: 15, fontWeight: 700, border: 'none', borderRadius: 8, cursor: loading ? 'not-allowed' : 'pointer', transition: 'background .15s', fontFamily: 'inherit' }}>
                  {loading ? <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ animation: 'spin 0.7s linear infinite' }}><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>
                    Signing in…
                  </> : 'Sign In'}
                </button>
              </form>
            </div>

            {/* Divider + switch */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '20px 0 16px' }}>
              <div style={{ flex: 1, height: 1, background: '#e5e7eb' }} />
              <span style={{ fontSize: 12, color: '#9ca3af' }}>New to PharmaCare?</span>
              <div style={{ flex: 1, height: 1, background: '#e5e7eb' }} />
            </div>
            <Link href="/auth/register" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '11px', background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 8, fontSize: 14, fontWeight: 600, color: '#374151', textDecoration: 'none', transition: 'border-color .15s, color .15s' }}>
              Create an account
            </Link>

          </div>
        </div>
      </main>

      <StoreFooter />

      <style>{`
        @media (min-width: 900px) {
          .auth-left-panel { display: flex !important; }
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}
