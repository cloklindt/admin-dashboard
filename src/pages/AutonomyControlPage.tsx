/**
 * Autonomy Control Center
 *
 * Admin page for managing agent runs, budgets, tool registry, scheduled jobs,
 * policy rules, policy decisions, and business actions.
 */
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { request } from '../api'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AgentRunItem {
  id: number
  project_id: number
  run_type: string
  status: string
  domain: string | null
  risk_tier: string | null
  cost_tokens: number
  cost_usd_estimate: number
  workflow_state: string
  created_at: string | null
}

interface AgentBudgetItem {
  id: number
  agent_id: string
  domain: string
  budget_type: string
  budget_limit: number
  budget_used: number
  period: string
  period_start: string | null
}

interface ToolRegistryItem {
  id: number
  tool_name: string
  risk_tier: string
  enabled: boolean
}

interface ScheduledJobItem {
  id: number
  job_type: string
  cron_expression: string | null
  event_trigger: string | null
  agent_id: string
  enabled: boolean
  last_run_at: string | null
  next_run_at: string | null
}

interface PolicyRuleItem {
  id: number
  domain: string
  action_type: string
  risk_tier: string
  condition_json: Record<string, unknown> | null
  cooldown_seconds: number
  requires_approval: boolean
  enabled: boolean
}

interface PolicyDecisionItem {
  id: number
  policy_rule_id: number | null
  agent_run_id: number | null
  decision: string
  reason: string
  decided_at: string | null
}

interface BusinessActionItem {
  id: number
  org_id: number | null
  action_type: string
  actor_type: string
  actor_id: string
  target_type: string
  target_id: string
  details_json: Record<string, unknown> | null
  correlation_id: string
  occurred_at: string | null
}

// ---------------------------------------------------------------------------
// Shared styles
// ---------------------------------------------------------------------------

const tableStyle: React.CSSProperties = {
  width: '100%', borderCollapse: 'collapse', fontSize: '12.5px',
}
const thStyle: React.CSSProperties = {
  textAlign: 'left', padding: '8px 10px', fontWeight: 600,
  color: 'var(--color-text-muted)', borderBottom: '2px solid var(--color-border)',
  fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.04em',
}
const tdStyle: React.CSSProperties = {
  padding: '7px 10px', borderBottom: '1px solid var(--color-border)',
  color: 'var(--color-text-primary)',
}
const inputStyle: React.CSSProperties = {
  padding: '4px 8px', borderRadius: 4, fontSize: '12px',
  border: '1px solid var(--color-border)', background: 'var(--color-surface)',
  color: 'var(--color-text-primary)', width: 180,
}
const btnStyle: React.CSSProperties = {
  padding: '3px 10px', borderRadius: 4, fontSize: '11px',
  border: '1px solid var(--color-border)',
  background: 'var(--color-surface-2)',
  color: 'var(--color-text-secondary)',
  cursor: 'pointer',
}

function Badge({ label, color }: { label: string; color: string }) {
  return (
    <span style={{
      display: 'inline-block', padding: '1px 7px', borderRadius: 4,
      fontSize: 10, fontWeight: 700, textTransform: 'uppercase',
      letterSpacing: '0.04em', background: 'var(--color-surface-2)',
      color, border: `1px solid ${color}33`,
    }}>
      {label}
    </span>
  )
}

function workflowBadge(state: string) {
  const colorMap: Record<string, string> = {
    planned: 'var(--color-text-muted)',
    approved: '#3b82f6',
    executing: '#f59e0b',
    completed: 'var(--color-success)',
    failed: '#ef4444',
    paused: '#8b5cf6',
  }
  return <Badge label={state} color={colorMap[state] ?? 'var(--color-text-muted)'} />
}

function riskBadge(tier: string | null) {
  if (!tier) return null
  const colorMap: Record<string, string> = {
    low: 'var(--color-success)',
    medium: '#f59e0b',
    high: '#ef4444',
    critical: '#dc2626',
  }
  return <Badge label={tier} color={colorMap[tier] ?? 'var(--color-text-muted)'} />
}

