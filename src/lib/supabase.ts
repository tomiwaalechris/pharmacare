import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  return createBrowserClient(url, key)
}

export function isConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  return !!(url && url !== 'your_supabase_url' && key && key !== 'your_supabase_anon_key')
}

/* ── helpers ── */

export function formatNaira(cents: number) {
  return `₦${(cents / 100).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`
}

export function formatDate(d: string | null | undefined) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatDateTime(d: string | null | undefined) {
  if (!d) return '—'
  return new Date(d).toLocaleString('en-NG', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

export function initials(name: string | null | undefined) {
  if (!name) return '??'
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
}

export type OrderStatus = 'pending' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded'
export type PaymentStatus = 'pending' | 'authorized' | 'paid' | 'failed' | 'refunded'
export type PrescriptionStatus = 'uploaded' | 'reviewing' | 'approved' | 'rejected'
export type ConsultStatus = 'requested' | 'accepted' | 'ongoing' | 'completed' | 'cancelled'

export function orderStatusBadge(s: OrderStatus) {
  const map: Record<OrderStatus, string> = {
    pending: 'badge-warning', paid: 'badge-info', processing: 'badge-accent',
    shipped: 'badge-info', delivered: 'badge-success', cancelled: 'badge-danger', refunded: 'badge-muted',
  }
  return map[s] || 'badge-muted'
}

export function paymentStatusBadge(s: PaymentStatus) {
  const map: Record<PaymentStatus, string> = {
    pending: 'badge-warning', authorized: 'badge-info', paid: 'badge-success',
    failed: 'badge-danger', refunded: 'badge-muted',
  }
  return map[s] || 'badge-muted'
}

export function prescriptionStatusBadge(s: PrescriptionStatus) {
  const map: Record<PrescriptionStatus, string> = {
    uploaded: 'badge-warning', reviewing: 'badge-info', approved: 'badge-success', rejected: 'badge-danger',
  }
  return map[s] || 'badge-muted'
}

export function consultStatusBadge(s: ConsultStatus) {
  const map: Record<ConsultStatus, string> = {
    requested: 'badge-warning', accepted: 'badge-info', ongoing: 'badge-accent',
    completed: 'badge-success', cancelled: 'badge-danger',
  }
  return map[s] || 'badge-muted'
}