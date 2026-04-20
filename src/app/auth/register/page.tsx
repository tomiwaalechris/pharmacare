'use client'

import { useState } from 'react'
import Link from 'next/link'
import { isConfigured, createClient } from '@/lib/supabase'
import { StoreHeader } from '@/components/StoreHeader'
import { StoreFooter } from '@/components/StoreFooter'

export default function CustomerRegisterPage() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const demo = !isConfigured()

  const strength = (() => {
    if (!password) return 0
    let s = 0
    if (password.length >= 8) s++
    if (/[A-Z]/.test(password)) s++
    if (/[0-9]/.test(password)) s++
    if (/[^A-Za-z0-9]/.test(password)) s++
    return s
  })()
  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong'][strength]
  const strengthColor = ['', '#ef4444', '#f59e0b', '#3b82f6', '#10b981'][strength]

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (password !== confirm) { setError('Passwords do not match.'); return }
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return }
    setLoading(true)
    if (demo) {
      await new Promise(r => setTimeout(r, 900))
      setSuccess(true); setLoading(false); return
    }
    try {
      const supabase = createClient()
      const { error: err } = await supabase.auth.signUp({
        email, password,
        options: { data: { full_name: fullName, phone } },
      })
      if (err) { setError(err.message); setLoading(false) }
      else { setSuccess(true); setLoading(false) }
    } catch {
      setError('Registration failed. Please try again.')
      setLoading(false)
    }
  }

  const inputStyle = (extra?: object) => ({
    padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: 8,
    fontSize: 14, color: '#111827', outline: 'none', width: '100%',
    boxSizing: 'border-box' as const, fontFamily: 'inherit', background: '#fff',
    ...extra,
  })

  if (success) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#f8fafc', fontFamily: "'Inter', system-ui, sans-serif" }}>
        <StoreHeader />
        <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 24px' }}>
          <div style={{ width: '100%', maxWidth: 420, textAlign: 'center' }}>
            <div style={{ width: 80, height: 80, background: '#dcfce7', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', color: '#16a34a' }}>
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <h2 style={{ fontSize: 26, fontWeight: 800, color: '#111827', marginBottom: 8 }}>Account created!</h2>
            <p style={{ fontSize: 14, color: '#6b7280', marginBottom: 28, lineHeight: 1.6 }}>
              {demo ? 'Demo mode — your account is ready to use.' : <>We sent a confirmation link to <strong>{email}</strong>. Check your inbox to verify your account.</>}
            </p>
            <Link href={demo ? '/account' : '/auth/login'} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '12px 32px', background: '#2563eb', color: '#fff', fontSize: 15, fontWeight: 700, borderRadius: 8, textDecoration: 'none' }}>
              {demo ? 'Go to my account' : 'Sign in'}
            </Link>
          </div>
        </main>
        <StoreFooter />
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#f8fafc', fontFamily: "'Inter', system-ui, sans-serif" }}>
      <StoreHeader />

      <main style={{ flex: 1, display: 'flex', alignItems: 'stretch' }}>
        {/* Left brand panel */}
        <div style={{
          display: 'none',
          flex: '0 0 440px',
          background: 'linear-gradient(160deg, #1e3a8a 0%, #1d4ed8 50%, #2563eb 100%)',
          padding: '56px 48px',
          flexDirection: 'column',
          justifyContent: 'center',
        }} className="auth-left-panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 48 }}>
            <div style={{ width: 44, height: 44, background: 'rgba(255,255,255,0.2)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 15, color: '#fff' }}>Rx</div>
            <div>
              <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase', letterSpacing: '1px' }}>Trusted online pharmacy</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#fff' }}>Pharma<em style={{ fontStyle: 'italic', color: '#93c5fd' }}>care.</em></div>
            </div>
          </div>
          <h2 style={{ fontSize: 32, fontWeight: 800, color: '#fff', lineHeight: 1.25, marginBottom: 14 }}>Join 50,000+<br />Nigerians who<br />trust PharmaCare.</h2>
          <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.7)', lineHeight: 1.7, marginBottom: 36 }}>Get access to genuine medicines, prescription management, and expert pharmacist consultations.</p>
          {[
            'Free same-day delivery in Lagos & Abuja',
            'Manage prescriptions & order history',
            'Chat with licensed pharmacists 24/7',
            'Medication reminders & refill alerts',
          ].map(item => (
            <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <div style={{ width: 20, height: 20, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
              </div>
              <span style={{ fontSize: 13.5, color: 'rgba(255,255,255,0.85)' }}>{item}</span>
            </div>
          ))}
        </div>

        {/* Right form */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 24px' }}>
          <div style={{ width: '100%', maxWidth: 440 }}>

            <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#6b7280', textDecoration: 'none', marginBottom: 28 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
              Back to shop
            </Link>

            <div style={{ marginBottom: 28 }}>
              <div style={{ width: 48, height: 48, background: '#2563eb', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 15, color: '#fff', marginBottom: 18 }}>Rx</div>
              <h1 style={{ fontSize: 24, fontWeight: 800, color: '#111827', margin: '0 0 6px' }}>Create your account</h1>
              <p style={{ fontSize: 14, color: '#6b7280', margin: 0 }}>Get medicines delivered to your door</p>
            </div>

            {demo && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, padding: '11px 14px', marginBottom: 20, fontSize: 13, color: '#92400e' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4m0 4h.01"/></svg>
                Demo mode — no real account will be created.
              </div>
            )}

            <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: '28px 28px', boxShadow: '0 4px 24px rgba(0,0,0,0.07)' }}>
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

                {/* Name + Phone row */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    <label style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>Full name</label>
                    <input type="text" required autoComplete="name" placeholder="Amina Bello" value={fullName} onChange={e => setFullName(e.target.value)} style={inputStyle()}
                      onFocus={e => { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3px rgba(37,99,235,0.1)' }}
                      onBlur={e => { e.target.style.borderColor = '#e5e7eb'; e.target.style.boxShadow = 'none' }}
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    <label style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>Phone <span style={{ color: '#9ca3af', fontWeight: 400 }}>(optional)</span></label>
                    <input type="tel" autoComplete="tel" placeholder="+234 800 000 0000" value={phone} onChange={e => setPhone(e.target.value)} style={inputStyle()}
                      onFocus={e => { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3px rgba(37,99,235,0.1)' }}
                      onBlur={e => { e.target.style.borderColor = '#e5e7eb'; e.target.style.boxShadow = 'none' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <label style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>Email address</label>
                  <input type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} style={inputStyle()}
                    onFocus={e => { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3px rgba(37,99,235,0.1)' }}
                    onBlur={e => { e.target.style.borderColor = '#e5e7eb'; e.target.style.boxShadow = 'none' }}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <label style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>Password</label>
                  <div style={{ position: 'relative' }}>
                    <input type={showPw ? 'text' : 'password'} required autoComplete="new-password" placeholder="Min. 8 characters" value={password} onChange={e => setPassword(e.target.value)} style={inputStyle({ paddingRight: 42 })}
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
                  {password && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                      <div style={{ display: 'flex', gap: 3, flex: 1 }}>
                        {[1,2,3,4].map(i => (
                          <div key={i} style={{ flex: 1, height: 4, borderRadius: 99, background: strength >= i ? strengthColor : '#e5e7eb', transition: 'background .2s' }} />
                        ))}
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 600, color: strengthColor, minWidth: 36 }}>{strengthLabel}</span>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <label style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>Confirm password</label>
                  <input type={showPw ? 'text' : 'password'} required autoComplete="new-password" placeholder="••••••••" value={confirm} onChange={e => setConfirm(e.target.value)}
                    style={inputStyle({ borderColor: confirm && confirm !== password ? '#ef4444' : '#e5e7eb' })}
                    onFocus={e => { if (!confirm || confirm === password) { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3px rgba(37,99,235,0.1)' } }}
                    onBlur={e => { e.target.style.borderColor = confirm && confirm !== password ? '#ef4444' : '#e5e7eb'; e.target.style.boxShadow = 'none' }}
                  />
                </div>

                {error && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#b91c1c' }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4m0 4h.01"/></svg>
                    {error}
                  </div>
                )}

                <button type="submit" disabled={loading} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '12px', background: loading ? '#93c5fd' : '#2563eb', color: '#fff', fontSize: 15, fontWeight: 700, border: 'none', borderRadius: 8, cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'inherit', marginTop: 4 }}>
                  {loading ? <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ animation: 'spin 0.7s linear infinite' }}><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>
                    Creating account…
                  </> : 'Create Account'}
                </button>

                <p style={{ fontSize: 11.5, color: '#9ca3af', textAlign: 'center', lineHeight: 1.6, margin: 0 }}>
                  By creating an account you agree to our{' '}
                  <a href="#" style={{ color: '#2563eb', textDecoration: 'none' }}>Terms of Service</a> and{' '}
                  <a href="#" style={{ color: '#2563eb', textDecoration: 'none' }}>Privacy Policy</a>.
                </p>
              </form>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '20px 0 16px' }}>
              <div style={{ flex: 1, height: 1, background: '#e5e7eb' }} />
              <span style={{ fontSize: 12, color: '#9ca3af' }}>Already have an account?</span>
              <div style={{ flex: 1, height: 1, background: '#e5e7eb' }} />
            </div>
            <Link href="/auth/login" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '11px', background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 8, fontSize: 14, fontWeight: 600, color: '#374151', textDecoration: 'none' }}>
              Sign in instead
            </Link>

          </div>
        </div>
      </main>

      <StoreFooter />
      <style>{`
        @media (min-width: 960px) { .auth-left-panel { display: flex !important; } }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}
