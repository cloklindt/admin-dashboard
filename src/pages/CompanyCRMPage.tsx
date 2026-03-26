import { useEffect, useState } from 'react'
import { request } from '../api'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Lead {
  id: number
  org_id: number
  email: string
  name: string
  company_name: string | null
  title: string | null
  source: string
  source_detail: string | null
  status: string
  qualification_score: number | null
  qualification_snapshot_json: Record<string, unknown> | null
  consent_status: string
  consent_timestamp: string | null
  created_at: string
  updated_at: string | null
}

interface Account {
  id: number
  org_id: number
  name: string
  domain: string | null
  industry: string | null
  size_band: string | null
  region: string | null
  created_at: string
}

interface AccountDetail extends Account {
  contacts: Contact[]
  opportunities: Opportunity[]
}

interface Contact {
  id: number
  account_id: number
  name: string
  email: string
  title: string | null
  is_primary: boolean
}

interface Opportunity {
  id: number
  org_id: number
  account_id: number
  lead_id: number | null
  stage: string
  value_eur: number | null
  expected_close: string | null
  notes: string | null
  created_at: string
  updated_at: string | null
}

interface PipelineStageSummary {
  stage: string
  count: number
  total_value_eur: number
}

interface PipelineSummary {
  stages: PipelineStageSummary[]
  total_opportunities: number
  total_value_eur: number
}

interface Suppression {
  id: number
  email: string
  reason: string
  suppressed_at: string
}

// CRM types
interface QualificationResult {
  score: number
  tier: string
  summary: string
  icp_match_reasons: string[]
  evidence_refs: string[]
}

interface DemoInvite {
  id: number
  lead_id: number
  org_id: number
  invite_token: string
  status: string
  provisioned_at: string | null
  expires_at: string | null
  created_at: string
}

interface DemoProvisionResult {
  success: boolean
  invite_id: number | null
  invite_token: string | null
  status: string
  error: string | null
}

// ---------------------------------------------------------------------------
// Shared styles
// ---------------------------------------------------------------------------

const cardStyle: React.CSSProperties = {
  background: 'var(--color-surface)',
  border: '1px solid var(--color-border)',
  borderRadius: 8,
  padding: 16,
}

const tableStyle: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
  fontSize: '12.5px',
}

const thStyle: React.CSSProperties = {
  textAlign: 'left',
  padding: '8px 10px',
  borderBottom: '1px solid var(--color-border)',
  color: 'var(--color-text-muted)',
  fontWeight: 600,
  fontSize: '11px',
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
}

const tdStyle: React.CSSProperties = {
  padding: '8px 10px',
  borderBottom: '1px solid var(--color-border)',
  color: 'var(--color-text-primary)',
}

const badgeBase: React.CSSProperties = {
  display: 'inline-block',
  padding: '2px 8px',
  borderRadius: 4,
  fontSize: '11px',
  fontWeight: 600,
}

const tabBtnStyle = (active: boolean): React.CSSProperties => ({
  padding: '8px 18px',
  borderRadius: 6,
  border: 'none',
  cursor: 'pointer',
  fontSize: '12.5px',
  fontWeight: active ? 700 : 400,
  color: active ? 'var(--color-accent)' : 'var(--color-text-secondary)',
  background: active ? 'var(--color-accent-dim)' : 'transparent',
  transition: 'all 0.15s',
})

const actionBtnStyle: React.CSSProperties = {
  fontSize: 11,
  cursor: 'pointer',
  padding: '3px 10px',
  borderRadius: 4,
  border: '1px solid var(--color-border)',
  background: 'var(--color-surface)',
  color: 'var(--color-text-primary)',
}

function statusBadge(status: string) {
  const colors: Record<string, string> = {
    new: '#3b82f6',
    contacted: '#f59e0b',
    qualified: '#10b981',
    disqualified: '#ef4444',
    converted: '#8b5cf6',
  }
  return (
    <span style={{ ...badgeBase, background: `${colors[status] || '#666'}22`, color: colors[status] || '#666' }}>
      {status}
    </span>
  )
}

function tierBadge(tier: string) {
  const colors: Record<string, string> = {
    hot: '#ef4444',
    warm: '#f59e0b',
    cold: '#3b82f6',
  }
  return (
    <span style={{ ...badgeBase, background: `${colors[tier] || '#666'}22`, color: colors[tier] || '#666' }}>
      {tier.toUpperCase()}
    </span>
  )
}

