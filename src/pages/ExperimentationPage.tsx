import { useEffect, useState } from 'react'

const API = '/api/v1'

interface ExperimentSummary {
  id: number
  name: string
  status: string
  goal_metric: string
  created_at: string
}

interface Variant {
  id: number
  name: string
  traffic_pct: number
  feature_flag_value: Record<string, unknown>
}

interface ExperimentDetail extends ExperimentSummary {
  hypothesis: string
  guardrail_metrics: string[]
  started_at: string | null
  stopped_at: string | null
  variants: Variant[]
}

interface ExperimentResultData {
  id: number
  experiment_id: number
  computed_at: string
  sample_size_control: number
  sample_size_treatment: number
  effect_size: number
  confidence_interval_low: number
  confidence_interval_high: number
  p_value: number
  guardrail_violations: Record<string, unknown> | null
  decision: string
}

const STATUS_COLORS: Record<string, string> = {
  draft: 'var(--color-text-muted)',
  running: 'var(--color-success, #22c55e)',
  stopped: 'var(--color-warning, #f59e0b)',
  promoted: 'var(--color-accent)',
  rolled_back: 'var(--color-danger, #ef4444)',
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span style={{
      display: 'inline-block',
      padding: '2px 8px',
      borderRadius: 4,
      fontSize: '11px',
      fontWeight: 600,
      background: (STATUS_COLORS[status] || 'var(--color-text-muted)') + '22',
      color: STATUS_COLORS[status] || 'var(--color-text-muted)',
      textTransform: 'uppercase',
      letterSpacing: '0.04em',
    }}>
      {status.replace('_', ' ')}
    </span>
  )
}

