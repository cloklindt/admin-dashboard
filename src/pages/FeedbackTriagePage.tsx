import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  listFeedback,
  getTriageSummary,
  triggerTriage,
  listKBSuggestions,
  updateKBSuggestion,
} from '../api'
import type {
  FeedbackItemRead,
  TriageSummary,
  KBSuggestionRead,
} from '../api'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const CATEGORY_COLORS: Record<string, string> = {
  bug: '#ef4444',
  feature: '#3b82f6',
  performance: '#f59e0b',
  ux: '#8b5cf6',
  product: '#06b6d4',
  other: '#6b7280',
}

function Badge({ label, color }: { label: string; color?: string }) {
  return (
    <span style={{
      display: 'inline-block',
      padding: '2px 8px',
      borderRadius: 4,
      fontSize: '11px',
      fontWeight: 600,
      color: '#fff',
      background: color ?? '#6b7280',
      marginRight: 4,
    }}>
      {label}
    </span>
  )
}

function KpiCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div style={{
      flex: 1, minWidth: 120, padding: '14px 16px',
      background: 'var(--color-surface-2)',
      border: '1px solid var(--color-border)', borderRadius: 8,
      textAlign: 'center',
    }}>
      <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 4 }}>
        {value}
      </div>
      <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{label}</div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function FeedbackTriagePage() {
  const qc = useQueryClient()
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [statusFilter, setStatusFilter] = useState<string>('')

  const { data: summary } = useQuery<TriageSummary>({
    queryKey: ['triage-summary'],
    queryFn: getTriageSummary,
  })

  const { data: items, isLoading } = useQuery<FeedbackItemRead[]>({
    queryKey: ['feedback-list', statusFilter],
    queryFn: () => listFeedback(statusFilter || undefined),
  })

  const { data: suggestions } = useQuery<KBSuggestionRead[]>({
    queryKey: ['kb-suggestions'],
    queryFn: () => listKBSuggestions(),
  })

  const triageMut = useMutation({
    mutationFn: (id: number) => triggerTriage(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['feedback-list'] })
      void qc.invalidateQueries({ queryKey: ['triage-summary'] })
    },
  })

  const kbMut = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      updateKBSuggestion(id, status),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['kb-suggestions'] })
    },
  })

  return (
    <div style={{ padding: '24px 32px', maxWidth: 1200 }}>
      <h1 style={{ fontSize: '18px', fontWeight: 700, marginBottom: 20, color: 'var(--color-text-primary)' }}>
        Feedback Triage
      </h1>

      {/* KPI cards */}
      {summary && (
        <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
          <KpiCard label="Triaged" value={summary.total_triaged} />
          <KpiCard label="Pending" value={summary.total_pending} />
          <KpiCard label="Duplicates" value={summary.total_duplicates} />
          {summary.by_category.map(c => (
            <KpiCard key={c.category} label={c.category} value={c.count} />
          ))}
        </div>
      )}

      {/* Status filter */}
      <div style={{ marginBottom: 16, display: 'flex', gap: 8, alignItems: 'center' }}>
        <label style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Filter:</label>
        {['', 'pending', 'triaged', 'duplicate', 'resolved'].map(s => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            style={{
              padding: '4px 10px', borderRadius: 4, fontSize: '11px',
              border: '1px solid var(--color-border)',
              background: statusFilter === s ? 'var(--color-accent)' : 'var(--color-surface-2)',
              color: statusFilter === s ? '#fff' : 'var(--color-text-secondary)',
              cursor: 'pointer',
            }}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      {/* Feedback table */}
      {isLoading ? (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '12px' }}>Loading...</div>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', marginBottom: 32 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--color-border)', textAlign: 'left' }}>
              <th style={{ padding: '8px 6px', color: 'var(--color-text-muted)' }}>ID</th>
              <th style={{ padding: '8px 6px', color: 'var(--color-text-muted)' }}>Title</th>
              <th style={{ padding: '8px 6px', color: 'var(--color-text-muted)' }}>Category</th>
              <th style={{ padding: '8px 6px', color: 'var(--color-text-muted)' }}>Confidence</th>
              <th style={{ padding: '8px 6px', color: 'var(--color-text-muted)' }}>Status</th>
              <th style={{ padding: '8px 6px', color: 'var(--color-text-muted)' }}>Duplicate</th>
              <th style={{ padding: '8px 6px', color: 'var(--color-text-muted)' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {(items ?? []).map(item => (
              <>
                <tr
                  key={item.id}
                  style={{
                    borderBottom: '1px solid var(--color-border)',
                    cursor: 'pointer',
                    background: expandedId === item.id ? 'var(--color-surface-2)' : undefined,
                  }}
                  onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}
                >
                  <td style={{ padding: '8px 6px' }}>{item.id}</td>
                  <td style={{ padding: '8px 6px', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.title}
                  </td>
                  <td style={{ padding: '8px 6px' }}>
                    {item.auto_category && (
                      <Badge label={item.auto_category} color={CATEGORY_COLORS[item.auto_category]} />
                    )}
                  </td>
                  <td style={{ padding: '8px 6px' }}>
                    {item.triage_confidence != null
                      ? `${(item.triage_confidence * 100).toFixed(0)}%`
                      : '--'}
                  </td>
                  <td style={{ padding: '8px 6px' }}>
                    <Badge
                      label={item.status}
                      color={item.status === 'duplicate' ? '#ef4444' : item.status === 'triaged' ? '#22c55e' : '#6b7280'}
                    />
                  </td>
                  <td style={{ padding: '8px 6px' }}>
                    {item.is_duplicate ? `#${item.duplicate_of_id}` : '--'}
                  </td>
                  <td style={{ padding: '8px 6px' }}>
                    {item.status === 'pending' && (
                      <button
                        onClick={e => { e.stopPropagation(); triageMut.mutate(item.id) }}
                        style={{
                          padding: '3px 8px', borderRadius: 4, fontSize: '11px',
                          border: '1px solid var(--color-accent)', background: 'transparent',
                          color: 'var(--color-accent)', cursor: 'pointer',
                        }}
                      >
                        Triage
                      </button>
                    )}
                  </td>
                </tr>
                {expandedId === item.id && (
                  <tr key={`${item.id}-detail`}>
                    <td colSpan={7} style={{ padding: '12px 20px', background: 'var(--color-surface-2)', fontSize: '11.5px' }}>
                      <div style={{ marginBottom: 6 }}><strong>Body:</strong> {item.body_text}</div>
                      <div style={{ marginBottom: 6 }}><strong>Type:</strong> {item.feedback_type} | <strong>Urgency:</strong> {item.urgency}</div>
                      {item.triage_result_json && (
                        <div style={{ marginBottom: 6 }}>
                          <strong>Triage Result:</strong>{' '}
                          <code style={{ fontSize: '10.5px' }}>{JSON.stringify(item.triage_result_json)}</code>
                        </div>
                      )}
                      {item.triaged_at && (
                        <div><strong>Triaged at:</strong> {new Date(item.triaged_at).toLocaleString()}</div>
                      )}
                    </td>
                  </tr>
                )}
              </>
            ))}
          </tbody>
        </table>
      )}

      {/* KB Suggestions */}
      <h2 style={{ fontSize: '15px', fontWeight: 700, marginBottom: 12, color: 'var(--color-text-primary)' }}>
        KB Article Suggestions
      </h2>

      {(suggestions ?? []).length === 0 ? (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '12px' }}>
          No KB suggestions yet. The KB curator agent creates suggestions when 3+ similar feedback items are found.
        </div>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--color-border)', textAlign: 'left' }}>
              <th style={{ padding: '8px 6px', color: 'var(--color-text-muted)' }}>ID</th>
              <th style={{ padding: '8px 6px', color: 'var(--color-text-muted)' }}>Title</th>
              <th style={{ padding: '8px 6px', color: 'var(--color-text-muted)' }}>Category</th>
              <th style={{ padding: '8px 6px', color: 'var(--color-text-muted)' }}>Sources</th>
              <th style={{ padding: '8px 6px', color: 'var(--color-text-muted)' }}>Status</th>
              <th style={{ padding: '8px 6px', color: 'var(--color-text-muted)' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {(suggestions ?? []).map(s => (
              <tr key={s.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                <td style={{ padding: '8px 6px' }}>{s.id}</td>
                <td style={{ padding: '8px 6px' }}>{s.title}</td>
                <td style={{ padding: '8px 6px' }}>
                  {s.category && <Badge label={s.category} color={CATEGORY_COLORS[s.category]} />}
                </td>
                <td style={{ padding: '8px 6px' }}>{s.source_feedback_ids.length}</td>
                <td style={{ padding: '8px 6px' }}>
                  <Badge
                    label={s.status}
                    color={s.status === 'approved' ? '#22c55e' : s.status === 'rejected' ? '#ef4444' : '#f59e0b'}
                  />
                </td>
                <td style={{ padding: '8px 6px' }}>
                  {s.status === 'suggested' && (
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        onClick={() => kbMut.mutate({ id: s.id, status: 'approved' })}
                        style={{
                          padding: '3px 8px', borderRadius: 4, fontSize: '11px',
                          border: '1px solid #22c55e', background: 'transparent',
                          color: '#22c55e', cursor: 'pointer',
                        }}
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => kbMut.mutate({ id: s.id, status: 'rejected' })}
                        style={{
                          padding: '3px 8px', borderRadius: 4, fontSize: '11px',
                          border: '1px solid #ef4444', background: 'transparent',
                          color: '#ef4444', cursor: 'pointer',
                        }}
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
