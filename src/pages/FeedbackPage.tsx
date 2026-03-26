import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid,
} from 'recharts'
import { getFeedbackAnalytics } from '../api'

function KpiCard({ label, value }: { label: string; value: string }) {
  return (
    <div style={{
      flex: 1, minWidth: 140, padding: '14px 16px',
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

export default function FeedbackPage() {
  const [npsWindow, setNpsWindow] = useState<'30d' | '90d'>('30d')

  const { data, isLoading } = useQuery({
    queryKey: ['feedback-analytics'],
    queryFn: getFeedbackAnalytics,
    staleTime: 30_000,
  })

  return (
    <div style={{ padding: '2rem', maxWidth: 780 }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '18px', fontWeight: 700, marginBottom: 4, color: 'var(--color-text-primary)' }}>
          Feedback Analytics
        </h1>
        <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
          Aggregate metrics across all submitted user feedback.
        </p>
      </div>

      {isLoading && (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '13px' }}>Loading…</div>
      )}

      {data && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* KPI row */}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <KpiCard label="Total submissions" value={String(data.total_count)} />
            <KpiCard label="Unresolved" value={String(data.unresolved_count)} />
            <KpiCard
              label="Avg NPS score"
              value={data.avg_nps_score != null ? data.avg_nps_score.toFixed(1) : '—'}
            />
          </div>

          {/* Volume by type */}
          <div style={{
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)', borderRadius: 10, padding: '1.25rem',
          }}>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: 12 }}>
              Volume by type
            </div>
            <ResponsiveContainer width="100%" height={100}>
              <BarChart
                data={Object.entries(data.volume_by_type).map(([name, count]) => ({ name, count }))}
                margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
              >
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis hide />
                <Tooltip
                  contentStyle={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 6, fontSize: 12 }}
                  labelStyle={{ color: 'var(--color-text-primary)' }}
                  itemStyle={{ color: 'var(--color-accent)' }}
                />
                <Bar dataKey="count" fill="var(--color-accent)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Volume by urgency */}
          <div style={{
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)', borderRadius: 10, padding: '1.25rem',
          }}>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: 12 }}>
              Volume by urgency
            </div>
            <ResponsiveContainer width="100%" height={100}>
              <BarChart
                data={Object.entries(data.volume_by_urgency).map(([name, count]) => ({ name, count }))}
                margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
              >
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis hide />
                <Tooltip
                  contentStyle={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 6, fontSize: 12 }}
                  labelStyle={{ color: 'var(--color-text-primary)' }}
                  itemStyle={{ color: '#f59e0b' }}
                />
                <Bar dataKey="count" fill="#f59e0b" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* NPS Trend */}
          {(data.nps_trend_30d.length > 0 || data.nps_trend_90d.length > 0) && (
            <div style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)', borderRadius: 10, padding: '1.25rem',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>
                  NPS trend
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  {(['30d', '90d'] as const).map(w => (
                    <button
                      key={w}
                      onClick={() => setNpsWindow(w)}
                      style={{
                        padding: '3px 10px', borderRadius: 4, fontSize: '11px', fontWeight: 500, cursor: 'pointer',
                        background: npsWindow === w ? 'var(--color-accent)' : 'var(--color-surface-2)',
                        color: npsWindow === w ? '#fff' : 'var(--color-text-muted)',
                        border: npsWindow === w ? 'none' : '1px solid var(--color-border)',
                      }}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
              <ResponsiveContainer width="100%" height={140}>
                <LineChart
                  data={npsWindow === '30d' ? data.nps_trend_30d : data.nps_trend_90d}
                  margin={{ top: 4, right: 4, bottom: 0, left: 0 }}
                >
                  <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--color-text-muted)' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 10]} tick={{ fontSize: 10, fill: 'var(--color-text-muted)' }} axisLine={false} tickLine={false} width={24} />
                  <Tooltip
                    contentStyle={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 6, fontSize: 12 }}
                    labelStyle={{ color: 'var(--color-text-primary)' }}
                    itemStyle={{ color: 'var(--color-accent)' }}
                  />
                  <Line type="monotone" dataKey="avg_score" stroke="var(--color-accent)" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {!isLoading && !data && (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '13px', textAlign: 'center', padding: '3rem' }}>
          No feedback data yet.
        </div>
      )}
    </div>
  )
}