function decisionBadge(decision: string) {
  const colorMap: Record<string, string> = {
    allow: 'var(--color-success)',
    deny: '#ef4444',
    approval_required: '#f59e0b',
  }
  return <Badge label={decision.replace('_', ' ')} color={colorMap[decision] ?? 'var(--color-text-muted)'} />
}

// ---------------------------------------------------------------------------
// Tabs
// ---------------------------------------------------------------------------

type TabKey = 'runs' | 'budgets' | 'tools' | 'jobs' | 'policies' | 'decisions' | 'actions'

const TABS: { key: TabKey; label: string }[] = [
  { key: 'runs', label: 'Agent Runs' },
  { key: 'budgets', label: 'Budgets' },
  { key: 'tools', label: 'Tool Registry' },
  { key: 'jobs', label: 'Scheduled Jobs' },
  { key: 'policies', label: 'Policies' },
  { key: 'decisions', label: 'Policy Decisions' },
  { key: 'actions', label: 'Business Actions' },
]

// ---------------------------------------------------------------------------
// Agent Runs Tab
// ---------------------------------------------------------------------------

function AgentRunsTab() {
  const [domainFilter, setDomainFilter] = useState('')
  const { data: runs = [], isLoading } = useQuery({
    queryKey: ['agent-runs', domainFilter],
    queryFn: () => request<AgentRunItem[]>(
      `/admin/agent-runs${domainFilter ? `?domain=${domainFilter}` : ''}`
    ),
  })

  return (
    <div>
      <div style={{ marginBottom: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
        <label style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>Domain:</label>
        <input
          type="text"
          placeholder="Filter by domain..."
          value={domainFilter}
          onChange={e => setDomainFilter(e.target.value)}
          style={inputStyle}
        />
      </div>
      {isLoading ? (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '12px' }}>Loading...</div>
      ) : runs.length === 0 ? (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '12px', padding: 20, textAlign: 'center' }}>
          No agent runs found. Runs will appear here when autonomous agents execute workflows.
        </div>
      ) : (
        <table style={tableStyle}>
          <thead>
            <tr>
              <th style={thStyle}>ID</th>
              <th style={thStyle}>Domain</th>
              <th style={thStyle}>Risk</th>
              <th style={thStyle}>State</th>
              <th style={thStyle}>Status</th>
              <th style={thStyle}>Tokens</th>
              <th style={thStyle}>Created</th>
            </tr>
          </thead>
          <tbody>
            {runs.map(run => (
              <tr key={run.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                <td style={tdStyle}>{run.id}</td>
                <td style={tdStyle}>{run.domain ?? '-'}</td>
                <td style={tdStyle}>{riskBadge(run.risk_tier)}</td>
                <td style={tdStyle}>{workflowBadge(run.workflow_state)}</td>
                <td style={tdStyle}>{run.status}</td>
                <td style={tdStyle}>{run.cost_tokens}</td>
                <td style={tdStyle}>{run.created_at ? new Date(run.created_at).toLocaleString() : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Budgets Tab
// ---------------------------------------------------------------------------

function BudgetsTab() {
  const { data: budgets = [], isLoading } = useQuery({
    queryKey: ['agent-budgets'],
    queryFn: () => request<AgentBudgetItem[]>('/admin/agent-budgets'),
  })

  return (
    <div>
      {isLoading ? (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '12px' }}>Loading...</div>
      ) : budgets.length === 0 ? (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '12px', padding: 20, textAlign: 'center' }}>
          No budget records configured. Set up agent budgets to enforce spending limits.
        </div>
      ) : (
        <table style={tableStyle}>
          <thead>
            <tr>
              <th style={thStyle}>Agent</th>
              <th style={thStyle}>Domain</th>
              <th style={thStyle}>Type</th>
              <th style={thStyle}>Period</th>
              <th style={thStyle}>Usage</th>
              <th style={thStyle}>Limit</th>
            </tr>
          </thead>
          <tbody>
            {budgets.map(b => {
              const pct = b.budget_limit > 0 ? (b.budget_used / b.budget_limit) * 100 : 0
              const barColor = pct > 90 ? '#ef4444' : pct > 70 ? '#f59e0b' : 'var(--color-success)'
              return (
                <tr key={b.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={tdStyle}>{b.agent_id}</td>
                  <td style={tdStyle}>{b.domain}</td>
                  <td style={tdStyle}>{b.budget_type}</td>
                  <td style={tdStyle}>{b.period}</td>
                  <td style={{ ...tdStyle, minWidth: 140 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{
                        flex: 1, height: 6, borderRadius: 3,
                        background: 'var(--color-surface-2)',
                      }}>
                        <div style={{
                          width: `${Math.min(pct, 100)}%`, height: '100%',
                          borderRadius: 3, background: barColor,
                          transition: 'width 0.3s',
                        }} />
                      </div>
                      <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>
                        {pct.toFixed(0)}%
                      </span>
                    </div>
                  </td>
                  <td style={tdStyle}>{b.budget_used.toLocaleString()} / {b.budget_limit.toLocaleString()}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Tool Registry Tab
// ---------------------------------------------------------------------------

function ToolRegistryTab() {
  const queryClient = useQueryClient()
  const { data: tools = [], isLoading } = useQuery({
    queryKey: ['tool-registry'],
    queryFn: () => request<ToolRegistryItem[]>('/admin/tool-registry'),
  })

  const toggleMut = useMutation({
    mutationFn: (tool: ToolRegistryItem) =>
      request<ToolRegistryItem>(`/admin/tool-registry/${tool.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ enabled: !tool.enabled }),
      }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['tool-registry'] }),
  })

  return (
    <div>
      {isLoading ? (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '12px' }}>Loading...</div>
      ) : tools.length === 0 ? (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '12px', padding: 20, textAlign: 'center' }}>
          No tools registered. Tools will appear here when agents register their capabilities.
        </div>
      ) : (
        <table style={tableStyle}>
          <thead>
            <tr>
              <th style={thStyle}>Tool Name</th>
              <th style={thStyle}>Risk Tier</th>
              <th style={thStyle}>Enabled</th>
              <th style={thStyle}>Action</th>
            </tr>
          </thead>
          <tbody>
            {tools.map(t => (
              <tr key={t.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                <td style={tdStyle}>{t.tool_name}</td>
                <td style={tdStyle}>{riskBadge(t.risk_tier)}</td>
                <td style={tdStyle}>
                  <Badge
                    label={t.enabled ? 'ON' : 'OFF'}
                    color={t.enabled ? 'var(--color-success)' : '#ef4444'}
                  />
                </td>
                <td style={tdStyle}>
                  <button
                    onClick={() => toggleMut.mutate(t)}
                    disabled={toggleMut.isPending}
                    style={btnStyle}
                  >
                    {t.enabled ? 'Disable' : 'Enable'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Scheduled Jobs Tab
// ---------------------------------------------------------------------------

function ScheduledJobsTab() {
  const queryClient = useQueryClient()
  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ['scheduled-jobs'],
    queryFn: () => request<ScheduledJobItem[]>('/admin/scheduled-jobs'),
  })

  const toggleMut = useMutation({
    mutationFn: (job: ScheduledJobItem) =>
      request<ScheduledJobItem>(`/admin/scheduled-jobs/${job.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ enabled: !job.enabled }),
      }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['scheduled-jobs'] }),
  })

  return (
    <div>
      {isLoading ? (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '12px' }}>Loading...</div>
      ) : jobs.length === 0 ? (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '12px', padding: 20, textAlign: 'center' }}>
          No scheduled jobs configured. Jobs will appear here when recurring agent tasks are set up.
        </div>
      ) : (
        <table style={tableStyle}>
          <thead>
            <tr>
              <th style={thStyle}>Job Type</th>
              <th style={thStyle}>Agent</th>
              <th style={thStyle}>Schedule</th>
              <th style={thStyle}>Enabled</th>
              <th style={thStyle}>Last Run</th>
              <th style={thStyle}>Next Run</th>
              <th style={thStyle}>Action</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map(j => (
              <tr key={j.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                <td style={tdStyle}>{j.job_type}</td>
                <td style={tdStyle}>{j.agent_id}</td>
                <td style={tdStyle}>{j.cron_expression ?? j.event_trigger ?? '-'}</td>
                <td style={tdStyle}>
                  <Badge
                    label={j.enabled ? 'ON' : 'OFF'}
                    color={j.enabled ? 'var(--color-success)' : '#ef4444'}
                  />
                </td>
                <td style={tdStyle}>{j.last_run_at ? new Date(j.last_run_at).toLocaleString() : '-'}</td>
                <td style={tdStyle}>{j.next_run_at ? new Date(j.next_run_at).toLocaleString() : '-'}</td>
                <td style={tdStyle}>
                  <button
                    onClick={() => toggleMut.mutate(j)}
                    disabled={toggleMut.isPending}
                    style={btnStyle}
                  >
                    {j.enabled ? 'Disable' : 'Enable'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Policies Tab
// ---------------------------------------------------------------------------

function PoliciesTab() {
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [formDomain, setFormDomain] = useState('')
  const [formActionType, setFormActionType] = useState('')
  const [formRiskTier, setFormRiskTier] = useState('low')
  const [formCooldown, setFormCooldown] = useState(0)
  const [formApproval, setFormApproval] = useState(false)

  const { data: policies = [], isLoading } = useQuery({
    queryKey: ['policies'],
    queryFn: () => request<PolicyRuleItem[]>('/admin/policies'),
  })

  const toggleMut = useMutation({
    mutationFn: (p: PolicyRuleItem) =>
      request<PolicyRuleItem>(`/admin/policies/${p.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ enabled: !p.enabled }),
      }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['policies'] }),
  })

  const createMut = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      request<PolicyRuleItem>('/admin/policies', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['policies'] })
      setShowForm(false)
      setFormDomain('')
      setFormActionType('')
      setFormRiskTier('low')
      setFormCooldown(0)
      setFormApproval(false)
    },
  })

  return (
    <div>
      <div style={{ marginBottom: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
        <button onClick={() => setShowForm(!showForm)} style={{
          ...btnStyle, background: 'var(--color-accent)', color: '#fff',
          border: '1px solid var(--color-accent)',
        }}>
          {showForm ? 'Cancel' : '+ New Policy'}
        </button>
      </div>

      {showForm && (
        <div style={{
          padding: 16, marginBottom: 16, borderRadius: 6,
          border: '1px solid var(--color-border)', background: 'var(--color-surface)',
        }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 10 }}>
            <div>
              <label style={{ fontSize: '11px', color: 'var(--color-text-muted)', display: 'block', marginBottom: 2 }}>Domain</label>
              <input value={formDomain} onChange={e => setFormDomain(e.target.value)} placeholder="e.g. growth" style={inputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '11px', color: 'var(--color-text-muted)', display: 'block', marginBottom: 2 }}>Action Type</label>
              <input value={formActionType} onChange={e => setFormActionType(e.target.value)} placeholder="e.g. send_email" style={inputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '11px', color: 'var(--color-text-muted)', display: 'block', marginBottom: 2 }}>Risk Tier</label>
              <select value={formRiskTier} onChange={e => setFormRiskTier(e.target.value)} style={{ ...inputStyle, width: '100%' }}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 10 }}>
            <div>
              <label style={{ fontSize: '11px', color: 'var(--color-text-muted)', display: 'block', marginBottom: 2 }}>Cooldown (s)</label>
              <input type="number" value={formCooldown} onChange={e => setFormCooldown(Number(e.target.value))} style={{ ...inputStyle, width: 100 }} />
            </div>
            <label style={{ fontSize: '12px', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 14 }}>
              <input type="checkbox" checked={formApproval} onChange={e => setFormApproval(e.target.checked)} />
              Requires Approval
            </label>
          </div>
          <button
            onClick={() => createMut.mutate({
              domain: formDomain, action_type: formActionType,
              risk_tier: formRiskTier, cooldown_seconds: formCooldown,
              requires_approval: formApproval, enabled: true,
            })}
            disabled={!formDomain || !formActionType || createMut.isPending}
            style={{ ...btnStyle, background: 'var(--color-accent)', color: '#fff', border: '1px solid var(--color-accent)' }}
          >
            Create Policy
          </button>
        </div>
      )}

      {isLoading ? (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '12px' }}>Loading...</div>
      ) : policies.length === 0 ? (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '12px', padding: 20, textAlign: 'center' }}>
          No policy rules configured. Create policies to govern autonomous agent actions.
        </div>
      ) : (
        <table style={tableStyle}>
          <thead>
            <tr>
              <th style={thStyle}>ID</th>
              <th style={thStyle}>Domain</th>
              <th style={thStyle}>Action</th>
              <th style={thStyle}>Risk Tier</th>
              <th style={thStyle}>Cooldown</th>
              <th style={thStyle}>Approval</th>
              <th style={thStyle}>Enabled</th>
              <th style={thStyle}>Action</th>
            </tr>
          </thead>
          <tbody>
            {policies.map(p => (
              <tr key={p.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                <td style={tdStyle}>{p.id}</td>
                <td style={tdStyle}>{p.domain}</td>
                <td style={tdStyle}>{p.action_type}</td>
                <td style={tdStyle}>{riskBadge(p.risk_tier)}</td>
                <td style={tdStyle}>{p.cooldown_seconds > 0 ? `${p.cooldown_seconds}s` : '-'}</td>
                <td style={tdStyle}>
                  {p.requires_approval
                    ? <Badge label="YES" color="#f59e0b" />
                    : <span style={{ color: 'var(--color-text-muted)', fontSize: '11px' }}>No</span>}
                </td>
                <td style={tdStyle}>
                  <Badge
                    label={p.enabled ? 'ON' : 'OFF'}
                    color={p.enabled ? 'var(--color-success)' : '#ef4444'}
                  />
                </td>
                <td style={tdStyle}>
                  <button
                    onClick={() => toggleMut.mutate(p)}
                    disabled={toggleMut.isPending}
                    style={btnStyle}
                  >
                    {p.enabled ? 'Disable' : 'Enable'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Policy Decisions Tab
// ---------------------------------------------------------------------------

function PolicyDecisionsTab() {
  const { data: decisions = [], isLoading } = useQuery({
    queryKey: ['policy-decisions'],
    queryFn: () => request<PolicyDecisionItem[]>('/admin/policy-decisions'),
  })

  return (
    <div>
      {isLoading ? (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '12px' }}>Loading...</div>
      ) : decisions.length === 0 ? (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '12px', padding: 20, textAlign: 'center' }}>
          No policy decisions recorded. Decisions will appear here when agents request action authorization.
        </div>
      ) : (
        <table style={tableStyle}>
          <thead>
            <tr>
              <th style={thStyle}>ID</th>
              <th style={thStyle}>Decision</th>
              <th style={thStyle}>Reason</th>
              <th style={thStyle}>Rule ID</th>
              <th style={thStyle}>Run ID</th>
              <th style={thStyle}>Decided At</th>
            </tr>
          </thead>
          <tbody>
            {decisions.map(d => (
              <tr key={d.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                <td style={tdStyle}>{d.id}</td>
                <td style={tdStyle}>{decisionBadge(d.decision)}</td>
                <td style={{ ...tdStyle, maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {d.reason}
                </td>
                <td style={tdStyle}>{d.policy_rule_id ?? '-'}</td>
                <td style={tdStyle}>{d.agent_run_id ?? '-'}</td>
                <td style={tdStyle}>{d.decided_at ? new Date(d.decided_at).toLocaleString() : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Business Actions Tab
// ---------------------------------------------------------------------------

function BusinessActionsTab() {
  const [actionTypeFilter, setActionTypeFilter] = useState('')
  const [actorTypeFilter, setActorTypeFilter] = useState('')

  const params = new URLSearchParams()
  if (actionTypeFilter) params.set('action_type', actionTypeFilter)
  if (actorTypeFilter) params.set('actor_type', actorTypeFilter)
  const qs = params.toString()

  const { data: actions = [], isLoading } = useQuery({
    queryKey: ['business-actions', actionTypeFilter, actorTypeFilter],
    queryFn: () => request<BusinessActionItem[]>(
      `/admin/business-actions${qs ? `?${qs}` : ''}`
    ),
  })

  return (
    <div>
      <div style={{ marginBottom: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
        <label style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>Action Type:</label>
        <input
          type="text" placeholder="Filter..."
          value={actionTypeFilter}
          onChange={e => setActionTypeFilter(e.target.value)}
          style={inputStyle}
        />
        <label style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginLeft: 8 }}>Actor Type:</label>
        <input
          type="text" placeholder="user / agent / system"
          value={actorTypeFilter}
          onChange={e => setActorTypeFilter(e.target.value)}
          style={{ ...inputStyle, width: 140 }}
        />
      </div>
      {isLoading ? (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '12px' }}>Loading...</div>
      ) : actions.length === 0 ? (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '12px', padding: 20, textAlign: 'center' }}>
          No business actions recorded. Actions will appear here as agents and users perform operations.
        </div>
      ) : (
        <table style={tableStyle}>
          <thead>
            <tr>
              <th style={thStyle}>ID</th>
              <th style={thStyle}>Action Type</th>
              <th style={thStyle}>Actor</th>
              <th style={thStyle}>Target</th>
              <th style={thStyle}>Correlation ID</th>
              <th style={thStyle}>Occurred At</th>
            </tr>
          </thead>
          <tbody>
            {actions.map(a => (
              <tr key={a.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                <td style={tdStyle}>{a.id}</td>
                <td style={tdStyle}>{a.action_type}</td>
                <td style={tdStyle}>
                  <Badge label={a.actor_type} color={
                    a.actor_type === 'agent' ? '#3b82f6' :
                    a.actor_type === 'user' ? 'var(--color-success)' : 'var(--color-text-muted)'
                  } />
                  <span style={{ marginLeft: 4, fontSize: '11px' }}>{a.actor_id}</span>
                </td>
                <td style={tdStyle}>
                  <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{a.target_type}:</span>{' '}
                  {a.target_id}
                </td>
                <td style={{ ...tdStyle, fontSize: '10px', fontFamily: 'monospace', color: 'var(--color-text-muted)' }}>
                  {a.correlation_id.substring(0, 8)}...
                </td>
                <td style={tdStyle}>{a.occurred_at ? new Date(a.occurred_at).toLocaleString() : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------

export default function AutonomyControlPage() {
  const [activeTab, setActiveTab] = useState<TabKey>('runs')

  return (
    <div style={{ padding: '28px 32px', maxWidth: 1100 }}>
      <h1 style={{
        fontSize: '16px', fontWeight: 700,
        color: 'var(--color-text-primary)',
        marginBottom: 4, letterSpacing: '0.01em',
      }}>
        Autonomy Control Center
      </h1>
      <p style={{
        fontSize: '12px', color: 'var(--color-text-muted)',
        marginBottom: 20, lineHeight: 1.4,
      }}>
        Monitor and control autonomous agent workflows, budgets, tools, scheduled jobs, policy rules, and business actions.
      </p>

      {/* Tab bar */}
      <div style={{
        display: 'flex', gap: 0,
        borderBottom: '2px solid var(--color-border)',
        marginBottom: 20,
      }}>
        {TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{
              padding: '8px 16px',
              fontSize: '12px',
              fontWeight: activeTab === tab.key ? 600 : 400,
              color: activeTab === tab.key ? 'var(--color-accent)' : 'var(--color-text-secondary)',
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === tab.key ? '2px solid var(--color-accent)' : '2px solid transparent',
              marginBottom: -2,
              cursor: 'pointer',
              transition: 'color 0.15s, border-color 0.15s',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'runs' && <AgentRunsTab />}
      {activeTab === 'budgets' && <BudgetsTab />}
      {activeTab === 'tools' && <ToolRegistryTab />}
      {activeTab === 'jobs' && <ScheduledJobsTab />}
      {activeTab === 'policies' && <PoliciesTab />}
      {activeTab === 'decisions' && <PolicyDecisionsTab />}
      {activeTab === 'actions' && <BusinessActionsTab />}
    </div>
  )
}
