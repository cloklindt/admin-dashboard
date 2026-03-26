import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { generateTesterLink } from '../api'

export default function TesterLinksPage() {
  const [result, setResult] = useState<{ link: string; expires_at: string } | null>(null)
  const [copied, setCopied] = useState(false)

  const mut = useMutation({
    mutationFn: () => generateTesterLink(),
    onSuccess: (res) => {
      setResult({ link: res.link, expires_at: res.expires_at })
      setCopied(false)
    },
  })

  function handleCopy() {
    if (!result) return
    void navigator.clipboard.writeText(result.link)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div style={{ padding: '2rem', maxWidth: 680 }}>
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '18px', fontWeight: 700, marginBottom: 4, color: 'var(--color-text-primary)' }}>
          Tester Links
        </h1>
        <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
          Generate a 48-hour direct access link for an early tester — no access request required.
        </p>
      </div>

      <div style={{
        background: 'var(--color-surface)', border: '1px solid var(--color-border)',
        borderRadius: 10, padding: '1.5rem',
      }}>
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 6 }}>
            Generate Link
          </div>
          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: 14 }}>
            Creates a stub user with a 48-hour DemoSession. The recipient can click the link to
            access the app without a full account.
          </div>

          <button
            onClick={() => mut.mutate()}
            disabled={mut.isPending}
            style={{
              padding: '8px 16px', borderRadius: 6, border: 'none',
              background: 'var(--color-accent)', color: '#fff',
              fontSize: '12.5px', fontWeight: 600, cursor: 'pointer',
              opacity: mut.isPending ? 0.6 : 1,
            }}
          >
            {mut.isPending ? 'Generating…' : 'Generate 48-hour Tester Link'}
          </button>
        </div>

        {mut.isError && (
          <div style={{
            marginTop: 12, padding: '8px 12px', borderRadius: 6,
            background: 'var(--color-danger-dim)',
            border: '1px solid var(--color-danger)',
            color: 'var(--color-danger)', fontSize: '12px',
          }}>
            {mut.error instanceof Error ? mut.error.message : 'Failed to generate link'}
          </div>
        )}

        {result && (
          <div style={{
            marginTop: 16, padding: '1rem',
            background: 'var(--color-surface-2)',
            border: '1px solid var(--color-border)', borderRadius: 8,
          }}>
            <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: 8, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Generated link
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
              <input
                readOnly
                value={result.link}
                onFocus={e => e.currentTarget.select()}
                style={{
                  flex: 1, padding: '6px 10px', borderRadius: 6, fontFamily: 'monospace', fontSize: '11.5px',
                  background: 'var(--color-bg)', border: '1px solid var(--color-border)',
                  color: 'var(--color-text-secondary)',
                }}
              />
              <button
                onClick={handleCopy}
                style={{
                  padding: '6px 14px', borderRadius: 6,
                  border: '1px solid var(--color-border)',
                  background: copied ? 'var(--color-success-dim)' : 'var(--color-surface)',
                  color: copied ? 'var(--color-success)' : 'var(--color-text-secondary)',
                  fontSize: '12px', fontWeight: 500, cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {copied ? '✓ Copied' : 'Copy'}
              </button>
            </div>
            <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
              Expires: {new Date(result.expires_at).toLocaleString()} (48 hours)
            </div>
          </div>
        )}
      </div>

      {/* Info box */}
      <div style={{
        marginTop: '1.5rem', padding: '12px 14px', borderRadius: 8,
        background: 'var(--color-surface)', border: '1px solid var(--color-border)',
      }}>
        <p style={{ fontSize: '11.5px', color: 'var(--color-text-muted)', lineHeight: 1.6 }}>
          <strong style={{ color: 'var(--color-text-secondary)' }}>How it works:</strong>{' '}
          Each link creates an independent stub user. When the tester clicks the link, a DemoSession
          is issued. The session is single-use per link and auto-expires after 48 hours.
          Prior sessions for the same stub user are revoked on new login.
        </p>
      </div>
    </div>
  )
}
