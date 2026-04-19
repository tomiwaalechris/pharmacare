'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import DashboardLayout from '@/components/DashboardLayout'
import { isConfigured, formatNaira, formatDateTime } from '@/lib/supabase'

const MOCK = {
  stats: {
    totalRevenue: 12874500,
    totalOrders: 347,
    activeProducts: 128,
    pendingPrescriptions: 23,
    activeConsultations: 8,
    totalPatients: 1204,
    totalDoctors: 19,
    lowStockItems: 7,
  },
  recentOrders: [
    {
      id: 'a1b2c3d4',
      status: 'processing',
      total_cents: 450000,
      placed_at: new Date(Date.now() - 12 * 60000).toISOString(),
      patient: 'Amina Bello',
    },
    {
      id: 'e5f6g7h8',
      status: 'pending',
      total_cents: 220000,
      placed_at: new Date(Date.now() - 40 * 60000).toISOString(),
      patient: 'Chukwuemeka Ike',
    },
    {
      id: 'i9j0k1l2',
      status: 'delivered',
      total_cents: 1100000,
      placed_at: new Date(Date.now() - 90 * 60000).toISOString(),
      patient: 'Fatima Musa',
    },
    {
      id: 'm3n4o5p6',
      status: 'shipped',
      total_cents: 300000,
      placed_at: new Date(Date.now() - 3 * 3600000).toISOString(),
      patient: 'David Okafor',
    },
    {
      id: 'q7r8s9t0',
      status: 'cancelled',
      total_cents: 85000,
      placed_at: new Date(Date.now() - 5 * 3600000).toISOString(),
      patient: 'Grace Adeyemi',
    },
  ],
  recentRx: [
    {
      id: 'rx001',
      status: 'uploaded',
      patient: 'Ibrahim Aliyu',
      created_at: new Date(Date.now() - 20 * 60000).toISOString(),
    },
    {
      id: 'rx002',
      status: 'reviewing',
      patient: 'Ngozi Obi',
      created_at: new Date(Date.now() - 55 * 60000).toISOString(),
    },
    {
      id: 'rx003',
      status: 'approved',
      patient: 'Yusuf Ahmed',
      created_at: new Date(Date.now() - 2 * 3600000).toISOString(),
    },
  ],
  chartData: [42, 65, 38, 80, 55, 93, 70, 88, 62, 75, 91, 68],
  chartLabels: ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'],
}

const STATUS_COLOR: Record<string, string> = {
  pending: '#f59e0b',
  processing: '#6c63ff',
  shipped: '#38bdf8',
  delivered: '#22c55e',
  cancelled: '#ef4444',
  uploaded: '#f59e0b',
  reviewing: '#38bdf8',
  approved: '#22c55e',
  rejected: '#ef4444',
}

