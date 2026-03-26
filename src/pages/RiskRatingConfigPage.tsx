/**
 * Admin Risk Framework Configuration Page
 *
 * Edit per-org risk rating dimension weights and band thresholds.
 * Uses GET/PATCH /orgs/{org_id}/risk-rating-config.
 */

import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getRiskRatingConfig, updateRiskRatingConfig } from '../api'
import type { RiskRatingConfigUpdate } from '../types'

const ORG_ID = 1

const DIMENSION_LABELS: Record<string, string> = {
  permitting: 'Permitting / Regulatory',
  construction: 'Construction',
  revenue: 'Revenue',
  counterparty: 'Counterparty',
  market: 'Market',
  operational: 'Operational',
  financing: 'Financing',
}

const BAND_LABELS: { key: string; band: string }[] = [
  { key: 'threshold_aaa', band: 'AAA' },
  { key: 'threshold_aa_plus', band: 'AA+' },
  { key: 'threshold_aa', band: 'AA' },
  { key: 'threshold_a_plus', band: 'A+' },
  { key: 'threshold_a', band: 'A' },
  { key: 'threshold_bbb_plus', band: 'BBB+' },
  { key: 'threshold_bbb', band: 'BBB' },
]

const DIMENSIONS = Object.keys(DIMENSION_LABELS)

function bandColor(band: string): string {
  if (band.startsWith('AAA')) return '#22c55e'
  if (band.startsWith('AA')) return '#3b82f6'
  if (band.startsWith('A')) return '#8b5cf6'
  if (band.startsWith('BBB')) return '#eab308'
  return '#ef4444'
}

