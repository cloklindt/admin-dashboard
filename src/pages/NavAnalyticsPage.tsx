import { useQuery } from '@tanstack/react-query'
import { getNavAnalytics } from '../api'

const ORG_ID = 1

export default function NavAnalyticsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['nav-analytics', ORG_ID],
    queryFn: () => getNavAnalytics(ORG_ID),
    staleTime: 60_000,
  })

  return (
    <div style={{ padding: '2rem', maxWidth: 680 }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '18px', fontWeight: 700, marginBottom: 4, color: 'var(--color-text-primary)' }}>
          Navigation Analytics
        </h1>
        <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
          Most visited pages for this organisation.
        </p>
      </div>

      <div style={{
        background: 'var(--color-surface)', border: '1px solid var(--color-border)',
        borderRadius: 10, padding: '1.25rem',
      }}>
        {isLoading && (
          <div style={{ color: 'var(--color-text-muted)', fontSize: '13px', padding: '1rem 0' }}>Loading…</div>
        )}

        {data && data.top_pages.length > 0 && (
          <>
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              marginBottom: 10, padding: '0 2px',
            }}>
              <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Page
              </span>
              <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Views
              </span>
            </div>
            {data.top_pages.slice(0, 10).map((page, i) => {
              const maxCount = data.top_pages[0]?.count ?? 1
              const pct = Math.round((page.count / maxCount) * 100)
              return (
                <div
                  key={page.path}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '8px 2px',
                    borderBottom: i < 9 ? '1px solid var(--color-border)' : 'none',
                  }}
                >
                  <span style={{ fontSize: '11px', color: 'var(--color-text-muted)', width: 18, textAlign: 'right', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
                    {i + 1}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '12.5px', color: 'var(--color-text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {page.title || page.path}
                    </div>
                    <div style={{ fontSize: '10.5px', color: 'var(--color-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {page.path}
                    </div>
                    <div style={{ marginTop: 4, height: 3, borderRadius: 2, background: 'var(--color-border)', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: 'var(--color-accent)', borderRadius: 2, transition: 'width 0.3s' }} />
                    </div>
                  </div>
                  <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-primary)', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
                    {page.count}
                  </span>
                </div>
              )
            })}
          </>
        )}

        {!isLoading && (!data || data.top_pages.length === 0) && (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)', fontSize: '13px' }}>
            No navigation data yet.
          </div>
        )}
      </div>
    </div>
  )
}