export default function AdminHomePage() {
  const [stats, setStats] = useState(MOCK.stats)
  const [orders, setOrders] = useState(MOCK.recentOrders)
  const [rxs, setRxs] = useState(MOCK.recentRx)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (isConfigured()) loadReal()
    else setTimeout(() => setLoading(false), 500)
  }, [])

  const loadReal = async () => {
    try {
      const { createClient } = await import('@/lib/supabase')
      const sb = createClient()
      const [{ count: oc }, { count: pc }, { count: rxc }, { count: cc }, { count: ptc }, { count: dc }, { data: ord }, { data: prx }] =
        await Promise.all([
          sb.from('orders').select('*', { count: 'exact', head: true }),
          sb.from('products').select('*', { count: 'exact', head: true }).eq('active', true),
          sb.from('prescriptions').select('*', { count: 'exact', head: true }).eq('status', 'uploaded'),
          sb.from('consultations').select('*', { count: 'exact', head: true }).in('status', ['ongoing', 'accepted']),
          sb.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'patient'),
          sb.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'doctor'),
          sb.from('orders').select('id,status,total_cents,placed_at,user_id').order('placed_at', { ascending: false }).limit(5),
          sb.from('prescriptions').select('id,status,created_at,user_id').order('created_at', { ascending: false }).limit(3),
        ])
      const { data: rev } = await sb.from('orders').select('total_cents').eq('payment_status', 'paid')
      setStats({
        totalRevenue: rev?.reduce((s, o) => s + (o.total_cents || 0), 0) || 0,
        totalOrders: oc || 0,
        activeProducts: pc || 0,
        pendingPrescriptions: rxc || 0,
        activeConsultations: cc || 0,
        totalPatients: ptc || 0,
        totalDoctors: dc || 0,
        lowStockItems: 0,
      })
      setOrders((ord || []).map((o) => ({ ...o, patient: o.user_id?.slice(-6) || '—' })))
      setRxs((prx || []).map((r) => ({ ...r, patient: r.user_id?.slice(-6) || '—' })))
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  const chartMax = Math.max(...MOCK.chartData)

  const statItems = [
    { className: 'accent', icon: '💰', label: 'Total Revenue', value: formatNaira(stats.totalRevenue), sub: 'Paid orders' },
    { className: 'info', icon: '📦', label: 'Total Orders', value: stats.totalOrders.toString(), sub: 'All time' },
    { className: 'success', icon: '🧪', label: 'Active Products', value: stats.activeProducts.toString(), sub: 'In inventory' },
    {
      className: 'warning',
      icon: '🔖',
      label: 'Pending Rx',
      value: stats.pendingPrescriptions.toString(),
      sub: 'Awaiting review',
      urgent: stats.pendingPrescriptions > 5,
    },
    { className: 'accent', icon: '💬', label: 'Consultations', value: stats.activeConsultations.toString(), sub: 'Ongoing / accepted' },
    { className: 'success', icon: '👩‍⚕️', label: 'Doctors', value: stats.totalDoctors.toString(), sub: 'On platform' },
    { className: 'info', icon: '🧑‍💼', label: 'Patients', value: stats.totalPatients.toString(), sub: 'Registered' },
    {
      className: 'danger',
      icon: '⚠️',
      label: 'Low Stock',
      value: stats.lowStockItems.toString(),
      sub: 'Below threshold',
      urgent: stats.lowStockItems > 0,
    },
  ]

  return (
    <DashboardLayout>
      <div className="page-content">
        <div className="page-title-block">
          <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: -0.03 }}>Admin Overview</h1>
          <p style={{ marginTop: 4, color: 'var(--text-muted)', fontSize: 13 }}>
            Monitor orders, prescriptions and consultations across your online clinic.
          </p>
        </div>

        <div className="grid-stats">
          {statItems.map((s) => (
            <div key={s.label} className={`stat-card ${s.className}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <span className="stat-icon">{s.icon}</span>
                {s.urgent && (
                  <div
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: 'var(--danger)',
                      boxShadow: '0 0 6px var(--danger)',
                      animation: 'pulse 1.5s infinite',
                    }}
                  />
                )}
              </div>
              <div className="stat-value">{loading ? '…' : s.value}</div>
              <div className="stat-label">{s.label}</div>
              <div className="stat-sub">{s.sub}</div>
            </div>
          ))}
        </div>

        <div className="grid-chart">
          <div className="card" style={{ padding: '20px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 18,
              }}
            >
              <div>
                <h3 style={{ fontSize: 15, fontWeight: 700 }}>Revenue Overview</h3>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Last 12 months</p>
              </div>
              <span className="badge badge-success">+18.4%</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 100 }}>
              {MOCK.chartData.map((v, i) => (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    borderRadius: '4px 4px 0 0',
                    background:
                      i === MOCK.chartData.length - 1
                        ? 'linear-gradient(to top, var(--accent), var(--accent-light))'
                        : 'var(--accent-glow)',
                    height: `${(v / chartMax) * 100}%`,
                    minHeight: 4,
                    transition: 'opacity .2s',
                    cursor: 'pointer',
                  }}
                  title={`${MOCK.chartLabels[i]}`}
                />
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10 }}>
              {MOCK.chartLabels.map((l, i) => (
                <span key={i} style={{ fontSize: 9, color: 'var(--text-muted)', flex: 1, textAlign: 'center' }}>
                  {l}
                </span>
              ))}
            </div>
          </div>

          <div className="card" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 18 }}>Order Breakdown</h3>
            {[
              { label: 'Delivered', value: 58, color: '#22c55e' },
              { label: 'Processing', value: 22, color: '#6c63ff' },
              { label: 'Shipped', value: 12, color: '#38bdf8' },
              { label: 'Cancelled', value: 5, color: '#ef4444' },
              { label: 'Pending', value: 3, color: '#f59e0b' },
            ].map((item) => (
              <div key={item.label} style={{ marginBottom: 14 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginBottom: 5,
                    fontSize: 12,
                  }}
                >
                  <span style={{ color: 'var(--text-secondary)' }}>{item.label}</span>
                  <span style={{ fontWeight: 700 }}>{item.value}%</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${item.value}%`, background: item.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid-2col">
          <div className="card" style={{ padding: '20px' }}>
            <div className="section-header">
              <h3>Recent Orders</h3>
              <Link href="/orders" className="btn btn-secondary btn-sm">
                View All
              </Link>
            </div>
            {orders.map((o, idx) => (
              <div
                key={o.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '11px 0',
                  borderBottom: idx < orders.length - 1 ? '1px solid var(--border)' : 'none',
                }}
              >
                <div
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    flexShrink: 0,
                    background: STATUS_COLOR[o.status] || 'var(--text-muted)',
                  }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {o.patient}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>#{o.id.slice(-6)} · {formatDateTime(o.placed_at)}</div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{formatNaira(o.total_cents)}</div>
                  <span
                    className="badge"
                    style={{
                      background: `${STATUS_COLOR[o.status]}20`,
                      color: STATUS_COLOR[o.status],
                      border: `1px solid ${STATUS_COLOR[o.status]}40`,
                      fontSize: 9,
                    }}
                  >
                    {o.status}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card" style={{ padding: '20px' }}>
              <div className="section-header">
                <h3>Pending Prescriptions</h3>
                <Link href="/prescriptions" className="btn btn-secondary btn-sm">
                  View All
                </Link>
              </div>
              {rxs.map((rx, idx) => (
                <div
                  key={rx.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 0',
                    borderBottom: idx < rxs.length - 1 ? '1px solid var(--border)' : 'none',
                  }}
                >
                  <div className="avatar" style={{ width: 30, height: 30, fontSize: 10 }}>
                    {rx.patient.slice(0, 2).toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 600,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {rx.patient}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{formatDateTime(rx.created_at)}</div>
                  </div>
                  <span
                    className="badge"
                    style={{
                      background: `${STATUS_COLOR[rx.status]}20`,
                      color: STATUS_COLOR[rx.status],
                      border: `1px solid ${STATUS_COLOR[rx.status]}40`,
                      fontSize: 9,
                    }}
                  >
                    {rx.status}
                  </span>
                </div>
              ))}
            </div>

            <div className="card" style={{ padding: '20px' }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>Quick Actions</h3>
              <div className="quick-grid">
                {[
                  { label: 'Add Product', href: '/products', emoji: '➕' },
                  { label: 'View Orders', href: '/orders', emoji: '📋' },
                  { label: 'Review Rx', href: '/prescriptions', emoji: '💊' },
                  { label: 'Manage Doctors', href: '/doctors', emoji: '👨‍⚕️' },
                ].map((a) => (
                  <Link
                    key={a.href}
                    href={a.href}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '11px 12px',
                      background: 'var(--bg-hover)',
                      borderRadius: 9,
                      border: '1px solid var(--border)',
                      color: 'var(--text-secondary)',
                      fontSize: 13,
                      fontWeight: 500,
                      transition: 'all .15s',
                      textDecoration: 'none',
                    }}
                  >
                    <span style={{ fontSize: 18 }}>{a.emoji}</span>
                    <span>{a.label}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}