function inviteStatusBadge(status: string) {
  const colors: Record<string, string> = {
    pending: '#f59e0b',
    provisioned: '#3b82f6',
    active: '#10b981',
    expired: '#6b7280',
  }
  return (
    <span style={{ ...badgeBase, background: `${colors[status] || '#666'}22`, color: colors[status] || '#666' }}>
      {status}
    </span>
  )
}

function stageBadge(stage: string) {
  const colors: Record<string, string> = {
    discovery: '#3b82f6',
    demo: '#f59e0b',
    proposal: '#8b5cf6',
    negotiation: '#f97316',
    closed_won: '#10b981',
    closed_lost: '#ef4444',
  }
  return (
    <span style={{ ...badgeBase, background: `${colors[stage] || '#666'}22`, color: colors[stage] || '#666' }}>
      {stage.replace('_', ' ')}
    </span>
  )
}

const ORG_ID = 1

// ---------------------------------------------------------------------------
// Tabs
// ---------------------------------------------------------------------------

type Tab = 'leads' | 'pipeline' | 'accounts' | 'suppression' | 'demo-invites'

// ---------------------------------------------------------------------------
// Lead Qualification Detail (AC-6)
// ---------------------------------------------------------------------------

function QualificationDetail({ lead, onRefresh }: { lead: Lead; onRefresh: () => void }) {
  const [qual, setQual] = useState<QualificationResult | null>(null)
  const [qualifying, setQualifying] = useState(false)
  const [inviting, setInviting] = useState(false)
  const [inviteResult, setInviteResult] = useState<DemoProvisionResult | null>(null)

  const snapshot = lead.qualification_snapshot_json as (QualificationResult | null)

  useEffect(() => {
    if (snapshot && snapshot.tier) {
      setQual(snapshot as unknown as QualificationResult)
    } else {
      setQual(null)
    }
  }, [lead.id, snapshot?.tier])

  const handleAutoQualify = () => {
    setQualifying(true)
    request<QualificationResult>(`/company/leads/${lead.id}/auto-qualify`, { method: 'POST' })
      .then((r) => { setQual(r); onRefresh() })
      .catch(() => {})
      .finally(() => setQualifying(false))
  }

  const handleInviteDemo = () => {
    setInviting(true)
    request<DemoProvisionResult>(`/company/leads/${lead.id}/demo-invite`, { method: 'POST' })
      .then(setInviteResult)
      .catch(() => {})
      .finally(() => setInviting(false))
  }

  return (
    <div style={{ ...cardStyle, marginTop: 12 }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 10 }}>
        Lead Detail: {lead.name}
      </div>

      {/* Qualification result */}
      {qual ? (
        <div style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>Score:</span>
            <span style={{ fontSize: 14, fontWeight: 700 }}>{qual.score}/100</span>
            <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>Tier:</span>
            {tierBadge(qual.tier)}
          </div>
          {qual.summary && (
            <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginBottom: 8, fontStyle: 'italic' }}>
              {qual.summary}
            </div>
          )}
          {qual.icp_match_reasons && qual.icp_match_reasons.length > 0 && (
            <div style={{ marginBottom: 8 }}>
              <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                ICP Match Reasons
              </div>
              <ul style={{ margin: 0, paddingLeft: 16, fontSize: 12, color: 'var(--color-text-primary)' }}>
                {qual.icp_match_reasons.map((r, i) => <li key={i}>{r}</li>)}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginBottom: 12 }}>
          Not yet qualified.
        </div>
      )}

      {/* Actions */}
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          onClick={handleAutoQualify}
          disabled={qualifying}
          style={{
            ...actionBtnStyle,
            background: 'var(--color-accent-dim)',
            color: 'var(--color-accent)',
            border: '1px solid var(--color-accent)',
          }}
        >
          {qualifying ? 'Qualifying...' : 'Auto-Qualify'}
        </button>

        {qual && (qual.tier === 'hot' || qual.tier === 'warm') && (
          <button
            onClick={handleInviteDemo}
            disabled={inviting}
            style={{
              ...actionBtnStyle,
              background: '#10b98122',
              color: '#10b981',
              border: '1px solid #10b981',
            }}
          >
            {inviting ? 'Inviting...' : 'Invite to Demo'}
          </button>
        )}
      </div>

      {/* Invite result */}
      {inviteResult && (
        <div style={{ marginTop: 10, fontSize: 12, color: inviteResult.success ? '#10b981' : '#ef4444' }}>
          {inviteResult.success
            ? `Demo invite created (ID: ${inviteResult.invite_id}, status: ${inviteResult.status})`
            : `Failed: ${inviteResult.error}`}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Leads Tab (updated for AC-6)
// ---------------------------------------------------------------------------

function LeadsTab() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null)

  const fetchLeads = () => {
    setLoading(true)
    request<Lead[]>(`/company/leads?org_id=${ORG_ID}`)
      .then((data) => {
        setLeads(data)
        // Refresh selected lead if still present
        if (selectedLead) {
          const updated = data.find(l => l.id === selectedLead.id)
          if (updated) setSelectedLead(updated)
        }
      })
      .catch(() => setLeads([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchLeads() }, [])

  const handleQualify = (id: number) => {
    const score = prompt('Qualification score (0-100):')
    if (score === null) return
    request<Lead>(`/company/leads/${id}/qualify`, {
      method: 'POST',
      body: JSON.stringify({ qualification_score: parseFloat(score) }),
    }).then(() => fetchLeads())
  }

  const handleConvert = (id: number) => {
    if (!confirm('Convert this lead to an account + opportunity?')) return
    request<unknown>(`/company/leads/${id}/convert`, { method: 'POST' })
      .then(() => fetchLeads())
  }

  const handleSuppress = (email: string) => {
    if (!confirm(`Suppress ${email}?`)) return
    request<unknown>('/company/suppression-list', {
      method: 'POST',
      body: JSON.stringify({ email, reason: 'Admin suppressed' }),
    }).then(() => fetchLeads())
  }

  if (loading) return <div style={{ color: 'var(--color-text-muted)', fontSize: 12 }}>Loading leads...</div>

  return (
    <div>
      <div style={cardStyle}>
        <table style={tableStyle}>
          <thead>
            <tr>
              <th style={thStyle}>Name</th>
              <th style={thStyle}>Email</th>
              <th style={thStyle}>Company</th>
              <th style={thStyle}>Source</th>
              <th style={thStyle}>Status</th>
              <th style={thStyle}>Score</th>
              <th style={thStyle}>Tier</th>
              <th style={thStyle}>Created</th>
              <th style={thStyle}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {leads.map(l => {
              const snapshot = l.qualification_snapshot_json as (QualificationResult | null)
              const tier = snapshot?.tier
              return (
                <tr
                  key={l.id}
                  onClick={() => setSelectedLead(l)}
                  style={{ cursor: 'pointer', background: selectedLead?.id === l.id ? 'var(--color-accent-dim)' : undefined }}
                >
                  <td style={tdStyle}>{l.name}</td>
                  <td style={tdStyle}>{l.email}</td>
                  <td style={tdStyle}>{l.company_name || '-'}</td>
                  <td style={tdStyle}>{l.source}</td>
                  <td style={tdStyle}>{statusBadge(l.status)}</td>
                  <td style={tdStyle}>{l.qualification_score ?? '-'}</td>
                  <td style={tdStyle}>{tier ? tierBadge(tier) : '-'}</td>
                  <td style={tdStyle}>{new Date(l.created_at).toLocaleDateString()}</td>
                  <td style={tdStyle}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {l.status !== 'qualified' && l.status !== 'converted' && (
                        <button onClick={(e) => { e.stopPropagation(); handleQualify(l.id) }} style={actionBtnStyle}>
                          Qualify
                        </button>
                      )}
                      {l.status !== 'converted' && (
                        <button onClick={(e) => { e.stopPropagation(); handleConvert(l.id) }} style={actionBtnStyle}>
                          Convert
                        </button>
                      )}
                      <button onClick={(e) => { e.stopPropagation(); handleSuppress(l.email) }} style={{ ...actionBtnStyle, color: '#ef4444' }}>
                        Suppress
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
            {leads.length === 0 && (
              <tr><td colSpan={9} style={{ ...tdStyle, textAlign: 'center', color: 'var(--color-text-muted)' }}>No leads yet</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* AC-6: Lead qualification detail panel */}
      {selectedLead && (
        <QualificationDetail lead={selectedLead} onRefresh={fetchLeads} />
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Pipeline Tab
// ---------------------------------------------------------------------------

function PipelineTab() {
  const [pipeline, setPipeline] = useState<PipelineSummary | null>(null)
  const [opps, setOpps] = useState<Opportunity[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      request<PipelineSummary>(`/company/pipeline?org_id=${ORG_ID}`),
      request<Opportunity[]>(`/company/opportunities?org_id=${ORG_ID}`),
    ])
      .then(([p, o]) => { setPipeline(p); setOpps(o) })
      .catch(() => { setPipeline(null); setOpps([]) })
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div style={{ color: 'var(--color-text-muted)', fontSize: 12 }}>Loading pipeline...</div>

  return (
    <div>
      {/* Stage summary cards */}
      {pipeline && (
        <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
          {pipeline.stages.map(s => (
            <div key={s.stage} style={{ ...cardStyle, minWidth: 140, flex: 1 }}>
              <div style={{ fontSize: 11, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>
                {s.stage.replace('_', ' ')}
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--color-text-primary)' }}>{s.count}</div>
              <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 2 }}>
                {s.total_value_eur > 0 ? `EUR ${s.total_value_eur.toLocaleString()}` : '-'}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Opportunities table */}
      <div style={cardStyle}>
        <table style={tableStyle}>
          <thead>
            <tr>
              <th style={thStyle}>ID</th>
              <th style={thStyle}>Account</th>
              <th style={thStyle}>Stage</th>
              <th style={thStyle}>Value (EUR)</th>
              <th style={thStyle}>Expected Close</th>
              <th style={thStyle}>Created</th>
            </tr>
          </thead>
          <tbody>
            {opps.map(o => (
              <tr key={o.id}>
                <td style={tdStyle}>{o.id}</td>
                <td style={tdStyle}>{o.account_id}</td>
                <td style={tdStyle}>{stageBadge(o.stage)}</td>
                <td style={tdStyle}>{o.value_eur != null ? `EUR ${o.value_eur.toLocaleString()}` : '-'}</td>
                <td style={tdStyle}>{o.expected_close || '-'}</td>
                <td style={tdStyle}>{new Date(o.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
            {opps.length === 0 && (
              <tr><td colSpan={6} style={{ ...tdStyle, textAlign: 'center', color: 'var(--color-text-muted)' }}>No opportunities yet</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Accounts Tab
// ---------------------------------------------------------------------------

function AccountsTab() {
  const [accounts, setAccounts] = useState<AccountDetail[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    request<Account[]>(`/company/accounts?org_id=${ORG_ID}`)
      .then(async (accts) => {
        const details = await Promise.all(
          accts.map(a => request<AccountDetail>(`/company/accounts/${a.id}`))
        )
        setAccounts(details)
      })
      .catch(() => setAccounts([]))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div style={{ color: 'var(--color-text-muted)', fontSize: 12 }}>Loading accounts...</div>

  return (
    <div style={cardStyle}>
      <table style={tableStyle}>
        <thead>
          <tr>
            <th style={thStyle}>Name</th>
            <th style={thStyle}>Domain</th>
            <th style={thStyle}>Industry</th>
            <th style={thStyle}>Contacts</th>
            <th style={thStyle}>Opportunities</th>
            <th style={thStyle}>Created</th>
          </tr>
        </thead>
        <tbody>
          {accounts.map(a => (
            <tr key={a.id}>
              <td style={tdStyle}>{a.name}</td>
              <td style={tdStyle}>{a.domain || '-'}</td>
              <td style={tdStyle}>{a.industry || '-'}</td>
              <td style={tdStyle}>{a.contacts.length}</td>
              <td style={tdStyle}>{a.opportunities.length}</td>
              <td style={tdStyle}>{new Date(a.created_at).toLocaleDateString()}</td>
            </tr>
          ))}
          {accounts.length === 0 && (
            <tr><td colSpan={6} style={{ ...tdStyle, textAlign: 'center', color: 'var(--color-text-muted)' }}>No accounts yet</td></tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Suppression Tab
// ---------------------------------------------------------------------------

function SuppressionTab() {
  const [items, setItems] = useState<Suppression[]>([])
  const [loading, setLoading] = useState(true)
  const [addEmail, setAddEmail] = useState('')
  const [addReason, setAddReason] = useState('')

  const fetchList = () => {
    setLoading(true)
    request<Suppression[]>('/company/suppression-list')
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchList() }, [])

  const handleAdd = () => {
    if (!addEmail || !addReason) return
    request<Suppression>('/company/suppression-list', {
      method: 'POST',
      body: JSON.stringify({ email: addEmail, reason: addReason }),
    }).then(() => {
      setAddEmail('')
      setAddReason('')
      fetchList()
    })
  }

  if (loading) return <div style={{ color: 'var(--color-text-muted)', fontSize: 12 }}>Loading...</div>

  return (
    <div>
      {/* Add form */}
      <div style={{ ...cardStyle, marginBottom: 16, display: 'flex', gap: 10, alignItems: 'flex-end' }}>
        <div>
          <label style={{ display: 'block', fontSize: 11, color: 'var(--color-text-muted)', marginBottom: 4 }}>Email</label>
          <input
            value={addEmail}
            onChange={e => setAddEmail(e.target.value)}
            placeholder="email@example.com"
            style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid var(--color-border)', background: 'var(--color-bg)', color: 'var(--color-text-primary)', fontSize: 12.5, width: 240 }}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 11, color: 'var(--color-text-muted)', marginBottom: 4 }}>Reason</label>
          <input
            value={addReason}
            onChange={e => setAddReason(e.target.value)}
            placeholder="Reason for suppression"
            style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid var(--color-border)', background: 'var(--color-bg)', color: 'var(--color-text-primary)', fontSize: 12.5, width: 240 }}
          />
        </div>
        <button onClick={handleAdd} style={{ padding: '6px 16px', borderRadius: 6, border: '1px solid var(--color-accent)', background: 'var(--color-accent-dim)', color: 'var(--color-accent)', fontWeight: 600, fontSize: 12, cursor: 'pointer' }}>
          Add
        </button>
      </div>

      {/* Table */}
      <div style={cardStyle}>
        <table style={tableStyle}>
          <thead>
            <tr>
              <th style={thStyle}>Email</th>
              <th style={thStyle}>Reason</th>
              <th style={thStyle}>Suppressed At</th>
            </tr>
          </thead>
          <tbody>
            {items.map(s => (
              <tr key={s.id}>
                <td style={tdStyle}>{s.email}</td>
                <td style={tdStyle}>{s.reason}</td>
                <td style={tdStyle}>{new Date(s.suppressed_at).toLocaleString()}</td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan={3} style={{ ...tdStyle, textAlign: 'center', color: 'var(--color-text-muted)' }}>No suppressed contacts</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Demo Invites Tab (AC-6)
// ---------------------------------------------------------------------------

function DemoInvitesTab() {
  const [invites, setInvites] = useState<DemoInvite[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    request<DemoInvite[]>(`/company/demo-invites?org_id=${ORG_ID}`)
      .then(setInvites)
      .catch(() => setInvites([]))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div style={{ color: 'var(--color-text-muted)', fontSize: 12 }}>Loading demo invites...</div>

  return (
    <div style={cardStyle}>
      <table style={tableStyle}>
        <thead>
          <tr>
            <th style={thStyle}>ID</th>
            <th style={thStyle}>Lead ID</th>
            <th style={thStyle}>Status</th>
            <th style={thStyle}>Token</th>
            <th style={thStyle}>Provisioned</th>
            <th style={thStyle}>Expires</th>
            <th style={thStyle}>Created</th>
          </tr>
        </thead>
        <tbody>
          {invites.map(inv => (
            <tr key={inv.id}>
              <td style={tdStyle}>{inv.id}</td>
              <td style={tdStyle}>{inv.lead_id}</td>
              <td style={tdStyle}>{inviteStatusBadge(inv.status)}</td>
              <td style={{ ...tdStyle, fontFamily: 'monospace', fontSize: 10 }}>{inv.invite_token.slice(0, 8)}...</td>
              <td style={tdStyle}>{inv.provisioned_at ? new Date(inv.provisioned_at).toLocaleString() : '-'}</td>
              <td style={tdStyle}>{inv.expires_at ? new Date(inv.expires_at).toLocaleString() : '-'}</td>
              <td style={tdStyle}>{new Date(inv.created_at).toLocaleDateString()}</td>
            </tr>
          ))}
          {invites.length === 0 && (
            <tr><td colSpan={7} style={{ ...tdStyle, textAlign: 'center', color: 'var(--color-text-muted)' }}>No demo invites yet</td></tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------

export default function CompanyCRMPage() {
  const [tab, setTab] = useState<Tab>('leads')

  return (
    <div style={{ padding: 28 }}>
      <h1 style={{ fontSize: 18, fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 4 }}>
        Company CRM
      </h1>
      <p style={{ fontSize: 12.5, color: 'var(--color-text-muted)', marginBottom: 20 }}>
        Leads, pipeline, accounts, suppression management, and demo invites.
      </p>

      {/* Tab bar */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 20 }}>
        {(['leads', 'pipeline', 'accounts', 'suppression', 'demo-invites'] as Tab[]).map(t => (
          <button key={t} style={tabBtnStyle(tab === t)} onClick={() => setTab(t)}>
            {t === 'demo-invites' ? 'Demo Invites' : t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'leads' && <LeadsTab />}
      {tab === 'pipeline' && <PipelineTab />}
      {tab === 'accounts' && <AccountsTab />}
      {tab === 'suppression' && <SuppressionTab />}
      {tab === 'demo-invites' && <DemoInvitesTab />}
    </div>
  )
}