export default function ExperimentationPage() {
  const [experiments, setExperiments] = useState<ExperimentSummary[]>([])
  const [selected, setSelected] = useState<ExperimentDetail | null>(null)
  const [results, setResults] = useState<ExperimentResultData[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { void fetchList() }, [])

  async function fetchList() {
    setLoading(true)
    try {
      const res = await fetch(`${API}/experiments`, { headers: { 'X-User-Id': '1' } })
      if (res.ok) setExperiments(await res.json())
    } finally {
      setLoading(false)
    }
  }

  async function fetchDetail(id: number) {
    const [detailRes, resultsRes] = await Promise.all([
      fetch(`${API}/experiments/${id}`, { headers: { 'X-User-Id': '1' } }),
      fetch(`${API}/experiments/${id}/results`, { headers: { 'X-User-Id': '1' } }),
    ])
    if (detailRes.ok) setSelected(await detailRes.json())
    if (resultsRes.ok) setResults(await resultsRes.json())
  }

  async function doAction(id: number, action: string) {
    if (!confirm(`Are you sure you want to ${action} experiment #${id}?`)) return
    const res = await fetch(`${API}/experiments/${id}/${action}`, {
      method: 'POST',
      headers: { 'X-User-Id': '1' },
    })
    if (res.ok) {
      await fetchList()
      await fetchDetail(id)
    }
  }

  const sectionStyle = {
    padding: '24px 32px',
    maxWidth: 1100,
  }

  const tableStyle: React.CSSProperties = {
    width: '100%',
    borderCollapse: 'collapse' as const,
    fontSize: '12.5px',
  }

  const cellStyle: React.CSSProperties = {
    padding: '8px 12px',
    borderBottom: '1px solid var(--color-border)',
    textAlign: 'left' as const,
  }

  return (
    <div style={sectionStyle}>
      <h2 style={{ fontSize: '16px', fontWeight: 700, marginBottom: 16, color: 'var(--color-text-primary)' }}>
        Experimentation Platform
      </h2>

      {loading ? (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '12px' }}>Loading...</div>
      ) : experiments.length === 0 ? (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '12px' }}>No experiments yet.</div>
      ) : (
        <table style={tableStyle}>
          <thead>
            <tr style={{ background: 'var(--color-surface)' }}>
              <th style={cellStyle}>ID</th>
              <th style={cellStyle}>Name</th>
              <th style={cellStyle}>Status</th>
              <th style={cellStyle}>Goal Metric</th>
              <th style={cellStyle}>Created</th>
              <th style={cellStyle}></th>
            </tr>
          </thead>
          <tbody>
            {experiments.map(e => (
              <tr key={e.id} style={{ cursor: 'pointer' }} onClick={() => void fetchDetail(e.id)}>
                <td style={cellStyle}>{e.id}</td>
                <td style={cellStyle}>{e.name}</td>
                <td style={cellStyle}><StatusBadge status={e.status} /></td>
                <td style={cellStyle}>{e.goal_metric}</td>
                <td style={cellStyle}>{new Date(e.created_at).toLocaleDateString()}</td>
                <td style={cellStyle}>
                  {e.status === 'draft' && (
                    <button onClick={(ev) => { ev.stopPropagation(); void doAction(e.id, 'start') }}
                      style={{ fontSize: '11px', padding: '3px 8px', cursor: 'pointer' }}>Start</button>
                  )}
                  {e.status === 'running' && (
                    <>
                      <button onClick={(ev) => { ev.stopPropagation(); void doAction(e.id, 'stop') }}
                        style={{ fontSize: '11px', padding: '3px 8px', cursor: 'pointer', marginRight: 4 }}>Stop</button>
                      <button onClick={(ev) => { ev.stopPropagation(); void doAction(e.id, 'promote') }}
                        style={{ fontSize: '11px', padding: '3px 8px', cursor: 'pointer', marginRight: 4 }}>Promote</button>
                      <button onClick={(ev) => { ev.stopPropagation(); void doAction(e.id, 'rollback') }}
                        style={{ fontSize: '11px', padding: '3px 8px', cursor: 'pointer' }}>Rollback</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {selected && (
        <div style={{ marginTop: 24, padding: 16, background: 'var(--color-surface)', borderRadius: 8, border: '1px solid var(--color-border)' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: 8 }}>
            {selected.name} <StatusBadge status={selected.status} />
          </h3>
          <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', marginBottom: 8 }}>
            <strong>Hypothesis:</strong> {selected.hypothesis}
          </p>
          <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', marginBottom: 8 }}>
            <strong>Goal:</strong> {selected.goal_metric}
            {selected.guardrail_metrics.length > 0 && (
              <> | <strong>Guardrails:</strong> {selected.guardrail_metrics.join(', ')}</>
            )}
          </p>

          <h4 style={{ fontSize: '12px', fontWeight: 600, marginTop: 12, marginBottom: 6 }}>Variants</h4>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={cellStyle}>Name</th>
                <th style={cellStyle}>Traffic %</th>
              </tr>
            </thead>
            <tbody>
              {selected.variants.map(v => (
                <tr key={v.id}>
                  <td style={cellStyle}>{v.name}</td>
                  <td style={cellStyle}>{v.traffic_pct}%</td>
                </tr>
              ))}
            </tbody>
          </table>

          {results.length > 0 && (
            <>
              <h4 style={{ fontSize: '12px', fontWeight: 600, marginTop: 16, marginBottom: 6 }}>Latest Results</h4>
              {results.slice(0, 3).map(r => (
                <div key={r.id} style={{ padding: 8, marginBottom: 8, background: 'var(--color-bg)', borderRadius: 6, fontSize: '12px' }}>
                  <div><strong>Decision:</strong> <StatusBadge status={r.decision} /></div>
                  <div style={{ marginTop: 4 }}>
                    Effect: {(r.effect_size * 100).toFixed(2)}% |
                    CI: [{(r.confidence_interval_low * 100).toFixed(2)}%, {(r.confidence_interval_high * 100).toFixed(2)}%] |
                    p = {r.p_value.toFixed(4)} |
                    n(ctrl) = {r.sample_size_control}, n(treat) = {r.sample_size_treatment}
                  </div>
                  {r.guardrail_violations && (
                    <div style={{ color: 'var(--color-danger, #ef4444)', marginTop: 4 }}>
                      Guardrail violations: {Object.keys(r.guardrail_violations).join(', ')}
                    </div>
                  )}
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  )
}
