'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { isConfigured, createClient } from '@/lib/supabase'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const demo = !isConfigured()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    if (demo) {
      // Demo mode — fake login
      await new Promise(r => setTimeout(r, 800))
      router.push('/admin')
      return
    }

    try {
      const supabase = createClient()
      const { error: err } = await supabase.auth.signInWithPassword({ email, password })
      if (err) {
        setError(err.message)
      } else {
        router.push('/admin')
      }
    } catch {
      setError('Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      {/* Background glows */}
      <div className="login-glow" style={{ top: '-100px', left: '-100px' }} />
      <div className="login-glow" style={{ bottom: '-100px', right: '-100px', background: 'radial-gradient(circle, rgba(168, 85, 247, 0.08) 0%, transparent 70%)' }} />

      <div className="fade-in" style={{ width: '100%', maxWidth: 420, padding: '0 20px' }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{
            width: 60, height: 60, borderRadius: 16,
            background: 'linear-gradient(135deg, var(--accent), #a855f7)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px',
            boxShadow: '0 8px 30px rgba(108, 99, 255, 0.4)',
          }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
              <path d="M9 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-4" stroke="white" strokeWidth="2" strokeLinecap="round" />
              <path d="M17 3l-8 8" stroke="white" strokeWidth="2" strokeLinecap="round" />
              <path d="M12 3h9v9" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 4 }}>PharmaAdmin</h1>
          <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>Sign in to your admin dashboard</p>
        </div>

        {/* Demo banner */}
        {demo && (
          <div style={{
            background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.3)',
            borderRadius: 10, padding: '12px 16px', marginBottom: 24,
            fontSize: 13, color: '#fcd34d', display: 'flex', alignItems: 'flex-start', gap: 8,
          }}>
            <span style={{ fontSize: 16, lineHeight: 1.3 }}>⚠️</span>
            <span>
              <strong>Demo Mode</strong> — Supabase credentials not configured.{' '}
              Any credentials will redirect to the dashboard. Set{' '}
              <code style={{ fontSize: 11, background: 'rgba(0,0,0,0.2)', padding: '1px 4px', borderRadius: 4 }}>NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
              <code style={{ fontSize: 11, background: 'rgba(0,0,0,0.2)', padding: '1px 4px', borderRadius: 4 }}>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in{' '}
              <code style={{ fontSize: 11 }}>.env.local</code> for real auth.
            </span>
          </div>
        )}

        {/* Form Card */}
        <div className="card" style={{ padding: 32 }}>
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <label className="input-label" htmlFor="email">Email address</label>
              <input
                id="email"
                type="email"
                className="input"
                placeholder="admin@pharma.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
            <div>
              <label className="input-label" htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                className="input"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>

            {error && (
              <div style={{
                background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)',
                borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#f87171',
              }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{ width: '100%', padding: '12px', fontSize: 15, marginTop: 4 }}
            >
              {loading ? (
                <>
                  <div className="spinner" style={{ width: 16, height: 16 }} />
                  <span>Signing in…</span>
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>
        </div>

        <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', marginTop: 24 }}>
          Pharmacy & Teleconsultation Admin Portal © {new Date().getFullYear()}
        </p>
      </div>
    </div>
  )
}
