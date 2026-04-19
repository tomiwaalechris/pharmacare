'use client'

import { useEffect, useState } from 'react'

interface Toast {
  id: number
  message: string
  type: 'success' | 'error' | 'info'
}

let toastQueue: Array<(t: Toast) => void> = []
let _id = 0

export function showToast(message: string, type: Toast['type'] = 'info') {
  const t: Toast = { id: ++_id, message, type }
  toastQueue.forEach(cb => cb(t))
}

export function ToastContainer() {
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    const handler = (t: Toast) => {
      setToasts(prev => [...prev, t])
      setTimeout(() => setToasts(prev => prev.filter(x => x.id !== t.id)), 3500)
    }
    toastQueue.push(handler)
    return () => { toastQueue = toastQueue.filter(x => x !== handler) }
  }, [])

  const icons = {
    success: '✓',
    error: '✕',
    info: 'ℹ',
  }

  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`toast ${t.type}`}>
          <span style={{ fontWeight: 700, fontSize: 16 }}>{icons[t.type]}</span>
          <span style={{ color: 'var(--text-primary)', fontSize: 14 }}>{t.message}</span>
          <button
            onClick={() => setToasts(prev => prev.filter(x => x.id !== t.id))}
            style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 16 }}
          >×</button>
        </div>
      ))}
    </div>
  )
}
