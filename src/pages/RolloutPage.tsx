/**
 * Autonomous Rollout Controller
 *
 * Admin page for managing progressive rollout plans with tier visualization,
 * status badges, and rollout lifecycle actions.
 */
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { request } from '../api'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface RolloutTier {
  pct: number
  observation_hours: number
}

interface RolloutPlan {
  id: number
  experiment_id: number | null
  name: string
  tiers: RolloutTier[]
  current_tier: number
  status: string
  feature_flag_key: string | null
  last_evaluated_at: string | null
  created_at: string
  updated_at: string | null
}

// ---------------------------------------------------------------------------
// Status badge
// ---------------------------------------------------------------------------

const STATUS_COLORS: Record<string, { bg: string; fg: string }> = {
  active:      { bg: 'var(--color-success-dim, #143d1c)', fg: 'var(--color-success, #4ade80)' },
  promoted:    { bg: 'var(--color-accent-dim, #1a2a4a)', fg: 'var(--color-accent, #60a5fa)' },
  rolled_back: { bg: 'var(--color-danger-dim, #3d1414)', fg: 'var(--color-danger, #f87171)' },
  paused:      { bg: 'var(--color-warning-dim, #3d3014)', fg: 'var(--color-warning, #facc15)' },
}

function StatusBadge({ status }: { status: string }) {
  const colors = STATUS_COLORS[status] ?? { bg: 'var(--color-surface-2)', fg: 'var(--color-text-muted)' }
  return (
    <span style={{
      display: 'inline-block',
      padding: '2px 8px',
      borderRadius: 4,
      fontSize: '11px',
      fontWeight: 600,
      background: colors.bg,
      color: colors.fg,
      textTransform: 'uppercase',
      letterSpacing: '0.04em',
    }}>
      {status.replace('_', ' ')}
    </span>
  )
}

// ---------------------------------------------------------------------------
// Tier progress visualization
// ---------------------------------------------------------------------------

