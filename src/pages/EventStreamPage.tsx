/**
 * Admin Control Panel: Event Stream
 *
 * Read-only view of the transactional outbox for platform administrators.
 * Shows recent domain events with filtering by event_type.
 */
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { request } from '../api'

interface OutboxEvent {
  id: string
  occurred_at: string
  event_type: string
  schema_version: number
  org_id: number | null
  actor_type: string
  actor_id: string
  correlation_id: string
  causation_id: string | null
  idempotency_key: string
  payload_json: Record<string, unknown>
  published_at: string | null
  publish_attempts: number
}

function statusBadge(event: OutboxEvent) {
  const published = !!event.published_at
  const failed = !published && event.publish_attempts >= 5
  const color = published
    ? 'var(--color-success)'
    : failed
      ? '#ef4444'
      : 'var(--color-text-muted)'
  const label = published ? 'Published' : failed ? 'Failed' : 'Pending'

  return (
    <span style={{
      display: 'inline-block',
      padding: '1px 7px', borderRadius: 4,
      fontSize: 10, fontWeight: 700,
      textTransform: 'uppercase', letterSpacing: '0.04em',
      background: 'var(--color-surface-2)',
      color,
      border: `1px solid ${color}33`,
    }}>
      {label}
    </span>
  )
}

function EventRow({ event }: { event: OutboxEvent }) {
  const [open, setOpen] = useState(false)
  const ts = new Date(event.occurred_at)

  return (
    <>
      <tr
        onClick={() => setOpen(!open)}
        style={{ cursor: 'pointer', borderBottom: '1px solid var(--color-border)' }}
      >
        <td style={{ padding: '8px 10px', fontSize: 12, fontFamily: 'monospace' }}>
          {event.event_type}
        </td>
        <td style={{ padding: '8px 10px', fontSize: 11, color: 'var(--color-text-muted)' }}>
          {ts.toLocaleDateString()} {ts.toLocaleTimeString()}
        </td>
        <td style={{ padding: '8px 10px', fontSize: 11 }}>
          {event.actor_type}/{event.actor_id}
        </td>
        <td style={{ padding: '8px 10px', fontSize: 11, color: 'var(--color-text-muted)' }}>
          {event.org_id ?? 'platform'}
        </td>
        <td style={{ padding: '8px 10px' }}>
          {statusBadge(event)}
        </td>
      </tr>
      {open && (
        <tr style={{ background: 'var(--color-surface-2)' }}>
          <td colSpan={5} style={{ padding: '10px 14px' }}>
            <div style={{ fontSize: 11, marginBottom: 6 }}>
              <strong>ID:</strong> {event.id}
              {' | '}
              <strong>Correlation:</strong> {event.correlation_id}
              {event.causation_id && (
                <>{' | '}<strong>Causation:</strong> {event.causation_id}</>
              )}
            </div>
            <pre style={{
              fontSize: 11, padding: 10, borderRadius: 6,
              background: 'var(--color-bg)',
              border: '1px solid var(--color-border)',
              overflow: 'auto', maxHeight: 200,
              margin: 0,
            }}>
              {JSON.stringify(event.payload_json, null, 2)}
            </pre>
          </td>
        </tr>
      )}
    </>
  )
}

export default function EventStreamPage() {
  const [typeFilter, setTypeFilter] = useState('')

  const params = new URLSearchParams()
  if (typeFilter) params.set('event_type', typeFilter)
  params.set('limit', '100')
  const qs = params.toString()

  const { data: events, isLoading, error } = useQuery<OutboxEvent[]>({
    queryKey: ['admin-events', typeFilter],
    queryFn: () => request<OutboxEvent[]>(`/admin/events${qs ? `?${qs}` : ''}`),
    refetchInterval: 10_000,
  })

  return (
    <div style={{ padding: '28px 32px', maxWidth: 1100 }}>
      <h2 style={{
        fontSize: 16, fontWeight: 700, letterSpacing: '0.02em',
        color: 'var(--color-text-primary)', marginBottom: 4,
      }}>
        Event Stream
      </h2>
      <p style={{ fontSize: 12, color: 'var(--color-text-muted)', marginBottom: 20 }}>
        Transactional outbox — domain events emitted by the platform.
      </p>

      {/* Filter */}
      <div style={{ marginBottom: 16, display: 'flex', gap: 10, alignItems: 'center' }}>
        <label style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>
          Event type:
        </label>
        <input
          value={typeFilter}
          onChange={e => setTypeFilter(e.target.value)}
          placeholder="e.g. project.created"
          style={{
            padding: '5px 10px', borderRadius: 6, fontSize: 12,
            border: '1px solid var(--color-border)',
            background: 'var(--color-surface)',
            color: 'var(--color-text-primary)',
            width: 240,
          }}
        />
        {typeFilter && (
          <button
            onClick={() => setTypeFilter('')}
            style={{
              padding: '4px 10px', borderRadius: 6, fontSize: 11,
              border: '1px solid var(--color-border)',
              background: 'var(--color-surface-2)',
              color: 'var(--color-text-muted)',
              cursor: 'pointer',
            }}
          >
            Clear
          </button>
        )}
      </div>

      {isLoading && (
        <div style={{ fontSize: 12, color: 'var(--color-text-muted)', padding: 20 }}>
          Loading events...
        </div>
      )}

      {error && (
        <div style={{ fontSize: 12, color: '#ef4444', padding: 20 }}>
          Failed to load events: {String(error)}
        </div>
      )}

      {events && events.length === 0 && (
        <div style={{
          padding: '40px 20px', textAlign: 'center',
          color: 'var(--color-text-muted)', fontSize: 13,
          border: '1px solid var(--color-border)', borderRadius: 8,
          background: 'var(--color-surface)',
        }}>
          No events found.
          {typeFilter && ' Try clearing the filter.'}
        </div>
      )}

      {events && events.length > 0 && (
        <div style={{
          border: '1px solid var(--color-border)', borderRadius: 8,
          overflow: 'hidden',
        }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{
                background: 'var(--color-surface)',
                borderBottom: '1px solid var(--color-border)',
              }}>
                <th style={thStyle}>Event Type</th>
                <th style={thStyle}>Timestamp</th>
                <th style={thStyle}>Actor</th>
                <th style={thStyle}>Org</th>
                <th style={thStyle}>Status</th>
              </tr>
            </thead>
            <tbody>
              {events.map(ev => <EventRow key={ev.id} event={ev} />)}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

const thStyle: React.CSSProperties = {
  padding: '8px 10px',
  fontSize: 10,
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  color: 'var(--color-text-muted)',
  textAlign: 'left',
}
