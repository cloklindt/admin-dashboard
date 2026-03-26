/**
 * Admin Dashboard — API client.
 * Token stored in localStorage under 'admin_token'.
 * In dev mode (no password hash configured server-side): X-User-Id: 1 bypass.
 */
import type {
  AuditLogPage,
  AuditLogStats,
  FeedbackAnalytics,
  NavStats,
  SecuritySummary,
  Soc2Control,
  Soc2ControlCreate,
  TesterLinkResponse,
  VendorRegistry,
  VendorRegistryCreate,
  WebhookConfigRead,
  WebhookConfigUpsert,
  WebhookTestResult,
  RiskRatingConfigRead,
  RiskRatingConfigUpdate,
} from './types'

const BASE = '/api/v1'
const TOKEN_KEY = 'admin_token'

let _token: string | null = null

export function getAdminToken(): string | null {
  if (_token) return _token
  _token = localStorage.getItem(TOKEN_KEY)
  return _token
}

export function isAdminTokenValid(): boolean {
  const token = getAdminToken()
  if (!token) return false
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return false
    const pad = (4 - (parts[1].length % 4)) % 4
    const payload = JSON.parse(
      atob(parts[1].replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(pad))
    ) as { exp?: number }
    return typeof payload.exp === 'number' && Date.now() / 1000 < payload.exp
  } catch {
    return false
  }
}

