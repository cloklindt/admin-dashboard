/**
 * Metric Snapshots viewer.
 *
 * Admin table showing daily aggregated metrics by org, filterable
 * by metric_key and date range.
 */
import { useEffect, useState } from 'react'
import { request } from '../api'

interface MetricSnapshot {
  id: number
  org_id: number
  metric_key: string
  metric_value: number
  dimensions_json: Record<string, string> | null
  period_start: string
  period_end: string
  computed_at: string
  completeness: string
}

export default function MetricSnapshotsPage() {
  const [snapshots, setSnapshots] = useState<MetricSnapshot[]>([])
  const [loading, setLoading] = useState(true)
  const [filterKey, setFilterKey] = useState('')
  const [filterOrg, setFilterOrg] = useState('')

  useEffect(() => {
    const params = new URLSearchParams()
    if (filterKey) params.set('metric_key', filterKey)
    if (filterOrg) params.set('org_id', filterOrg)
    const qs = params.toString()

    setLoading(true)
    request<MetricSnapshot[]>(`/admin/metrics${qs ? `?${qs}` : ''}`)
      .then(data => { setSnapshots(data); setLoading(false) })
      .catch(() => { setSnapshots([]); setLoading(false) })
  }, [filterKey, filterOrg])

  return (
    <div style={{ padding: '24px 28px' }}>
      <h1 style={{
        margin: '0 0 6px', fontSize: 15, fontWeight: 700,
        color: 'var(--color-text-primary)',
      }}>
        Metric Snapshots
      </h1>
      <p style={{ margin: '0 0 20px', fontSize: 12, color: 'var(--color-text-muted)' }}>
        Daily aggregated telemetry metrics across organisations.
      </p>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
        <input
          placeholder="Filter by metric key..."
          value={filterKey}
          onChange={e => setFilterKey(e.target.value)}
          style={{
            height: 32, padding: '0 10px', borderRadius: 6, fontSize: 12,
            background: 'var(--color-surface)', border: '1px solid var(--color-border)',
            color: 'var(--color-text-primary)', width: 220,
          }}
        />
        <input
          placeholder="Filter by org ID..."
          value={filterOrg}
          onChange={e => setFilterOrg(e.target.value)}
          style={{
            height: 32, padding: '0 10px', borderRadius: 6, fontSize: 12,
            background: 'var(--color-surface)', border: '1px solid var(--color-border)',
            color: 'var(--color-text-primary)', width: 120,
          }}
        />
      </div>

      {/* Table */}
      {loading ? (
        <div style={{ padding: 20, fontSize: 12, color: 'var(--color-text-muted)' }}>Loading...</div>
      ) : snapshots.length === 0 ? (
        <div style={{
          padding: '40px 20px', textAlign: 'center',
          fontSize: 12, color: 'var(--color-text-muted)',
          border: '1px solid var(--color-border)', borderRadius: 8,
          background: 'var(--color-surface)',
        }}>
          No metric snapshots found. Daily aggregation runs overnight.
        </div>
      ) : (
        <div style={{
          borderRadius: 8, border: '1px solid var(--color-border)',
          overflow: 'hidden',
        }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{
                background: 'var(--color-surface-2)',
                borderBottom: '1px solid var(--color-border)',
              }}>
                {['Org', 'Metric', 'Value', 'Dimensions', 'Period', 'Completeness'].map(h => (
                  <th
                    key={h}
                    style={{
                      padding: '8px 12px', textAlign: 'left', fontWeight: 600,
                      color: 'var(--color-text-muted)', fontSize: 11,
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {snapshots.map(s => (
                <tr key={s.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '7px 12px', color: 'var(--color-text-muted)' }}>
                    #{s.org_id}
                  </td>
                  <td style={{
                    padding: '7px 12px', color: 'var(--color-text-primary)',
                    fontFamily: 'var(--font-mono, monospace)', fontSize: 11,
                  }}>
                    {s.metric_key}
                  </td>
                  <td style={{
                    padding: '7px 12px', color: 'var(--color-accent)',
                    fontFamily: 'var(--font-mono, monospace)',
                    fontWeight: 600,
                  }}>
                    {s.metric_value.toLocaleString()}
                  </td>
                  <td style={{ padding: '7px 12px', color: 'var(--color-text-muted)', fontSize: 10 }}>
                    {s.dimensions_json ? JSON.stringify(s.dimensions_json) : '--'}
                  </td>
                  <td style={{ padding: '7px 12px', color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
                    {new Date(s.period_start).toLocaleDateString('en-GB', {
                      day: '2-digit', month: 'short', year: 'numeric',
                    })}
                  </td>
                  <td style={{ padding: '7px 12px' }}>
                    <span style={{
                      display: 'inline-flex', padding: '2px 8px', borderRadius: 4,
                      fontSize: 10, fontWeight: 600,
                      background: s.completeness === 'complete'
                        ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
                      color: s.completeness === 'complete' ? '#22c55e' : '#ef4444',
                      border: `1px solid ${s.completeness === 'complete' ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}`,
                    }}>
                      {s.completeness}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
