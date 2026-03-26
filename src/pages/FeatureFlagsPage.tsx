import { useEffect, useState } from 'react'
import { request } from '../api'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface FeatureFlag {
  id: number
  key: string
  description: string
  flag_type: string
  default_value: Record<string, unknown> | null
  enabled: boolean
  targeting_rules_json: Record<string, unknown> | null
  kill_switch: boolean
  created_at: string
  updated_at: string
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function FeatureFlagsPage() {
  const [flags, setFlags] = useState<FeatureFlag[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Create form state
  const [showCreate, setShowCreate] = useState(false)
  const [newKey, setNewKey] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [newType, setNewType] = useState('boolean')
  const [creating, setCreating] = useState(false)

  async function loadFlags() {
    try {
      setLoading(true)
      const data = await request<FeatureFlag[]>('/feature-flags')
      setFlags(data)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load flags')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void loadFlags() }, [])

  async function handleKillSwitch(flagId: number) {
    try {
      await request<FeatureFlag>(`/feature-flags/${flagId}/kill`, { method: 'POST' })
      await loadFlags()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kill switch toggle failed')
    }
  }

  async function handleCreate() {
    if (!newKey.trim()) return
    setCreating(true)
    try {
      const defaultValue = newType === 'percentage'
        ? { percentage: 0 }
        : { value: newType === 'boolean' ? true : '' }
      await request<FeatureFlag>('/feature-flags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: newKey.trim(),
          description: newDescription.trim(),
          flag_type: newType,
          default_value: defaultValue,
        }),
      })
      setNewKey('')
      setNewDescription('')
      setNewType('boolean')
      setShowCreate(false)
      await loadFlags()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Create failed')
    } finally {
      setCreating(false)
    }
  }

  async function handleToggleEnabled(flag: FeatureFlag) {
    try {
      await request<FeatureFlag>(`/feature-flags/${flag.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !flag.enabled }),
      })
      await loadFlags()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Toggle failed')
    }
  }

  const cellStyle: React.CSSProperties = {
    padding: '8px 12px',
    borderBottom: '1px solid var(--color-border)',
    fontSize: '12.5px',
  }

  const inputStyle: React.CSSProperties = {
    padding: '6px 10px',
    borderRadius: 6,
    border: '1px solid var(--color-border)',
    background: 'var(--color-surface)',
    color: 'var(--color-text-primary)',
    fontSize: '12.5px',
    width: '100%',
  }

  return (
    <div style={{ padding: 28, maxWidth: 960 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: 'var(--color-text-primary)' }}>
          Feature Flags
        </h2>
        <button
          onClick={() => setShowCreate(!showCreate)}
          style={{
            padding: '6px 14px', borderRadius: 6, fontSize: '12px', fontWeight: 600,
            background: 'var(--color-accent)', color: '#fff', border: 'none', cursor: 'pointer',
          }}
        >
          {showCreate ? 'Cancel' : '+ New Flag'}
        </button>
      </div>

      {error && (
        <div style={{
          padding: '8px 12px', marginBottom: 12, borderRadius: 6,
          background: 'rgba(220, 60, 60, 0.1)', color: '#dc3c3c', fontSize: '12px',
        }}>
          {error}
        </div>
      )}

      {showCreate && (
        <div style={{
          padding: 16, marginBottom: 16, borderRadius: 8,
          border: '1px solid var(--color-border)', background: 'var(--color-surface)',
        }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 120px', gap: 10, marginBottom: 10 }}>
            <input
              placeholder="Flag key (e.g. dark-mode)"
              value={newKey}
              onChange={e => setNewKey(e.target.value)}
              style={inputStyle}
            />
            <input
              placeholder="Description"
              value={newDescription}
              onChange={e => setNewDescription(e.target.value)}
              style={inputStyle}
            />
            <select value={newType} onChange={e => setNewType(e.target.value)} style={inputStyle}>
              <option value="boolean">Boolean</option>
              <option value="percentage">Percentage</option>
              <option value="variant">Variant</option>
            </select>
          </div>
          <button
            onClick={() => void handleCreate()}
            disabled={creating || !newKey.trim()}
            style={{
              padding: '6px 14px', borderRadius: 6, fontSize: '12px', fontWeight: 600,
              background: 'var(--color-accent)', color: '#fff', border: 'none', cursor: 'pointer',
              opacity: creating || !newKey.trim() ? 0.5 : 1,
            }}
          >
            {creating ? 'Creating...' : 'Create Flag'}
          </button>
        </div>
      )}

      {loading ? (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '12px', padding: 20 }}>Loading...</div>
      ) : flags.length === 0 ? (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '12.5px', padding: 20, textAlign: 'center' }}>
          No feature flags yet. Create one to get started.
        </div>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--color-border)' }}>
              <th style={{ ...cellStyle, textAlign: 'left', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', color: 'var(--color-text-muted)' }}>Key</th>
              <th style={{ ...cellStyle, textAlign: 'left', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', color: 'var(--color-text-muted)' }}>Type</th>
              <th style={{ ...cellStyle, textAlign: 'center', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', color: 'var(--color-text-muted)' }}>Enabled</th>
              <th style={{ ...cellStyle, textAlign: 'center', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', color: 'var(--color-text-muted)' }}>Kill Switch</th>
              <th style={{ ...cellStyle, textAlign: 'right', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', color: 'var(--color-text-muted)' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {flags.map(flag => (
              <tr key={flag.id}>
                <td style={{ ...cellStyle, color: 'var(--color-text-primary)', fontWeight: 500 }}>
                  <div>{flag.key}</div>
                  {flag.description && (
                    <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: 2 }}>
                      {flag.description}
                    </div>
                  )}
                </td>
                <td style={{ ...cellStyle, color: 'var(--color-text-secondary)' }}>
                  <span style={{
                    padding: '2px 8px', borderRadius: 4, fontSize: '11px',
                    background: 'var(--color-surface-2)', border: '1px solid var(--color-border)',
                  }}>
                    {flag.flag_type}
                  </span>
                </td>
                <td style={{ ...cellStyle, textAlign: 'center' }}>
                  <button
                    onClick={() => void handleToggleEnabled(flag)}
                    style={{
                      padding: '3px 10px', borderRadius: 4, fontSize: '11px', fontWeight: 500,
                      border: '1px solid var(--color-border)', cursor: 'pointer',
                      background: flag.enabled ? 'rgba(46, 160, 67, 0.15)' : 'rgba(200, 200, 200, 0.1)',
                      color: flag.enabled ? '#2ea043' : 'var(--color-text-muted)',
                    }}
                  >
                    {flag.enabled ? 'ON' : 'OFF'}
                  </button>
                </td>
                <td style={{ ...cellStyle, textAlign: 'center' }}>
                  {flag.kill_switch && (
                    <span style={{
                      padding: '2px 8px', borderRadius: 4, fontSize: '11px', fontWeight: 600,
                      background: 'rgba(220, 60, 60, 0.15)', color: '#dc3c3c',
                    }}>
                      KILLED
                    </span>
                  )}
                </td>
                <td style={{ ...cellStyle, textAlign: 'right' }}>
                  <button
                    onClick={() => void handleKillSwitch(flag.id)}
                    style={{
                      padding: '4px 10px', borderRadius: 4, fontSize: '11px', fontWeight: 600,
                      border: flag.kill_switch ? '1px solid var(--color-border)' : '1px solid #dc3c3c',
                      background: flag.kill_switch ? 'var(--color-surface)' : 'rgba(220, 60, 60, 0.1)',
                      color: flag.kill_switch ? 'var(--color-text-secondary)' : '#dc3c3c',
                      cursor: 'pointer',
                    }}
                  >
                    {flag.kill_switch ? 'Revive' : 'Kill'}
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
