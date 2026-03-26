/**
 * Admin Audit Log
 *
 * Audit log viewer.
 * Compliance view of all platform mutations: who changed what and when.
 */
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getAuditLog, getAuditLogStats } from '../api'
import type { AuditLogFilters } from '../api'
import type { AuditLogEntry } from '../types'

const ORG_ID = 1
const PAGE_SIZE = 25

const ENTITY_TYPES = [
  'project', 'scenario', 'model_version', 'assumptions', 'risk',
  'action', 'memo', 'run', 'rule', 'meeting',
  'document', 'org', 'user',
]

function actionColor(action: string): string {
  if (action === 'create') return 'var(--color-success)'
  if (action === 'delete') return '#ef4444'
  if (action === 'lock') return '#f59e0b'
  if (action === 'update' || action === 'patch') return 'var(--color-accent)'
  return 'var(--color-text-secondary)'
}

function actionBadge(action: string) {
  return (
    <span style={{
      display: 'inline-block',
      padding: '1px 7px', borderRadius: 4,
      fontSize: 10, fontWeight: 700,
      textTransform: 'uppercase', letterSpacing: '0.04em',
      background: 'var(--color-surface-2)',
      color: actionColor(action),
      border: `1px solid ${actionColor(action)}33`,
    }}>
      {action}
    </span>
  )
}

