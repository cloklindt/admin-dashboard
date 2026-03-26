import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import {
  getFeedbackAnalytics,
  getTriageSummary,
  getSecuritySummary,
  getAuditLogStats,
  getAuditLog,
} from '../api'

/* ── Shared components ─────────────────────────────────────────── */

function StatusDot({ status }: { status: 'green' | 'amber' | 'red' | 'muted' }) {
  const color = status === 'green' ? '#22c55e' : status === 'amber' ? '#f59e0b' : status === 'red' ? '#ef4444' : '#52525b'
  return <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: color, flexShrink: 0 }} />
}

function SectionCard({ title, status, children, linkTo, linkLabel = 'View' }: {
  title: string; status?: 'green' | 'amber' | 'red' | 'muted'
  children: React.ReactNode; linkTo: string; linkLabel?: string
}) {
  const nav = useNavigate()
  return (
    <div style={{
      flex: 1, minWidth: 240,
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: 10, padding: 0,
      display: 'flex', flexDirection: 'column',
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '14px 18px 10px',
        borderBottom: '1px solid var(--color-border)',
      }}>
        {status && <StatusDot status={status} />}
        <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-secondary)', flex: 1 }}>
          {title}
        </div>
        <button onClick={() => nav(linkTo)} style={{
          background: 'none', border: 'none', color: 'var(--color-accent)',
          fontSize: '11px', cursor: 'pointer', fontWeight: 500,
          fontFamily: 'inherit', padding: 0,
        }}>
          {linkLabel} &rarr;
        </button>
      </div>
      <div style={{ padding: '14px 18px 16px', flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {children}
      </div>
    </div>
  )
}

function Metric({ label, value, sub, warn }: { label: string; value: string | number; sub?: string; warn?: boolean }) {
  return (
    <div>
      <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: 2 }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
        <span style={{
          fontFamily: "'JetBrains Mono', monospace", fontSize: '22px', fontWeight: 700,
          color: warn ? '#ef4444' : 'var(--color-text-primary)', lineHeight: 1,
        }}>
          {value}
        </span>
        {sub && <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{sub}</span>}
      </div>
    </div>
  )
}

function ActionRow({ label, meta, onClick }: { label: string; meta?: string; onClick: () => void }) {
  return (
    <div
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '8px 12px', borderRadius: 6, cursor: 'pointer',
        background: 'var(--color-surface-2)',
        border: '1px solid var(--color-border)',
        transition: 'border-color 0.15s',
      }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--color-accent)' }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--color-border)' }}
    >
      <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', flex: 1 }}>{label}</span>
      {meta && <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>{meta}</span>}
      <span style={{ color: 'var(--color-text-muted)', fontSize: '12px' }}>&rarr;</span>
    </div>
  )
}

/* ── Main page ─────────────────────────────────────────────────── */

