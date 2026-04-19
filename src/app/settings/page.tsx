'use client'

import { useState } from 'react'
import DashboardLayout from '@/components/DashboardLayout'
import { showToast } from '@/components/Toast'

const TABS = ['General','Notifications','Security','Billing','Integrations']

export default function SettingsPage() {
  const [tab,   setTab]   = useState('General')
  const [saved, setSaved] = useState(false)

  const [general, setGeneral] = useState({
    platform_name: 'PharmaAdmin', support_email: 'support@pharma.ng', support_phone: '+234 800 000 0000',
    currency: 'NGN', delivery_fee: '300', low_stock_threshold: '10', timezone: 'Africa/Lagos',
  })

  const [notif, setNotif] = useState({
    new_order: true, low_stock: true, new_prescription: true,
    new_consultation: false, new_signup: false, payment_failed: true,
  })

  const [security, setSecurity] = useState({ mfa_required: false, session_timeout: '60', max_login_attempts: '5' })

  const handleSave = async () => {
    setSaved(true); await new Promise(r=>setTimeout(r,700)); setSaved(false)
    showToast('Settings saved successfully','success')
  }

  return (
    <DashboardLayout>
      <div className="page-content">
        {/* Tab strip */}
        <div className="filter-tabs" style={{ marginBottom:20 }}>
          {TABS.map(t=><button key={t} className={`filter-tab ${tab===t?'active':''}`} onClick={()=>setTab(t)}>{t}</button>)}
        </div>

        <div style={{ maxWidth:680 }}>
          {/* General */}
          {tab==='General'&&(
            <div className="card" style={{ padding:24 }}>
              <h3 style={{ fontSize:15,fontWeight:700,marginBottom:20 }}>General Settings</h3>
              <div className="form-grid">
                <div className="form-col-full">
                  <label className="input-label">Platform Name</label>
                  <input className="input" value={general.platform_name} onChange={e=>setGeneral(g=>({...g,platform_name:e.target.value}))}/>
                </div>
                <div>
                  <label className="input-label">Support Email</label>
                  <input type="email" className="input" value={general.support_email} onChange={e=>setGeneral(g=>({...g,support_email:e.target.value}))}/>
                </div>
                <div>
                  <label className="input-label">Support Phone</label>
                  <input className="input" value={general.support_phone} onChange={e=>setGeneral(g=>({...g,support_phone:e.target.value}))}/>
                </div>
                <div>
                  <label className="input-label">Currency</label>
                  <select className="input" value={general.currency} onChange={e=>setGeneral(g=>({...g,currency:e.target.value}))}>
                    <option value="NGN">NGN — Nigerian Naira</option>
                    <option value="USD">USD — US Dollar</option>
                    <option value="GBP">GBP — British Pound</option>
                  </select>
                </div>
                <div>
                  <label className="input-label">Timezone</label>
                  <select className="input" value={general.timezone} onChange={e=>setGeneral(g=>({...g,timezone:e.target.value}))}>
                    <option value="Africa/Lagos">Africa/Lagos (WAT)</option>
                    <option value="UTC">UTC</option>
                    <option value="Europe/London">Europe/London</option>
                  </select>
                </div>
                <div>
                  <label className="input-label">Delivery Fee (₦)</label>
                  <input type="number" min="0" className="input" value={general.delivery_fee} onChange={e=>setGeneral(g=>({...g,delivery_fee:e.target.value}))}/>
                </div>
                <div>
                  <label className="input-label">Low Stock Threshold</label>
                  <input type="number" min="1" className="input" value={general.low_stock_threshold} onChange={e=>setGeneral(g=>({...g,low_stock_threshold:e.target.value}))}/>
                </div>
              </div>
            </div>
          )}

          {/* Notifications */}
          {tab==='Notifications'&&(
            <div className="card" style={{ padding:24 }}>
              <h3 style={{ fontSize:15,fontWeight:700,marginBottom:6 }}>Notification Preferences</h3>
              <p style={{ fontSize:13,color:'var(--text-muted)',marginBottom:20 }}>Choose which events trigger admin notifications.</p>
              <div style={{ display:'flex',flexDirection:'column',gap:0 }}>
                {(Object.entries(notif) as [keyof typeof notif, boolean][]).map(([key,val],i)=>(
                  <div key={key} style={{ display:'flex',alignItems:'center',justifyContent:'space-between',padding:'14px 0',borderBottom:i<Object.keys(notif).length-1?'1px solid var(--border)':'none' }}>
                    <div>
                      <div style={{ fontSize:14,fontWeight:600,color:'var(--text-primary)' }}>{key.replace(/_/g,' ').replace(/\b\w/g,l=>l.toUpperCase())}</div>
                      <div style={{ fontSize:12,color:'var(--text-muted)',marginTop:1 }}>{notifDesc[key]}</div>
                    </div>
                    <label className="toggle" style={{ flexShrink:0 }}>
                      <input type="checkbox" checked={val} onChange={()=>setNotif(n=>({...n,[key]:!val}))}/>
                      <span className="toggle-slider"/>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Security */}
          {tab==='Security'&&(
            <div style={{ display:'flex',flexDirection:'column',gap:14 }}>
              <div className="card" style={{ padding:24 }}>
                <h3 style={{ fontSize:15,fontWeight:700,marginBottom:20 }}>Security Settings</h3>
                <div style={{ display:'flex',flexDirection:'column',gap:0 }}>
                  <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',padding:'14px 0',borderBottom:'1px solid var(--border)' }}>
                    <div>
                      <div style={{ fontSize:14,fontWeight:600 }}>Require 2FA for Admins</div>
                      <div style={{ fontSize:12,color:'var(--text-muted)' }}>All admin accounts must set up two-factor authentication</div>
                    </div>
                    <label className="toggle"><input type="checkbox" checked={security.mfa_required} onChange={()=>setSecurity(s=>({...s,mfa_required:!s.mfa_required}))}/><span className="toggle-slider"/></label>
                  </div>
                </div>
                <div className="form-grid" style={{ marginTop:16 }}>
                  <div>
                    <label className="input-label">Session Timeout (minutes)</label>
                    <input type="number" min="5" className="input" value={security.session_timeout} onChange={e=>setSecurity(s=>({...s,session_timeout:e.target.value}))}/>
                  </div>
                  <div>
                    <label className="input-label">Max Login Attempts</label>
                    <input type="number" min="1" className="input" value={security.max_login_attempts} onChange={e=>setSecurity(s=>({...s,max_login_attempts:e.target.value}))}/>
                  </div>
                </div>
              </div>

              <div className="card" style={{ padding:24 }}>
                <h3 style={{ fontSize:15,fontWeight:700,marginBottom:6 }}>Change Admin Password</h3>
                <p style={{ fontSize:13,color:'var(--text-muted)',marginBottom:16 }}>Use Supabase Auth dashboard to reset passwords for admin accounts.</p>
                <div style={{ background:'rgba(108,99,255,.08)',border:'1px solid rgba(108,99,255,.2)',borderRadius:8,padding:'12px 14px',fontSize:13,color:'var(--accent-light)' }}>
                  Manage users at <strong>app.supabase.com → Authentication → Users</strong>
                </div>
              </div>
            </div>
          )}

          {/* Billing */}
          {tab==='Billing'&&(
            <div className="card" style={{ padding:24 }}>
              <h3 style={{ fontSize:15,fontWeight:700,marginBottom:6 }}>Billing & Payments</h3>
              <p style={{ fontSize:13,color:'var(--text-muted)',marginBottom:20 }}>Configure your payment gateway integration.</p>
              <div className="form-grid">
                <div>
                  <label className="input-label">Payment Provider</label>
                  <select className="input"><option>Paystack</option><option>Flutterwave</option><option>Stripe</option></select>
                </div>
                <div>
                  <label className="input-label">Environment</label>
                  <select className="input"><option>Test / Sandbox</option><option>Live / Production</option></select>
                </div>
                <div className="form-col-full">
                  <label className="input-label">Public Key</label>
                  <input className="input" placeholder="pk_test_…" type="password"/>
                </div>
                <div className="form-col-full">
                  <label className="input-label">Secret Key</label>
                  <input className="input" placeholder="sk_test_…" type="password"/>
                </div>
              </div>
              <div style={{ background:'rgba(245,158,11,.08)',border:'1px solid rgba(245,158,11,.25)',borderRadius:8,padding:'12px 14px',marginTop:16,fontSize:13,color:'#fcd34d' }}>
                ⚠️ Secret keys should be stored in environment variables, not saved here.
              </div>
            </div>
          )}

          {/* Integrations */}
          {tab==='Integrations'&&(
            <div style={{ display:'flex',flexDirection:'column',gap:12 }}>
              {[
                { name:'Supabase',       desc:'Database, auth, and storage backend',       status:'connected', icon:'🗄️' },
                { name:'Firebase FCM',   desc:'Push notification delivery',                 status:'connected', icon:'🔔' },
                { name:'Agora',          desc:'Video & audio teleconsultation engine',      status:'disconnected',icon:'📹' },
                { name:'Google Maps',    desc:'Delivery address geocoding',                 status:'disconnected',icon:'🗺️' },
                { name:'SendGrid',       desc:'Transactional email delivery',               status:'connected', icon:'📧' },
              ].map(intg=>(
                <div key={intg.name} className="card" style={{ padding:'16px 20px',display:'flex',alignItems:'center',gap:14 }}>
                  <span style={{ fontSize:28,flexShrink:0 }}>{intg.icon}</span>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:700,fontSize:14 }}>{intg.name}</div>
                    <div style={{ fontSize:12,color:'var(--text-muted)',marginTop:1 }}>{intg.desc}</div>
                  </div>
                  <span className={`badge ${intg.status==='connected'?'badge-success':'badge-muted'}`}>{intg.status}</span>
                </div>
              ))}
            </div>
          )}

          {/* Save button */}
          {tab!=='Integrations'&&(
            <div style={{ marginTop:20 }}>
              <button className="btn btn-primary" style={{ width:'100%',padding:'13px' }} onClick={handleSave} disabled={saved}>
                {saved?<><div className="spinner" style={{ width:14,height:14 }}/> Saving…</>:'Save Changes'}
              </button>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}

const notifDesc: Record<string,string> = {
  new_order:        'Alert when a customer places a new order',
  low_stock:        'Alert when product stock falls below threshold',
  new_prescription: 'Alert when a prescription is uploaded',
  new_consultation: 'Alert when a consultation is requested',
  new_signup:       'Alert when a new patient registers',
  payment_failed:   'Alert when a payment attempt fails',
}
