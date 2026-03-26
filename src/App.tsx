import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { isAdminTokenValid } from './api'
import Layout from './components/Layout'

const LoginPage        = lazy(() => import('./pages/LoginPage'))
const TesterLinksPage  = lazy(() => import('./pages/TesterLinksPage'))
const FeedbackPage     = lazy(() => import('./pages/FeedbackPage'))
const NavAnalyticsPage = lazy(() => import('./pages/NavAnalyticsPage'))
const WebhooksPage     = lazy(() => import('./pages/WebhooksPage'))
const SecurityPage     = lazy(() => import('./pages/SecurityPage'))
const AuditLogPage     = lazy(() => import('./pages/AuditLogPage'))
const RiskRatingConfigPage = lazy(() => import('./pages/RiskRatingConfigPage'))
const EventStreamPage = lazy(() => import('./pages/EventStreamPage'))
const MetricSnapshotsPage = lazy(() => import('./pages/MetricSnapshotsPage'))
const AutonomyControlPage = lazy(() => import('./pages/AutonomyControlPage'))
const CompanyCRMPage = lazy(() => import('./pages/CompanyCRMPage'))
const FeedbackTriagePage = lazy(() => import('./pages/FeedbackTriagePage'))
const FeatureFlagsPage = lazy(() => import('./pages/FeatureFlagsPage'))
const ExperimentationPage = lazy(() => import('./pages/ExperimentationPage'))
const SkillGraphPage = lazy(() => import('./pages/SkillGraphPage'))
const CommandCenterPage = lazy(() => import('./pages/CommandCenterPage'))

function PageLoader() {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      height: '60px', fontSize: '12px', color: 'var(--color-text-muted)',
    }}>
      Loading…
    </div>
  )
}

function S({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<PageLoader />}>{children}</Suspense>
}

/**
 * AdminAuthGate — blocks access unless admin_token is present and
 * not expired.  Redirects to /login on failure.
 */
function AdminAuthGate() {
  if (!isAdminTokenValid()) {
    return <Navigate to="/login" replace />
  }
  return <Outlet />
}

export default function App() {
  return (
    <Routes>
      <Route path="login" element={<S><LoginPage /></S>} />

      <Route element={<AdminAuthGate />}>
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/command-center" replace />} />
          <Route path="command-center" element={<S><CommandCenterPage /></S>} />
          <Route path="tester-links"  element={<S><TesterLinksPage /></S>} />
          <Route path="feedback"      element={<S><FeedbackPage /></S>} />
          <Route path="nav-analytics" element={<S><NavAnalyticsPage /></S>} />
          <Route path="webhooks"      element={<S><WebhooksPage /></S>} />
          <Route path="security"      element={<S><SecurityPage /></S>} />
          <Route path="audit-log"     element={<S><AuditLogPage /></S>} />
          <Route path="risk-rating"  element={<S><RiskRatingConfigPage /></S>} />
          <Route path="event-stream" element={<S><EventStreamPage /></S>} />
          <Route path="metric-snapshots" element={<S><MetricSnapshotsPage /></S>} />
          <Route path="autonomy"       element={<S><AutonomyControlPage /></S>} />
          <Route path="company-crm"    element={<S><CompanyCRMPage /></S>} />
          <Route path="feedback-triage" element={<S><FeedbackTriagePage /></S>} />
          <Route path="feature-flags"  element={<S><FeatureFlagsPage /></S>} />
          <Route path="experimentation" element={<S><ExperimentationPage /></S>} />
          <Route path="skill-graph"    element={<S><SkillGraphPage /></S>} />
          <Route path="*"             element={<Navigate to="/command-center" replace />} />
        </Route>
      </Route>
    </Routes>
  )
}
