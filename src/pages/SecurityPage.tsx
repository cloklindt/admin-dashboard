import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getSecuritySummary,
  listVendors,
  createVendor,
  listSoc2Controls,
  createSoc2Control,
} from '../api'
import type { VendorRegistry, Soc2Control } from '../types'

function KpiCard({ label, value, sub, warn = false }: { label: string; value: string | number; sub?: string; warn?: boolean }) {
  return (
    <div style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRadius: 8, padding: '1rem 1.25rem', minWidth: 140 }}>
      <div style={{ fontSize: '0.72rem', color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: '1.6rem', fontWeight: 700, color: warn ? '#ef4444' : 'var(--color-accent)' }}>{value}</div>
      {sub && <div style={{ fontSize: '0.75rem', color: 'var(--color-muted)', marginTop: 2 }}>{sub}</div>}
    </div>
  )
}

function RiskBadge({ tier }: { tier: string }) {
  const color = tier === 'critical' ? '#ef4444' : tier === 'high' ? '#f97316' : tier === 'medium' ? '#eab308' : '#22c55e'
  return (
    <span style={{ background: color + '22', color, border: '1px solid ' + color + '44', borderRadius: 4, padding: '2px 8px', fontSize: '0.72rem', fontWeight: 600, textTransform: 'capitalize' }}>
      {tier}
    </span>
  )
}

function StatusBadge({ status }: { status: string }) {
  const color = status === 'implemented' ? '#22c55e' : status === 'in_progress' ? '#3b82f6' : status === 'planned' ? '#8b5cf6' : '#6b7280'
  const label = status.replace(/_/g, ' ')
  return (
    <span style={{ background: color + '22', color, border: '1px solid ' + color + '44', borderRadius: 4, padding: '2px 8px', fontSize: '0.72rem', fontWeight: 600, textTransform: 'capitalize' }}>
      {label}
    </span>
  )
}

function ComplianceDot({ ok }: { ok: boolean }) {
  return <span style={{ color: ok ? '#22c55e' : '#6b7280', fontWeight: 700 }}>{ok ? 'Y' : 'N'}</span>
}

function ProgressBar({ pct }: { pct: number }) {
  return (
    <div style={{ background: 'var(--color-border)', borderRadius: 4, height: 8, width: '100%', overflow: 'hidden' }}>
      <div style={{ width: String(pct) + '%', background: 'var(--color-accent)', height: '100%', transition: 'width 0.3s' }} />
    </div>
  )
}