function _authHeaders(): Record<string, string> {
  const token = getAdminToken()
  if (token) return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
  // Dev bypass when no token set
  return { 'Content-Type': 'application/json', 'X-User-Id': '1' }
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { ..._authHeaders(), ...init?.headers },
    ...init,
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`${res.status} ${res.statusText}: ${text}`)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export async function adminLogin(username: string, password: string): Promise<void> {
  const res = await fetch(`${BASE}/auth/admin-panel-login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`${res.status} ${res.statusText}: ${text}`)
  }
  const data = (await res.json()) as { token: string }
  _token = data.token
  localStorage.setItem(TOKEN_KEY, data.token)
}

export function adminLogout(): void {
  _token = null
  localStorage.removeItem(TOKEN_KEY)
}

// ---------------------------------------------------------------------------
// Tester Links
// ---------------------------------------------------------------------------

export const generateTesterLink = (email?: string) =>
  request<TesterLinkResponse>('/auth/tester-link', {
    method: 'POST',
    body: JSON.stringify({ email: email ?? null }),
  })

// ---------------------------------------------------------------------------
// Feedback Analytics + Webhooks
// ---------------------------------------------------------------------------

export const getFeedbackAnalytics = () =>
  request<FeedbackAnalytics>('/admin/feedback/analytics')

export const getWebhookConfig = () =>
  request<WebhookConfigRead | null>('/admin/feedback/webhook')

export const upsertWebhookConfig = (body: WebhookConfigUpsert) =>
  request<WebhookConfigRead>('/admin/feedback/webhook', {
    method: 'PUT',
    body: JSON.stringify(body),
  })

export const testWebhook = (feedback_id?: number | null) =>
  request<WebhookTestResult>('/admin/feedback/webhook/test', {
    method: 'POST',
    body: JSON.stringify({ feedback_id: feedback_id ?? null }),
  })

// ---------------------------------------------------------------------------
// Navigation Analytics
// ---------------------------------------------------------------------------

export const getNavAnalytics = (orgId: number) =>
  request<NavStats>(`/orgs/${orgId}/analytics/nav`)

// ---------------------------------------------------------------------------
// Security / SOC2
// ---------------------------------------------------------------------------

export const getSecuritySummary = (orgId = 1) =>
  request<SecuritySummary>(`/security/summary?org_id=${orgId}`)

export const listVendors = (orgId = 1, activeOnly = false) =>
  request<VendorRegistry[]>(`/security/vendors?org_id=${orgId}&active_only=${activeOnly}`)

export const createVendor = (orgId = 1, body: VendorRegistryCreate) =>
  request<VendorRegistry>(`/security/vendors?org_id=${orgId}`, {
    method: 'POST',
    body: JSON.stringify(body),
  })

export const listSoc2Controls = (orgId = 1, domain?: string) =>
  request<Soc2Control[]>(`/security/controls?org_id=${orgId}${domain ? `&domain=${domain}` : ''}`)

export const createSoc2Control = (orgId = 1, body: Soc2ControlCreate) =>
  request<Soc2Control>(`/security/controls?org_id=${orgId}`, {
    method: 'POST',
    body: JSON.stringify(body),
  })

// ---------------------------------------------------------------------------
// Audit Log
// ---------------------------------------------------------------------------

export interface AuditLogFilters {
  entity_type?: string
  entity_id?: number
  actor_user_id?: number
  since?: string
  until?: string
  limit?: number
  offset?: number
}

export const getAuditLog = (orgId: number, filters: AuditLogFilters = {}) => {
  const params = new URLSearchParams()
  if (filters.entity_type) params.set('entity_type', filters.entity_type)
  if (filters.entity_id !== undefined) params.set('entity_id', String(filters.entity_id))
  if (filters.actor_user_id !== undefined) params.set('actor_user_id', String(filters.actor_user_id))
  if (filters.since) params.set('since', filters.since)
  if (filters.until) params.set('until', filters.until)
  if (filters.limit !== undefined) params.set('limit', String(filters.limit))
  if (filters.offset !== undefined) params.set('offset', String(filters.offset))
  const qs = params.toString()
  return request<AuditLogPage>(`/orgs/${orgId}/audit-log${qs ? `?${qs}` : ''}`)
}

export const getAuditLogStats = (orgId: number) =>
  request<AuditLogStats>(`/orgs/${orgId}/audit-log/stats`)

// ---------------------------------------------------------------------------
// Risk Rating Config
// ---------------------------------------------------------------------------

export const getRiskRatingConfig = (orgId: number) =>
  request<RiskRatingConfigRead>(`/orgs/${orgId}/risk-rating-config`)

export const updateRiskRatingConfig = (orgId: number, body: RiskRatingConfigUpdate) =>
  request<RiskRatingConfigRead>(`/orgs/${orgId}/risk-rating-config`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  })

// ---------------------------------------------------------------------------
// Feedback Triage & KB Suggestions
// ---------------------------------------------------------------------------

export interface FeedbackItemRead {
  id: number
  org_id: number
  submitted_by_user_id: number
  feedback_type: string
  urgency: string
  title: string
  body_text: string
  status: string
  auto_category: string | null
  is_duplicate: boolean
  duplicate_of_id: number | null
  triage_confidence: number | null
  nps_score: number | null
  page_url: string | null
  triage_result_json: Record<string, unknown> | null
  triaged_at: string | null
  created_at: string
  updated_at: string
}

export interface TriageSummary {
  total_triaged: number
  total_pending: number
  total_duplicates: number
  by_category: Array<{ category: string; count: number }>
}

export interface TriageResponse {
  feedback_id: number
  category: string
  confidence: number
  duplicate_of_id: number | null
  suggested_priority: string
}

export interface KBSuggestionRead {
  id: number
  org_id: number
  title: string
  content_outline: string
  source_feedback_ids: number[]
  category: string | null
  status: string
  created_at: string
  updated_at: string
}

export const listFeedback = (status?: string) =>
  request<FeedbackItemRead[]>(`/feedback${status ? `?status=${status}` : ''}`)

export const getTriageSummary = () =>
  request<TriageSummary>('/feedback/triage-summary')

export const triggerTriage = (feedbackId: number) =>
  request<TriageResponse>(`/feedback/${feedbackId}/triage`, { method: 'POST' })

export const listKBSuggestions = (status?: string) =>
  request<KBSuggestionRead[]>(`/admin/kb-suggestions${status ? `?status=${status}` : ''}`)

export const updateKBSuggestion = (id: number, status: string) =>
  request<KBSuggestionRead>(`/admin/kb-suggestions/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