function TierProgress({ tiers, currentTier, status }: { tiers: RolloutTier[]; currentTier: number; status: string }) {
  return (
    <div style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
      {tiers.map((tier, idx) => {
        const isComplete = status === 'promoted' || idx < currentTier
        const isCurrent = idx === currentTier && status === 'active'
        return (
          <div
            key={idx}
            title={`Tier ${idx + 1}: ${tier.pct}% for ${tier.observation_hours}h`}
            style={{
              width: 28,
              height: 8,
              borderRadius: 2,
              background: isComplete
                ? 'var(--color-success, #4ade80)'
                : isCurrent
                ? 'var(--color-accent, #60a5fa)'
                : 'var(--color-surface-2, #333)',
              opacity: isComplete || isCurrent ? 1 : 0.4,
              transition: 'background 0.2s',
            }}
          />
        )
      })}
      <span style={{ fontSize: '10px', color: 'var(--color-text-muted)', marginLeft: 4 }}>
        {status === 'promoted' ? '100%' : `${tiers[currentTier]?.pct ?? 0}%`}
      </span>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Create form
// ---------------------------------------------------------------------------

function CreateRolloutForm({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient()
  const [name, setName] = useState('')
  const [flagKey, setFlagKey] = useState('')
  const [tiersText, setTiersText] = useState('5/2, 25/4, 50/8, 100/24')

  const createMut = useMutation({
    mutationFn: (data: { name: string; tiers: RolloutTier[]; feature_flag_key?: string }) =>
      request<RolloutPlan>('/rollouts', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['rollouts'] })
      onClose()
    },
  })

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const tiers = tiersText.split(',').map(s => {
      const [pct, hours] = s.trim().split('/')
      return { pct: Number(pct), observation_hours: Number(hours) }
    })
    createMut.mutate({
      name,
      tiers,
      ...(flagKey ? { feature_flag_key: flagKey } : {}),
    })
  }

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '6px 8px', borderRadius: 4,
    border: '1px solid var(--color-border)', background: 'var(--color-surface)',
    color: 'var(--color-text-primary)', fontSize: '12px',
  }

  return (
    <form onSubmit={handleSubmit} style={{
      padding: 16, background: 'var(--color-surface)', borderRadius: 8,
      border: '1px solid var(--color-border)', marginBottom: 16,
    }}>
      <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: 12 }}>New Rollout Plan</div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 8 }}>
        <div style={{ flex: 1 }}>
          <label style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>Name</label>
          <input style={inputStyle} value={name} onChange={e => setName(e.target.value)} required />
        </div>
        <div style={{ flex: 1 }}>
          <label style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>Feature Flag Key</label>
          <input style={inputStyle} value={flagKey} onChange={e => setFlagKey(e.target.value)} placeholder="optional" />
        </div>
      </div>
      <div style={{ marginBottom: 12 }}>
        <label style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>Tiers (pct/hours, comma-separated)</label>
        <input style={inputStyle} value={tiersText} onChange={e => setTiersText(e.target.value)} required />
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="submit" style={{
          padding: '6px 14px', borderRadius: 4, border: 'none',
          background: 'var(--color-accent)', color: '#fff', fontSize: '12px', cursor: 'pointer',
        }}>
          Create
        </button>
        <button type="button" onClick={onClose} style={{
          padding: '6px 14px', borderRadius: 4, border: '1px solid var(--color-border)',
          background: 'transparent', color: 'var(--color-text-muted)', fontSize: '12px', cursor: 'pointer',
        }}>
          Cancel
        </button>
      </div>
    </form>
  )
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function RolloutPage() {
  const qc = useQueryClient()
  const [showCreate, setShowCreate] = useState(false)

  const { data: plans = [], isLoading } = useQuery<RolloutPlan[]>({
    queryKey: ['rollouts'],
    queryFn: () => request<RolloutPlan[]>('/rollouts'),
  })

  const actionMut = useMutation({
    mutationFn: ({ id, action }: { id: number; action: string }) =>
      request<RolloutPlan>(`/rollouts/${id}/${action}`, { method: 'POST' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['rollouts'] }),
  })

  const thStyle: React.CSSProperties = {
    textAlign: 'left', padding: '8px 10px', fontSize: '10.5px',
    fontWeight: 600, color: 'var(--color-text-muted)',
    textTransform: 'uppercase', letterSpacing: '0.06em',
    borderBottom: '1px solid var(--color-border)',
  }

  const tdStyle: React.CSSProperties = {
    padding: '8px 10px', fontSize: '12px', color: 'var(--color-text-primary)',
    borderBottom: '1px solid var(--color-border)',
  }

  const actionBtn = (label: string, planId: number, action: string, disabled: boolean) => (
    <button
      key={action}
      disabled={disabled}
      onClick={() => actionMut.mutate({ id: planId, action })}
      style={{
        padding: '3px 8px', borderRadius: 4, border: '1px solid var(--color-border)',
        background: 'var(--color-surface-2)', color: disabled ? 'var(--color-text-muted)' : 'var(--color-text-primary)',
        fontSize: '11px', cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.5 : 1,
      }}
    >
      {label}
    </button>
  )

  return (
    <div style={{ padding: 24, maxWidth: 1100 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--color-text-primary)', margin: 0 }}>
            Rollout Controller
          </h1>
          <p style={{ fontSize: '12px', color: 'var(--color-text-muted)', margin: '4px 0 0' }}>
            Progressive delivery with tiered traffic ramp-up and automatic rollback
          </p>
        </div>
        <button
          onClick={() => setShowCreate(!showCreate)}
          style={{
            padding: '6px 14px', borderRadius: 6, border: 'none',
            background: 'var(--color-accent)', color: '#fff',
            fontSize: '12px', fontWeight: 600, cursor: 'pointer',
          }}
        >
          {showCreate ? 'Cancel' : '+ New Plan'}
        </button>
      </div>

      {showCreate && <CreateRolloutForm onClose={() => setShowCreate(false)} />}

      {isLoading ? (
        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', padding: 20, textAlign: 'center' }}>
          Loading rollout plans...
        </div>
      ) : plans.length === 0 ? (
        <div style={{
          padding: 40, textAlign: 'center', color: 'var(--color-text-muted)',
          border: '1px dashed var(--color-border)', borderRadius: 8,
        }}>
          <div style={{ fontSize: '14px', marginBottom: 8 }}>No rollout plans yet</div>
          <div style={{ fontSize: '12px' }}>
            Create a plan to start progressive delivery with tiered traffic ramp-up.
          </div>
        </div>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={thStyle}>Name</th>
              <th style={thStyle}>Status</th>
              <th style={thStyle}>Progress</th>
              <th style={thStyle}>Flag Key</th>
              <th style={thStyle}>Created</th>
              <th style={thStyle}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {plans.map(plan => (
              <tr key={plan.id}>
                <td style={tdStyle}>{plan.name}</td>
                <td style={tdStyle}><StatusBadge status={plan.status} /></td>
                <td style={tdStyle}>
                  <TierProgress tiers={plan.tiers} currentTier={plan.current_tier} status={plan.status} />
                </td>
                <td style={{ ...tdStyle, fontSize: '11px', fontFamily: 'monospace' }}>
                  {plan.feature_flag_key || '--'}
                </td>
                <td style={{ ...tdStyle, fontSize: '11px', color: 'var(--color-text-muted)' }}>
                  {new Date(plan.created_at).toLocaleDateString()}
                </td>
                <td style={{ ...tdStyle, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  {actionBtn('Advance', plan.id, 'advance', plan.status !== 'active')}
                  {actionBtn('Pause', plan.id, 'pause', plan.status !== 'active')}
                  {actionBtn('Resume', plan.id, 'resume', plan.status !== 'paused')}
                  {actionBtn('Promote', plan.id, 'promote', plan.status !== 'active')}
                  {actionBtn('Rollback', plan.id, 'rollback', plan.status === 'rolled_back' || plan.status === 'promoted')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