function VendorTab({ orgId }: { orgId: number }) {
  const qc = useQueryClient()
  const [filter, setFilter] = useState<string>('all')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    vendor_name: '', category: 'cloud_infra', risk_tier: 'medium', description: '',
    soc2_compliant: false, gdpr_compliant: false, iso27001_compliant: false,
  })

  const { data: vendors = [], isLoading } = useQuery({
    queryKey: ['vendors', orgId],
    queryFn: () => listVendors(orgId, false),
  })

  const mut = useMutation({
    mutationFn: () => createVendor(orgId, {
      vendor_name: form.vendor_name, category: form.category, risk_tier: form.risk_tier,
      description: form.description || undefined, soc2_compliant: form.soc2_compliant,
      gdpr_compliant: form.gdpr_compliant, iso27001_compliant: form.iso27001_compliant,
    }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['vendors', orgId] })
      void qc.invalidateQueries({ queryKey: ['security-summary', orgId] })
      setShowForm(false)
      setForm({ vendor_name: '', category: 'cloud_infra', risk_tier: 'medium', description: '', soc2_compliant: false, gdpr_compliant: false, iso27001_compliant: false })
    },
  })

  const tiers = ['all', 'critical', 'high', 'medium', 'low']
  const filtered = filter === 'all' ? vendors : vendors.filter((v: VendorRegistry) => v.risk_tier === filter)
  const inp: React.CSSProperties = { background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRadius: 6, padding: '6px 10px', color: 'var(--color-text)', fontSize: '0.875rem', width: '100%' }

  if (isLoading) return <div style={{ color: 'var(--color-text-muted)', padding: '2rem' }}>Loading vendors...</div>

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 6 }}>
          {tiers.map(t => (
            <button key={t} onClick={() => setFilter(t)} style={{ padding: '4px 12px', borderRadius: 20, border: '1px solid var(--color-border)', background: filter === t ? 'var(--color-accent)' : 'var(--color-surface-2)', color: filter === t ? '#fff' : 'var(--color-text)', fontSize: '0.78rem', cursor: 'pointer', textTransform: 'capitalize' }}>
              {t}
            </button>
          ))}
        </div>
        <button onClick={() => setShowForm(s => !s)} style={{ padding: '6px 14px', borderRadius: 6, border: '1px solid var(--color-accent)', background: 'var(--color-accent)', color: '#fff', fontSize: '0.82rem', cursor: 'pointer' }}>
          {showForm ? 'Cancel' : '+ Add Vendor'}
        </button>
      </div>

      {showForm && (
        <div style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRadius: 8, padding: '1rem', marginBottom: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10, marginBottom: 10 }}>
            <div>
              <label style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Vendor Name *</label>
              <input style={inp} value={form.vendor_name} onChange={e => setForm(f => ({ ...f, vendor_name: e.target.value }))} placeholder="e.g. AWS" />
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Category</label>
              <select style={inp} value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                {['cloud_infra', 'saas_tool', 'analytics', 'security', 'other'].map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Risk Tier</label>
              <select style={inp} value={form.risk_tier} onChange={e => setForm(f => ({ ...f, risk_tier: e.target.value }))}>
                {['critical', 'high', 'medium', 'low'].map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Description</label>
              <input style={inp} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Brief description" />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 16, marginBottom: 10 }}>
            {[['soc2_compliant', 'SOC2'], ['gdpr_compliant', 'GDPR'], ['iso27001_compliant', 'ISO 27001']] .map(([k, label]) => (
              <label key={k} style={{ fontSize: '0.82rem', display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer' }}>
                <input type="checkbox" checked={form[k as keyof typeof form] as boolean} onChange={e => setForm(f => ({ ...f, [k]: e.target.checked }))} /> {label}
              </label>
            ))}
          </div>
          <button onClick={() => mut.mutate()} disabled={!form.vendor_name || mut.isPending} style={{ padding: '6px 18px', borderRadius: 6, border: 'none', background: 'var(--color-accent)', color: '#fff', fontSize: '0.82rem', cursor: 'pointer', opacity: !form.vendor_name || mut.isPending ? 0.6 : 1 }}>
            {mut.isPending ? 'Saving...' : 'Save Vendor'}
          </button>
          {mut.isError && <span style={{ color: '#ef4444', fontSize: '0.8rem', marginLeft: 10 }}>Error saving vendor</span>}
        </div>
      )}

      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
            {['Vendor', 'Category', 'Risk', 'SOC2', 'GDPR', 'ISO 27001', 'Active'].map(h => (
              <th key={h} style={{ textAlign: 'left', padding: '6px 10px', color: 'var(--color-text-muted)', fontWeight: 500, fontSize: '0.75rem', textTransform: 'uppercase' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filtered.length === 0 && (
            <tr><td colSpan={7} style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>No vendors found</td></tr>
          )}
          {filtered.map((v: VendorRegistry) => (
            <tr key={v.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
              <td style={{ padding: '8px 10px', fontWeight: 500 }}>{v.vendor_name}</td>
              <td style={{ padding: '8px 10px', color: 'var(--color-text-muted)', textTransform: 'capitalize' }}>{v.category.replace(/_/g, ' ')}</td>
              <td style={{ padding: '8px 10px' }}><RiskBadge tier={v.risk_tier} /></td>
              <td style={{ padding: '8px 10px' }}><ComplianceDot ok={v.soc2_compliant} /></td>
              <td style={{ padding: '8px 10px' }}><ComplianceDot ok={v.gdpr_compliant} /></td>
              <td style={{ padding: '8px 10px' }}><ComplianceDot ok={v.iso27001_compliant} /></td>
              <td style={{ padding: '8px 10px' }}><ComplianceDot ok={v.is_active} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ControlsTab({ orgId }: { orgId: number }) {
  const qc = useQueryClient()
  const [domain, setDomain] = useState<string>('all')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    control_id: '', domain: 'security', control_name: '', description: '',
    owner: '', implementation_status: 'not_started',
  })

  const { data: controls = [], isLoading } = useQuery({
    queryKey: ['soc2-controls', orgId, domain === 'all' ? undefined : domain],
    queryFn: () => listSoc2Controls(orgId, domain === 'all' ? undefined : domain),
  })

  const mut = useMutation({
    mutationFn: () => createSoc2Control(orgId, {
      control_id: form.control_id, domain: form.domain, control_name: form.control_name,
      description: form.description || undefined, owner: form.owner || undefined,
      implementation_status: form.implementation_status,
    }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['soc2-controls', orgId] })
      void qc.invalidateQueries({ queryKey: ['security-summary', orgId] })
      setShowForm(false)
      setForm({ control_id: '', domain: 'security', control_name: '', description: '', owner: '', implementation_status: 'not_started' })
    },
  })

  const domains = ['all', 'security', 'availability', 'confidentiality', 'processing_integrity', 'privacy']
  const implemented = controls.filter((c: Soc2Control) => c.implementation_status === 'implemented').length
  const pct = controls.length > 0 ? Math.round((implemented / controls.length) * 100) : 0
  const inp: React.CSSProperties = { background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRadius: 6, padding: '6px 10px', color: 'var(--color-text)', fontSize: '0.875rem', width: '100%' }

  if (isLoading) return <div style={{ color: 'var(--color-text-muted)', padding: '2rem' }}>Loading controls...</div>

  return (
    <div>
      {controls.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
            <span>Implementation progress</span><span>{implemented} / {controls.length} ({pct}%)</span>
          </div>
          <ProgressBar pct={pct} />
        </div>
      )}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {domains.map(d => (
            <button key={d} onClick={() => setDomain(d)} style={{ padding: '4px 12px', borderRadius: 20, border: '1px solid var(--color-border)', background: domain === d ? 'var(--color-accent)' : 'var(--color-surface-2)', color: domain === d ? '#fff' : 'var(--color-text)', fontSize: '0.78rem', cursor: 'pointer', textTransform: 'capitalize' }}>
              {d.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
        <button onClick={() => setShowForm(s => !s)} style={{ padding: '6px 14px', borderRadius: 6, border: '1px solid var(--color-accent)', background: 'var(--color-accent)', color: '#fff', fontSize: '0.82rem', cursor: 'pointer' }}>
          {showForm ? 'Cancel' : '+ Add Control'}
        </button>
      </div>

      {showForm && (
        <div style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRadius: 8, padding: '1rem', marginBottom: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10, marginBottom: 10 }}>
            <div><label style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Control ID *</label><input style={inp} value={form.control_id} onChange={e => setForm(f => ({ ...f, control_id: e.target.value }))} placeholder="e.g. CC6.1" /></div>
            <div><label style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Domain</label>
              <select style={inp} value={form.domain} onChange={e => setForm(f => ({ ...f, domain: e.target.value }))}>
                {['security', 'availability', 'confidentiality', 'processing_integrity', 'privacy'].map(d => <option key={d} value={d}>{d.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
            <div><label style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Control Name *</label><input style={inp} value={form.control_name} onChange={e => setForm(f => ({ ...f, control_name: e.target.value }))} placeholder="Short name" /></div>
            <div><label style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Owner</label><input style={inp} value={form.owner} onChange={e => setForm(f => ({ ...f, owner: e.target.value }))} placeholder="Team or person" /></div>
            <div><label style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Status</label>
              <select style={inp} value={form.implementation_status} onChange={e => setForm(f => ({ ...f, implementation_status: e.target.value }))}>
                {['not_started', 'planned', 'in_progress', 'implemented'].map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
            <div><label style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Description</label><input style={inp} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Brief description" /></div>
          </div>
          <button onClick={() => mut.mutate()} disabled={!form.control_id || !form.control_name || mut.isPending} style={{ padding: '6px 18px', borderRadius: 6, border: 'none', background: 'var(--color-accent)', color: '#fff', fontSize: '0.82rem', cursor: 'pointer', opacity: !form.control_id || !form.control_name || mut.isPending ? 0.6 : 1 }}>
            {mut.isPending ? 'Saving...' : 'Save Control'}
          </button>
          {mut.isError && <span style={{ color: '#ef4444', fontSize: '0.8rem', marginLeft: 10 }}>Error saving control</span>}
        </div>
      )}

      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
            {['ID', 'Domain', 'Control', 'Owner', 'Status', 'Last Reviewed'].map(h => (
              <th key={h} style={{ textAlign: 'left', padding: '6px 10px', color: 'var(--color-text-muted)', fontWeight: 500, fontSize: '0.75rem', textTransform: 'uppercase' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {controls.length === 0 && (
            <tr><td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>No controls found</td></tr>
          )}
          {controls.map((c: Soc2Control) => (
            <tr key={c.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
              <td style={{ padding: '8px 10px', fontFamily: 'monospace', color: 'var(--color-accent)' }}>{c.control_id}</td>
              <td style={{ padding: '8px 10px', color: 'var(--color-text-muted)', textTransform: 'capitalize' }}>{c.domain.replace(/_/g, ' ')}</td>
              <td style={{ padding: '8px 10px', fontWeight: 500 }}>{c.control_name}</td>
              <td style={{ padding: '8px 10px', color: 'var(--color-text-muted)' }}>{c.owner ?? '—'}</td>
              <td style={{ padding: '8px 10px' }}><StatusBadge status={c.implementation_status} /></td>
              <td style={{ padding: '8px 10px', color: 'var(--color-text-muted)' }}>{c.last_reviewed_at ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function SecurityPage() {
  const orgId = 1
  const [tab, setTab] = useState<'vendors' | 'controls'>('vendors')

  const { data: summary } = useQuery({
    queryKey: ['security-summary', orgId],
    queryFn: () => getSecuritySummary(orgId),
  })

  const tabStyle = (active: boolean): React.CSSProperties => ({
    padding: '8px 20px', borderRadius: '6px 6px 0 0',
    border: '1px solid var(--color-border)',
    borderBottom: active ? '1px solid var(--color-surface-1)' : '1px solid var(--color-border)',
    background: active ? 'var(--color-surface-1)' : 'var(--color-surface-2)',
    color: active ? 'var(--color-accent)' : 'var(--color-text-muted)',
    cursor: 'pointer', fontSize: '0.875rem', fontWeight: active ? 600 : 400, marginBottom: -1,
  })

  return (
    <div style={{ padding: '2rem', maxWidth: 1100, margin: '0 auto' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.25rem' }}>Security &amp; Compliance</h1>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>SOC 2 Type II control tracking and third-party vendor risk management</p>
      </div>

      {summary && (
        <div style={{ display: 'flex', gap: 16, marginBottom: '2rem', flexWrap: 'wrap' }}>
          <KpiCard label="Total Vendors" value={summary.total_vendors} />
          <KpiCard label="Critical Vendors" value={summary.critical_vendors} warn={summary.critical_vendors > 0} />
          <KpiCard label="Overdue Reviews" value={summary.overdue_reviews} warn={summary.overdue_reviews > 0} />
          <KpiCard label="Controls Implemented" value={String(summary.controls_implemented) + ' / ' + String(summary.controls_total)} sub={String(summary.implementation_pct) + '% complete'} />
        </div>
      )}

      <div style={{ display: 'flex', gap: 0, marginBottom: 0 }}>
        <button style={tabStyle(tab === 'vendors')} onClick={() => setTab('vendors')}>Vendor Registry</button>
        <button style={tabStyle(tab === 'controls')} onClick={() => setTab('controls')}>SOC 2 Controls</button>
      </div>

      <div style={{ background: 'var(--color-surface-1)', border: '1px solid var(--color-border)', borderRadius: '0 6px 6px 6px', padding: '1.5rem' }}>
        {tab === 'vendors' ? <VendorTab orgId={orgId} /> : <ControlsTab orgId={orgId} />}
      </div>
    </div>
  )
}