function EntryRow({ entry }: { entry: AuditLogEntry }) {
  const [open, setOpen] = useState(false)
  const hasDetails = Object.keys(entry.details || {}).length > 0

  const ts = new Date(entry.created_at)
  const dateStr = ts.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
  const timeStr = ts.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })

  return (
    <div style={{ borderBottom: '1px solid var(--color-border)', padding: '10px 14px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 11, color: 'var(--color-text-muted)', fontFamily: 'monospace', minWidth: 160 }}>
          {dateStr} {timeStr}
        </span>
        <span style={{
          fontSize: 11, color: 'var(--color-text-secondary)',
          background: 'var(--color-surface-2)', padding: '2px 7px', borderRadius: 4,
        }}>
          User #{entry.actor_user_id ?? '—'}
        </span>
        {actionBadge(entry.action)}
        <span style={{ fontSize: 12, color: 'var(--color-text-primary)', fontWeight: 500 }}>
          <span style={{ color: 'var(--color-text-secondary)' }}>{entry.entity_type}</span>
          {entry.entity_id !== null && (
            <span style={{ color: 'var(--color-text-muted)' }}> #{entry.entity_id}</span>
          )}
        </span>
        {hasDetails && (
          <button
            onClick={() => setOpen(v => !v)}
            style={{
              marginLeft: 'auto', background: 'none', border: 'none',
              cursor: 'pointer', fontSize: 10, color: 'var(--color-accent)', padding: 0,
            }}
          >
            {open ? '▲ hide details' : '▼ details'}
          </button>
        )}
      </div>
      {open && hasDetails && (
        <pre style={{
          marginTop: 8, padding: '8px 10px', borderRadius: 6,
          background: 'var(--color-surface-2)', border: '1px solid var(--color-border)',
          fontSize: 10.5, color: 'var(--color-text-secondary)',
          overflowX: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-all',
        }}>
          {JSON.stringify(entry.details, null, 2)}
        </pre>
      )}
    </div>
  )
}

export default function AuditLogPage() {
  const [page, setPage] = useState(0)
  const [entityTypeFilter, setEntityTypeFilter] = useState('')
  const [actorFilter, setActorFilter] = useState('')

  const filters: AuditLogFilters = {
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
    ...(entityTypeFilter ? { entity_type: entityTypeFilter } : {}),
    ...(actorFilter && /^\d+$/.test(actorFilter) ? { actor_user_id: Number(actorFilter) } : {}),
  }

  const { data: logPage, isLoading, isFetching } = useQuery({
    queryKey: ['audit-log', filters],
    queryFn: () => getAuditLog(ORG_ID, filters),
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  })

  const { data: stats } = useQuery({
    queryKey: ['audit-log-stats'],
    queryFn: () => getAuditLogStats(ORG_ID),
    staleTime: 60_000,
  })

  const totalPages = logPage ? Math.ceil(logPage.total / PAGE_SIZE) : 0

  return (
    <div style={{ padding: '24px 28px', maxWidth: 900, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ margin: '0 0 4px', fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--color-text-primary)' }}>
          Audit Trail
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: 'var(--color-text-muted)' }}>
          Immutable record of all platform mutations for compliance and operational review.
        </p>
      </div>

      {/* Stats bar */}
      {stats && (
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
          <div style={{
            background: 'var(--color-surface)', border: '1px solid var(--color-border)',
            borderRadius: 8, padding: '10px 16px', minWidth: 120,
          }}>
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-text-muted)', marginBottom: 2 }}>
              Total Events
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--color-text-primary)' }}>
              {stats.total_events.toLocaleString()}
            </div>
          </div>
          {stats.breakdown.slice(0, 4).map(b => (
            <div key={`${b.entity_type}-${b.action}`} style={{
              background: 'var(--color-surface)', border: '1px solid var(--color-border)',
              borderRadius: 8, padding: '10px 16px',
            }}>
              <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-text-muted)', marginBottom: 2 }}>
                {b.entity_type} {b.action}
              </div>
              <div style={{ fontSize: 18, fontWeight: 700, color: actionColor(b.action) }}>
                {b.count}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div style={{
        background: 'var(--color-surface)', border: '1px solid var(--color-border)',
        borderRadius: 10, padding: '12px 14px', marginBottom: 14,
        display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end',
      }}>
        <div>
          <label style={{ display: 'block', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-text-muted)', marginBottom: 4 }}>
            Entity Type
          </label>
          <select
            value={entityTypeFilter}
            onChange={e => { setEntityTypeFilter(e.target.value); setPage(0) }}
            style={{
              padding: '5px 8px', borderRadius: 6, border: '1px solid var(--color-border)',
              background: 'var(--color-surface-2)', color: 'var(--color-text-primary)', fontSize: 12,
            }}
          >
            <option value="">All types</option>
            {ENTITY_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-text-muted)', marginBottom: 4 }}>
            Actor User ID
          </label>
          <input
            type="text"
            placeholder="e.g. 42"
            value={actorFilter}
            onChange={e => { setActorFilter(e.target.value); setPage(0) }}
            style={{
              padding: '5px 8px', borderRadius: 6, border: '1px solid var(--color-border)',
              background: 'var(--color-surface-2)', color: 'var(--color-text-primary)', fontSize: 12,
              width: 100,
            }}
          />
        </div>

        {(entityTypeFilter || actorFilter) && (
          <button
            onClick={() => { setEntityTypeFilter(''); setActorFilter(''); setPage(0) }}
            style={{
              padding: '5px 12px', borderRadius: 6, border: '1px solid var(--color-border)',
              background: 'none', color: 'var(--color-text-muted)', fontSize: 11, cursor: 'pointer',
            }}
          >
            Clear filters
          </button>
        )}

        {logPage && (
          <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--color-text-muted)', alignSelf: 'center' }}>
            {logPage.total.toLocaleString()} matching event{logPage.total !== 1 ? 's' : ''}
            {isFetching && ' …'}
          </span>
        )}
      </div>

      {/* Log entries */}
      <div style={{
        background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 10,
        overflow: 'hidden', marginBottom: 14,
      }}>
        {isLoading ? (
          <div style={{ padding: 24, textAlign: 'center', color: 'var(--color-text-muted)', fontSize: 13 }}>
            Loading audit trail…
          </div>
        ) : !logPage || logPage.entries.length === 0 ? (
          <div style={{ padding: 24, textAlign: 'center', color: 'var(--color-text-muted)', fontSize: 13 }}>
            No audit events found.
          </div>
        ) : (
          logPage.entries.map(entry => (
            <EntryRow key={entry.id} entry={entry} />
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <button
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={page === 0}
            style={{
              padding: '5px 12px', borderRadius: 6, border: '1px solid var(--color-border)',
              background: 'var(--color-surface)', color: 'var(--color-text-primary)',
              cursor: page === 0 ? 'not-allowed' : 'pointer',
              opacity: page === 0 ? 0.4 : 1, fontSize: 12,
            }}
          >
            ← Previous
          </button>
          <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
            Page {page + 1} of {totalPages}
          </span>
          <button
            onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
            style={{
              padding: '5px 12px', borderRadius: 6, border: '1px solid var(--color-border)',
              background: 'var(--color-surface)', color: 'var(--color-text-primary)',
              cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer',
              opacity: page >= totalPages - 1 ? 0.4 : 1, fontSize: 12,
            }}
          >
            Next →
          </button>
        </div>
      )}

      {/* Compliance callout */}
      <div style={{
        marginTop: 16, padding: '10px 14px', borderRadius: 8,
        background: 'var(--color-accent-dim)', border: '1px solid var(--color-border)',
      }}>
        <p style={{ margin: 0, fontSize: 11, color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
          <strong style={{ color: 'var(--color-accent)' }}>Immutable.</strong>{' '}
          Audit events are written at the time of each mutation and cannot be modified or deleted.
          All timestamps are UTC. This log is generated from the platform database and reflects
          all API-level state changes.
        </p>
      </div>
    </div>
  )
}