export default function CommandCenterPage() {
  const nav = useNavigate()

  const feedback = useQuery({ queryKey: ['cc-feedback'], queryFn: getFeedbackAnalytics, staleTime: 60_000 })
  const triage = useQuery({ queryKey: ['cc-triage'], queryFn: getTriageSummary, staleTime: 60_000 })
  const security = useQuery({ queryKey: ['cc-security'], queryFn: () => getSecuritySummary(1), staleTime: 120_000 })
  const auditStats = useQuery({ queryKey: ['cc-audit-stats'], queryFn: () => getAuditLogStats(1), staleTime: 60_000 })
  const recentAudit = useQuery({ queryKey: ['cc-audit-recent'], queryFn: () => getAuditLog(1, { limit: 8 }), staleTime: 60_000 })

  // Derive statuses
  const feedbackStatus: 'green' | 'amber' | 'red' = !triage.data ? 'muted' as never :
    triage.data.total_pending > 10 ? 'red' : triage.data.total_pending > 3 ? 'amber' : 'green'

  const secPct = security.data?.implementation_pct ?? 0
  const secStatus: 'green' | 'amber' | 'red' = !security.data ? 'muted' as never :
    secPct >= 80 ? 'green' : secPct >= 50 ? 'amber' : 'red'

  const stats = auditStats.data

  return (
    <div style={{ padding: '2rem', maxWidth: 1100 }}>
      {/* Header */}
      <div style={{ marginBottom: '1.75rem' }}>
        <h1 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 4 }}>
          Command Center
        </h1>
        <p style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
          Platform overview — actionable signals across all systems
        </p>
      </div>

      {/* Summary cards row */}
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 20 }}>

        {/* Feedback & Triage */}
        <SectionCard title="Feedback Queue" status={feedbackStatus} linkTo="/feedback-triage">
          {triage.data ? (
            <>
              <div style={{ display: 'flex', gap: 20 }}>
                <Metric label="Pending triage" value={triage.data.total_pending} warn={triage.data.total_pending > 5} />
                <Metric label="Triaged" value={triage.data.total_triaged} />
              </div>
              {triage.data.total_duplicates > 0 && (
                <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                  {triage.data.total_duplicates} duplicates detected
                </div>
              )}
              {feedback.data && (
                <div style={{ display: 'flex', gap: 20, marginTop: 2 }}>
                  <Metric label="NPS" value={feedback.data.avg_nps_score?.toFixed(1) ?? '—'} />
                  <Metric label="Total" value={feedback.data.total_count} />
                </div>
              )}
            </>
          ) : (
            <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Loading...</div>
          )}
        </SectionCard>

        {/* Security & Compliance */}
        <SectionCard title="Security Posture" status={secStatus} linkTo="/security">
          {security.data ? (
            <>
              <div style={{ display: 'flex', gap: 20 }}>
                <Metric label="Implementation" value={`${security.data.implementation_pct}%`} />
                <Metric label="Controls" value={`${security.data.controls_implemented}/${security.data.controls_total}`} />
              </div>
              <div style={{ display: 'flex', gap: 20 }}>
                <Metric label="Vendors" value={security.data.total_vendors} />
                <Metric label="Critical vendors" value={security.data.critical_vendors}
                  warn={security.data.critical_vendors > 0} />
              </div>
              {security.data.overdue_reviews > 0 && (
                <div style={{ fontSize: '11px', color: '#ef4444' }}>
                  {security.data.overdue_reviews} overdue review{security.data.overdue_reviews > 1 ? 's' : ''}
                </div>
              )}
            </>
          ) : (
            <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Loading...</div>
          )}
        </SectionCard>

        {/* AI & Automation */}
        <SectionCard title="AI & Automation" status="green" linkTo="/skill-graph" linkLabel="Graph">
          <div style={{ display: 'flex', gap: 20 }}>
            <Metric label="Commands" value={18} />
            <Metric label="Agents" value={13} />
          </div>
          <div style={{ display: 'flex', gap: 20 }}>
            <Metric label="Rules" value={2} />
            <Metric label="Connections" value={41} />
          </div>
          <div style={{ fontSize: '11px', color: '#22c55e', marginTop: 2 }}>
            Autonomy Level 4 — Bounded
          </div>
        </SectionCard>
      </div>

      {/* Bottom row: Activity feed + Quick actions */}
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>

        {/* Recent activity */}
        <div style={{
          flex: '1.5 1 400px', minWidth: 380,
          background: 'var(--color-surface)', border: '1px solid var(--color-border)',
          borderRadius: 10, padding: 0,
        }}>
          <div style={{
            display: 'flex', alignItems: 'center',
            padding: '14px 18px 10px',
            borderBottom: '1px solid var(--color-border)',
          }}>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-secondary)', flex: 1 }}>
              Recent Activity
            </div>
            {stats && (
              <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>
                {stats.total_events} total events
              </span>
            )}
          </div>
          <div style={{ padding: '12px 18px 16px' }}>
            {recentAudit.data?.entries?.length ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {recentAudit.data.entries.map((entry) => (
                  <div key={entry.id} style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '6px 0',
                    borderBottom: '1px solid var(--color-border)',
                    fontSize: '12px',
                  }}>
                    <span style={{
                      fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.06em',
                      color: entry.action === 'create' ? '#22c55e' : entry.action === 'delete' ? '#ef4444' : '#6366f1',
                      fontWeight: 600, minWidth: 50,
                    }}>
                      {entry.action}
                    </span>
                    <span style={{ color: 'var(--color-text-secondary)', flex: 1 }}>
                      {entry.entity_type} #{entry.entity_id}
                    </span>
                    <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>
                      {new Date(entry.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            ) : recentAudit.isLoading ? (
              <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', padding: '12px 0' }}>Loading...</div>
            ) : (
              <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', padding: '12px 0' }}>No recent activity</div>
            )}
            <button
              onClick={() => nav('/audit-log')}
              style={{
                marginTop: 10, background: 'none', border: 'none',
                color: 'var(--color-accent)', fontSize: '11px', cursor: 'pointer',
                fontFamily: 'inherit', padding: 0, fontWeight: 500,
              }}
            >
              View full audit log &rarr;
            </button>
          </div>
        </div>

        {/* Quick actions */}
        <div style={{
          flex: '1 1 280px', minWidth: 260,
          background: 'var(--color-surface)', border: '1px solid var(--color-border)',
          borderRadius: 10, padding: 0,
        }}>
          <div style={{
            padding: '14px 18px 10px',
            borderBottom: '1px solid var(--color-border)',
            fontSize: '12px', fontWeight: 600, color: 'var(--color-text-secondary)',
          }}>
            Quick Actions
          </div>
          <div style={{ padding: '12px 14px 16px', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <ActionRow label="Invite tester" meta="Generate link" onClick={() => nav('/tester-links')} />
            <ActionRow label="Toggle feature flag" meta="Flags" onClick={() => nav('/feature-flags')} />
            <ActionRow label="Create experiment" meta="A/B test" onClick={() => nav('/experimentation')} />
            <ActionRow label="Triage feedback" meta={triage.data ? `${triage.data.total_pending} pending` : ''} onClick={() => nav('/feedback-triage')} />
            <ActionRow label="View risk framework" meta="Dimensions" onClick={() => nav('/risk-rating')} />
            <ActionRow label="Explore skill graph" meta="32 nodes" onClick={() => nav('/skill-graph')} />
          </div>
        </div>
      </div>
    </div>
  )
}
