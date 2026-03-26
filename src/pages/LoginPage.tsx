import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { adminLogin } from '../api'

export default function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await adminLogin(username, password)
      void navigate('/command-center', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--color-bg)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem',
        fontFamily: 'var(--font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif)',
      }}
    >
      {/* Logo mark + wordmark */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '3rem' }}>
        <svg width="20" height="34" viewBox="0 0 16 28" fill="none" aria-hidden="true">
          <polygon points="8,3 0,11 8,13" fill="#1e3054" />
          <polygon points="8,3 16,11 8,13" fill="#0f1828" />
          <polygon points="8,25 0,11 8,13" fill="#090c18" />
          <polygon points="8,25 16,11 8,13" fill="#060810" />
          <polygon points="8,3 16,11 8,25 0,11" fill="none" stroke="#3a6cf2" strokeWidth="0.55" strokeLinejoin="round" />
          <line x1="8" y1="3" x2="8" y2="25" stroke="#1a2e58" strokeWidth="0.5" strokeLinecap="round" />
          <line x1="0" y1="11" x2="8" y2="13" stroke="#12204a" strokeWidth="0.4" />
          <line x1="16" y1="11" x2="8" y2="13" stroke="#12204a" strokeWidth="0.4" />
        </svg>
        <span style={{ fontWeight: 700, fontSize: '1.25rem', letterSpacing: '0.01em', color: 'var(--color-text-primary)' }}>
          Admin
        </span>
      </div>

      {/* Login card */}
      <div
        style={{
          background: 'var(--color-bg-surface, var(--color-surface))',
          border: '1px solid var(--color-border)',
          borderRadius: '12px',
          padding: '2.5rem 3rem',
          maxWidth: 400,
          width: '100%',
        }}
      >
        <h1 style={{ fontWeight: 700, fontSize: '1.25rem', color: 'var(--color-text-primary)', margin: '0 0 0.5rem', letterSpacing: '-0.01em', textAlign: 'center' }}>
          Admin Console
        </h1>
        <p style={{ fontSize: '0.875rem', lineHeight: 1.6, color: 'var(--color-text-secondary, var(--color-text-muted))', margin: '0 0 1.75rem', textAlign: 'center' }}>
          Platform administration and operations control.
        </p>

        <form onSubmit={(e) => { void handleSubmit(e) }}>
          <label htmlFor="admin-user" style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-secondary, var(--color-text-muted))', marginBottom: '0.375rem', letterSpacing: '0.03em', textTransform: 'uppercase' }}>
            Username
          </label>
          <input
            id="admin-user"
            type="text"
            value={username}
            onChange={e => { setUsername(e.target.value); setError(null) }}
            autoFocus
            autoComplete="username"
            required
            placeholder="admin@example.com"
            style={{
              width: '100%', padding: '0.625rem 0.75rem', fontSize: '0.9375rem',
              background: 'var(--color-bg)', color: 'var(--color-text-primary)',
              border: `1px solid ${error ? 'var(--color-danger, #e53e3e)' : 'var(--color-border)'}`,
              borderRadius: '8px', outline: 'none', boxSizing: 'border-box', marginBottom: '1rem',
            }}
          />

          <label htmlFor="admin-pass" style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-secondary, var(--color-text-muted))', marginBottom: '0.375rem', letterSpacing: '0.03em', textTransform: 'uppercase' }}>
            Password
          </label>
          <input
            id="admin-pass"
            type="password"
            value={password}
            onChange={e => { setPassword(e.target.value); setError(null) }}
            autoComplete="current-password"
            required
            style={{
              width: '100%', padding: '0.625rem 0.75rem', fontSize: '0.9375rem',
              background: 'var(--color-bg)', color: 'var(--color-text-primary)',
              border: `1px solid ${error ? 'var(--color-danger, #e53e3e)' : 'var(--color-border)'}`,
              borderRadius: '8px', outline: 'none', boxSizing: 'border-box',
            }}
          />

          {error && (
            <p style={{ fontSize: '0.8125rem', color: 'var(--color-danger, #e53e3e)', margin: '0.5rem 0 0' }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !username || !password}
            style={{
              display: 'block', width: '100%', marginTop: '1.25rem', padding: '0.625rem 1.25rem',
              background: 'var(--color-accent)', color: '#fff', fontWeight: 600, fontSize: '0.9375rem',
              border: 'none', borderRadius: '8px',
              cursor: loading || !username || !password ? 'default' : 'pointer',
              opacity: loading || !username || !password ? 0.55 : 1,
              transition: 'opacity 0.15s', letterSpacing: '0.01em',
            }}
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </div>

      {/* Footer */}
      <p style={{ marginTop: '2.5rem', fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>
        admin.example.com
      </p>
    </div>
  )
}