export default function RiskRatingConfigPage() {
  const qc = useQueryClient()
  const { data, isLoading, error } = useQuery({
    queryKey: ['risk-rating-config', ORG_ID],
    queryFn: () => getRiskRatingConfig(ORG_ID),
  })

  const [weights, setWeights] = useState<Record<string, number>>({})
  const [thresholds, setThresholds] = useState<Record<string, number>>({})
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    if (!data) return
    const w: Record<string, number> = {}
    for (const dim of DIMENSIONS) {
      w[dim] = (data as unknown as Record<string, number>)[`weight_${dim}`] ?? 1 / 7
    }
    setWeights(w)
    const t: Record<string, number> = {}
    for (const { key } of BAND_LABELS) {
      t[key] = (data as unknown as Record<string, number>)[key] ?? 0
    }
    setThresholds(t)
    setDirty(false)
  }, [data])

  const { mutate: save, isPending: saving } = useMutation({
    mutationFn: (body: RiskRatingConfigUpdate) => updateRiskRatingConfig(ORG_ID, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['risk-rating-config', ORG_ID] })
      setDirty(false)
    },
  })

  function handleWeightChange(dim: string, val: number) {
    setWeights(prev => ({ ...prev, [dim]: val }))
    setDirty(true)
  }

  function handleThresholdChange(key: string, val: number) {
    setThresholds(prev => ({ ...prev, [key]: val }))
    setDirty(true)
  }

  function handleSave() {
    const body: RiskRatingConfigUpdate = {}
    for (const dim of DIMENSIONS) {
      (body as Record<string, number>)[`weight_${dim}`] = weights[dim]
    }
    for (const { key } of BAND_LABELS) {
      (body as Record<string, number>)[key] = thresholds[key]
    }
    save(body)
  }

  function handleResetWeights() {
    const even = 1 / 7
    const w: Record<string, number> = {}
    for (const dim of DIMENSIONS) w[dim] = even
    setWeights(w)
    setDirty(true)
  }

  function handleResetThresholds() {
    setThresholds({
      threshold_aaa: 9.0,
      threshold_aa_plus: 8.5,
      threshold_aa: 8.0,
      threshold_a_plus: 7.5,
      threshold_a: 7.0,
      threshold_bbb_plus: 6.5,
      threshold_bbb: 6.0,
    })
    setDirty(true)
  }

  const totalWeight = Object.values(weights).reduce((s, v) => s + v, 0)

  if (isLoading) {
    return (
      <div style={{ padding: 32, color: 'var(--color-text-muted)' }}>
        Loading risk rating configuration...
      </div>
    )
  }

  if (error) {
    return (
      <div style={{ padding: 32, color: 'var(--color-text-muted)' }}>
        Unable to load risk rating config.
      </div>
    )
  }

  return (
    <div style={{ padding: '28px 32px', maxWidth: 820 }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        marginBottom: 24,
      }}>
        <div>
          <h1 style={{
            margin: 0, fontSize: 18, fontWeight: 700,
            color: 'var(--color-text-primary)',
          }}>
            Risk Rating Framework
          </h1>
          <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 4 }}>
            Configure dimension weights and rating band thresholds
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {dirty && (
            <span style={{
              fontSize: 11, color: 'var(--color-text-muted)',
              alignSelf: 'center', marginRight: 4,
            }}>
              Unsaved changes
            </span>
          )}
          <button
            onClick={handleSave}
            disabled={saving || !dirty}
            style={{
              padding: '7px 16px', borderRadius: 6, fontSize: 12, fontWeight: 600,
              border: 'none', cursor: saving || !dirty ? 'not-allowed' : 'pointer',
              background: dirty ? 'var(--color-accent)' : 'var(--color-surface-2)',
              color: dirty ? '#fff' : 'var(--color-text-muted)',
              opacity: saving ? 0.6 : 1,
            }}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Dimension Weights */}
      <section style={{
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: 10, padding: 20, marginBottom: 20,
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          marginBottom: 16,
        }}>
          <h2 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)' }}>
            Dimension Weights
          </h2>
          <button
            onClick={handleResetWeights}
            style={{
              fontSize: 11, padding: '4px 10px', borderRadius: 4,
              border: '1px solid var(--color-border)',
              background: 'var(--color-surface-2)',
              color: 'var(--color-text-muted)', cursor: 'pointer',
            }}
          >
            Reset to Equal
          </button>
        </div>
        <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginBottom: 12 }}>
          Weights are automatically normalised to sum to 100%. Higher weight = more influence on composite score.
        </div>

        {DIMENSIONS.map(dim => {
          const raw = weights[dim] ?? 1 / 7
          const pct = totalWeight > 0 ? (raw / totalWeight) * 100 : 0
          return (
            <div key={dim} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '8px 0', borderBottom: '1px solid var(--color-border)',
            }}>
              <div style={{ width: 160, fontSize: 12, color: 'var(--color-text-secondary)' }}>
                {DIMENSION_LABELS[dim]}
              </div>
              <input
                type="range"
                min={0} max={1} step={0.01}
                value={raw}
                onChange={e => handleWeightChange(dim, parseFloat(e.target.value))}
                style={{ flex: 1, accentColor: 'var(--color-accent)' }}
              />
              <div style={{
                width: 50, textAlign: 'right', fontSize: 12, fontWeight: 600,
                color: 'var(--color-text-primary)',
              }}>
                {pct.toFixed(1)}%
              </div>
            </div>
          )
        })}

        <div style={{
          display: 'flex', justifyContent: 'flex-end',
          marginTop: 8, fontSize: 11, color: 'var(--color-text-muted)',
        }}>
          Total: {(Object.values(weights).reduce((s, v) => s + v, 0) * 100).toFixed(0)}%
          {' '}(normalised to 100% on save)
        </div>
      </section>

      {/* Rating Band Thresholds */}
      <section style={{
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: 10, padding: 20,
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          marginBottom: 16,
        }}>
          <h2 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)' }}>
            Rating Band Thresholds
          </h2>
          <button
            onClick={handleResetThresholds}
            style={{
              fontSize: 11, padding: '4px 10px', borderRadius: 4,
              border: '1px solid var(--color-border)',
              background: 'var(--color-surface-2)',
              color: 'var(--color-text-muted)', cursor: 'pointer',
            }}
          >
            Reset to Defaults
          </button>
        </div>
        <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginBottom: 12 }}>
          Composite score at or above the threshold receives that band. Thresholds must be descending. Below the lowest threshold maps to BB.
        </div>

        <div style={{
          display: 'grid', gridTemplateColumns: '80px 1fr 80px',
          gap: '8px 12px', alignItems: 'center',
        }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-text-muted)' }}>Band</div>
          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-text-muted)' }}>Minimum Score</div>
          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-text-muted)', textAlign: 'center' }}>Range</div>

          {BAND_LABELS.map(({ key, band }, i) => {
            const val = thresholds[key] ?? 0
            const upper = i === 0 ? 10.0 : thresholds[BAND_LABELS[i - 1].key] ?? 10
            return (
              <div key={key} style={{ display: 'contents' }}>
                <div style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                }}>
                  <span style={{
                    display: 'inline-block', width: 8, height: 8, borderRadius: '50%',
                    background: bandColor(band),
                  }} />
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text-primary)' }}>
                    {band}
                  </span>
                </div>
                <input
                  type="number"
                  min={0} max={10} step={0.1}
                  value={val}
                  onChange={e => handleThresholdChange(key, parseFloat(e.target.value) || 0)}
                  style={{
                    width: '100%', padding: '6px 10px', borderRadius: 5,
                    border: '1px solid var(--color-border)',
                    background: 'var(--color-surface-2)',
                    color: 'var(--color-text-primary)',
                    fontSize: 13,
                  }}
                />
                <div style={{
                  fontSize: 11, color: 'var(--color-text-muted)', textAlign: 'center',
                }}>
                  {val.toFixed(1)} – {upper.toFixed(1)}
                </div>
              </div>
            )
          })}

          {/* BB floor row */}
          <div style={{ display: 'contents' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{
                display: 'inline-block', width: 8, height: 8, borderRadius: '50%',
                background: '#ef4444',
              }} />
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text-primary)' }}>BB</span>
            </div>
            <div style={{
              padding: '6px 10px', fontSize: 12, color: 'var(--color-text-muted)',
            }}>
              Below {(thresholds.threshold_bbb ?? 6.0).toFixed(1)} (floor)
            </div>
            <div style={{
              fontSize: 11, color: 'var(--color-text-muted)', textAlign: 'center',
            }}>
              0.0 – {(thresholds.threshold_bbb ?? 6.0).toFixed(1)}
            </div>
          </div>
        </div>
      </section>

      {/* Last updated */}
      {data?.updated_at && (
        <div style={{
          fontSize: 10, color: 'var(--color-text-muted)',
          marginTop: 12, textAlign: 'right',
        }}>
          Last updated: {new Date(data.updated_at).toLocaleString()}
        </div>
      )}
    </div>
  )
}
