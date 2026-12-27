import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { adminLogout } from '../api'

// Bipyramid SVG logo — two stacked pyramids sharing a base (Foundation/Asimov)
function BipyramidLogo() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Top pyramid */}
      <polygon
        points="13,2 23,11 13,13 3,11"
        fill="var(--color-accent)"
        opacity="0.95"
      />
      {/* Bottom pyramid */}
      <polygon
        points="13,13 23,15 13,24 3,15"
        fill="var(--color-accent)"
        opacity="0.55"
      />
      {/* Center equator line */}
      <line x1="3" y1="13" x2="23" y2="13" stroke="var(--color-bg)" strokeWidth="0.8" />
    </svg>
  )
}

interface NavGroup {
  label: string
  items: { path: string; label: string }[]
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Customers & Growth',
    items: [
      { path: '/company-crm',      label: 'Company CRM' },
      { path: '/tester-links',     label: 'Tester Links' },
      { path: '/feature-flags',    label: 'Feature Flags' },
      { path: '/experimentation',  label: 'Experimentation' },
    ],
  },
  {
    label: 'Product Intelligence',
    items: [
      { path: '/feedback',         label: 'Feedback' },
      { path: '/feedback-triage',  label: 'Feedback Triage' },
      { path: '/nav-analytics',    label: 'Nav Analytics' },
      { path: '/metric-snapshots', label: 'Metric Snapshots' },
    ],
  },
  {
    label: 'Security & Compliance',
    items: [
      { path: '/security',    label: 'Security & SOC2' },
      { path: '/audit-log',   label: 'Audit Log' },
      { path: '/risk-rating', label: 'Risk Framework' },
    ],
  },
  {
    label: 'AI & Automation',
    items: [
      { path: '/autonomy',    label: 'Autonomy Control' },
      { path: '/skill-graph', label: 'Skill Graph' },
    ],
  },
  {
    label: 'Infrastructure',
    items: [
      { path: '/event-stream', label: 'Event Stream' },
      { path: '/webhooks',     label: 'Webhooks' },
    ],
  },
]

export default function Layout() {
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  function handleLogout() {
    adminLogout()
    void navigate('/login')
  }

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="app-sidebar" data-menu-open={menuOpen} style={{
        background: 'var(--color-surface)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}>
        {/* Logo + wordmark */}
        <div className="app-sidebar-brand" style={{
          display: 'flex', alignItems: 'center', gap: 10,
          borderBottom: '1px solid var(--color-border)',
        }}>
          <BipyramidLogo />
          <div>
            <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-text-primary)', letterSpacing: '0.04em' }}>
              ADMIN
            </div>
            <div style={{ fontSize: '10px', color: 'var(--color-text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Admin
            </div>
          </div>
          <button className="app-menu-toggle" aria-expanded={menuOpen} aria-controls="app-nav" onClick={() => setMenuOpen(open => !open)}>
            {menuOpen ? 'Close menu' : 'Menu'}
          </button>
        </div>

        {/* Nav groups */}
        <nav id="app-nav" className="app-nav" onClick={e => { if ((e.target as Element).closest('a')) setMenuOpen(false) }} style={{ flex: 1, padding: '8px 8px', overflowY: 'auto' }}>
          {/* Command Center — always first, standalone */}
          <NavLink
            to="/command-center"
            style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 7,
              padding: '8px 10px',
              borderRadius: 6,
              fontSize: '12.5px',
              fontWeight: isActive ? 700 : 600,
              color: isActive ? 'var(--color-accent)' : 'var(--color-text-primary)',
              background: isActive ? 'var(--color-accent-dim)' : 'transparent',
              marginBottom: 4,
              textDecoration: 'none',
              transition: 'background 0.15s, color 0.15s',
            })}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ flexShrink: 0 }}>
              <rect x="1" y="1" width="5" height="5" rx="1" fill="currentColor" opacity="0.85"/>
              <rect x="8" y="1" width="5" height="5" rx="1" fill="currentColor" opacity="0.55"/>
              <rect x="1" y="8" width="5" height="5" rx="1" fill="currentColor" opacity="0.55"/>
              <rect x="8" y="8" width="5" height="5" rx="1" fill="currentColor" opacity="0.35"/>
            </svg>
            Command Center
          </NavLink>

          {NAV_GROUPS.map((group, gi) => (
            <div key={group.label}>
              {/* Divider + group label */}
              {gi > 0 && (
                <div style={{
                  height: 1,
                  background: 'var(--color-border)',
                  margin: '8px 10px 0',
                }} />
              )}
              <div style={{
                fontSize: '10px',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: 'var(--color-text-muted)',
                padding: '12px 10px 4px',
              }}>
                {group.label}
              </div>

              {/* Items */}
              {group.items.map(({ path, label }) => (
                <NavLink
                  key={path}
                  to={path}
                  style={({ isActive }) => ({
                    padding: '6px 10px',
                    borderRadius: 6,
                    fontSize: '12.5px',
                    fontWeight: isActive ? 600 : 400,
                    color: isActive ? 'var(--color-accent)' : 'var(--color-text-secondary)',
                    background: isActive ? 'var(--color-accent-dim)' : 'transparent',
                    marginBottom: 1,
                    textDecoration: 'none',
                    transition: 'background 0.15s, color 0.15s',
                  })}
                >
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        {/* Footer: user + logout */}
        <div className="app-sidebar-footer" style={{
          borderTop: '1px solid var(--color-border)',
          padding: '12px 14px',
        }}>
          <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: 8, letterSpacing: '0.02em' }}>
            Admin
          </div>
          <button
            onClick={handleLogout}
            style={{
              width: '100%', padding: '6px 10px', borderRadius: 6,
              border: '1px solid var(--color-border)',
              background: 'var(--color-surface-2)', color: 'var(--color-text-muted)',
              fontSize: '11.5px', cursor: 'pointer',
              transition: 'background 0.15s, color 0.15s',
            }}
          >
            Log out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main style={{ flex: 1, minWidth: 0, minHeight: 0, overflow: 'auto', background: 'var(--color-bg)' }}>
        <Outlet />
      </main>
    </div>
  )
}
