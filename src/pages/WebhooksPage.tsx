import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getWebhookConfig, upsertWebhookConfig, testWebhook } from '../api'
import type { WebhookProvider, WebhookConfigUpsert } from '../types'

export default function WebhooksPage() {
  const qc = useQueryClient()

  const [provider, setProvider] = useState<WebhookProvider>('generic')
  const [url, setUrl] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [headersRaw, setHeadersRaw] = useState('{}')
  const [template, setTemplate] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)

  const { data: cfg, isLoading } = useQuery({
    queryKey: ['webhook-config'],
    queryFn: getWebhookConfig,
    staleTime: 30_000,
    select: (data) => {
      if (data && !loaded) {
        setProvider(data.provider as WebhookProvider)
        setUrl(data.url)
        setIsActive(data.is_active)
        setHeadersRaw(JSON.stringify(data.auth_headers, null, 2))
        setTemplate(data.payload_template ?? '')
        setLoaded(true)
      }
      return data
    },
  })

  const saveMut = useMutation({
    mutationFn: () => {
      let parsedHeaders: Record<string, string> = {}
      try { parsedHeaders = JSON.parse(headersRaw || '{}') as Record<string, string> } catch { /* ignore */ }
      const body: WebhookConfigUpsert = {
        provider, url, auth_headers: parsedHeaders,
        payload_template: template || null, is_active: isActive,
      }
      return upsertWebhookConfig(body)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['webhook-config'] }),
  })

  const testMut = useMutation({
    mutationFn: () => testWebhook(null),
    onSuccess: (res) => {
      setTestResult({
        success: res.success,
        message: res.success
          ? `✓ Delivered — HTTP ${res.status_code}`
          : `✗ Failed — ${res.error ?? `HTTP ${res.status_code}`}`,
      })
    },
    onError: (e: Error) => setTestResult({ success: false, message: e.message }),
  })

  const inp: React.CSSProperties = {
    width: '100%', padding: '7px 10px', borderRadius: 6,
    border: '1px solid var(--color-border)',
    background: 'var(--color-bg)', color: 'var(--color-text-primary)',
    fontSize: '12.5px',
  }

  return (
    <div style={{ padding: '2rem', maxWidth: 680 }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '18px', fontWeight: 700, marginBottom: 4, color: 'var(--color-text-primary)' }}>
          Webhook Configuration
        </h1>
        <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
          Route new feedback to Jira, Linear, GitHub, or a custom endpoint.
        </p>
      </div>

      <div style={{
        background: 'var(--color-surface)', border: '1px solid var(--color-border)',
        borderRadius: 10, padding: '1.5rem',
      }}>
        {isLoading ? (
          <div style={{ color: 'var(--color-text-muted)', fontSize: '13px' }}>Loading…</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Status badge */}
            {cfg && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span style={{
                  padding: '2px 10px', borderRadius: 4, fontSize: '11px', fontWeight: 600,
                  background: cfg.is_active ? 'var(--color-success-dim)' : 'var(--color-surface-2)',
                  color: cfg.is_active ? 'var(--color-success)' : 'var(--color-text-muted)',
                  border: `1px solid ${cfg.is_active ? 'var(--color-success)' : 'var(--color-border)'}`,
                }}>
                  {cfg.is_active ? 'Active' : 'Inactive'}
                </span>
                <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                  Provider: <span style={{ fontWeight: 500, textTransform: 'capitalize' }}>{cfg.provider}</span>
                </span>
              </div>
            )}

            <form
              onSubmit={(e) => { e.preventDefault(); saveMut.mutate() }}
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-text-muted)', marginBottom: 5 }}>Provider</label>
                  <select style={inp} value={provider} onChange={e => setProvider(e.target.value as WebhookProvider)}>
                    {(['jira', 'linear', 'github', 'generic'] as WebhookProvider[]).map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-text-muted)', marginBottom: 5 }}>Active</label>
                  <div style={{ display: 'flex', alignItems: 'center', height: 34, gap: 8 }}>
                    <input
                      type="checkbox" checked={isActive} onChange={e => setIsActive(e.target.checked)}
                      style={{ accentColor: 'var(--color-accent)', width: 14, height: 14 }}
                    />
                    <span style={{ fontSize: '12.5px', color: 'var(--color-text-primary)' }}>
                      {isActive ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-text-muted)', marginBottom: 5 }}>
                  Endpoint URL
                </label>
                <input required style={inp} value={url} onChange={e => setUrl(e.target.value)}
                  placeholder="https://your-service.example.com/webhooks/admin" />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-text-muted)', marginBottom: 5 }}>
                  Auth headers (JSON)
                </label>
                <textarea
                  style={{ ...inp, fontFamily: 'monospace', resize: 'vertical', minHeight: 70 }}
                  value={headersRaw} onChange={e => setHeadersRaw(e.target.value)} rows={3}
                  placeholder='{"Authorization": "Bearer <token>"}'
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-text-muted)', marginBottom: 5 }}>
                  Payload template (optional)
                </label>
                <textarea
                  style={{ ...inp, fontFamily: 'monospace', resize: 'vertical', minHeight: 90 }}
                  value={template} onChange={e => setTemplate(e.target.value)} rows={4}
                  placeholder={`{"title": "{title}", "body": "{body_text}", "category": "{auto_category}"}`}
                />
                <div style={{ fontSize: '10.5px', color: 'var(--color-text-muted)', marginTop: 4 }}>
                  Placeholders: {'{title}'}, {'{body_text}'}, {'{auto_category}'}, {'{urgency}'}, {'{feedback_type}'}, {'{page_url}'}, {'{status}'}, {'{id}'}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12, paddingTop: 4 }}>
                <button
                  type="submit"
                  disabled={saveMut.isPending || !url.trim()}
                  style={{
                    padding: '7px 18px', borderRadius: 6, border: 'none',
                    background: 'var(--color-accent)', color: '#fff',
                    fontSize: '12.5px', fontWeight: 600, cursor: 'pointer',
                    opacity: saveMut.isPending || !url.trim() ? 0.6 : 1,
                  }}
                >
                  {saveMut.isPending ? 'Saving…' : 'Save webhook'}
                </button>
                <button
                  type="button"
                  onClick={() => { setTestResult(null); testMut.mutate() }}
                  disabled={testMut.isPending || !cfg}
                  style={{
                    padding: '7px 18px', borderRadius: 6,
                    border: '1px solid var(--color-border)',
                    background: 'var(--color-surface-2)', color: 'var(--color-text-secondary)',
                    fontSize: '12.5px', fontWeight: 500, cursor: 'pointer',
                    opacity: testMut.isPending || !cfg ? 0.5 : 1,
                  }}
                >
                  {testMut.isPending ? 'Testing…' : 'Send test'}
                </button>
                {testResult && (
                  <span style={{
                    fontSize: '11.5px', fontWeight: 500,
                    color: testResult.success ? 'var(--color-success)' : 'var(--color-danger)',
                  }}>
                    {testResult.message}
                  </span>
                )}
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}
