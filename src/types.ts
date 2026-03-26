// Admin Dashboard types

// ---------------------------------------------------------------------------
// Tester Links
// ---------------------------------------------------------------------------
export interface TesterLinkResponse {
  link: string
  token: string
  expires_at: string
}

// ---------------------------------------------------------------------------
// Feedback Analytics
// ---------------------------------------------------------------------------
export interface FeedbackTrendPoint {
  date: string
  avg_score: number
}

export interface FeedbackAnalytics {
  total_count: number
  unresolved_count: number
  avg_nps_score: number | null
  volume_by_type: Record<string, number>
  volume_by_urgency: Record<string, number>
  nps_trend_30d: FeedbackTrendPoint[]
  nps_trend_90d: FeedbackTrendPoint[]
}

// ---------------------------------------------------------------------------
// Navigation Analytics
// ---------------------------------------------------------------------------
export interface NavPageStat {
  path: string
  title: string
  count: number
}

export interface NavStats {
  top_pages: NavPageStat[]
  period_days: number
}

// ---------------------------------------------------------------------------
// Webhook
// ---------------------------------------------------------------------------
export type WebhookProvider = 'jira' | 'linear' | 'github' | 'generic'

export interface WebhookConfigRead {
  id: number
  org_id: number
  provider: string
  url: string
  auth_headers: Record<string, string>
  payload_template: string | null
  is_active: boolean
}

export interface WebhookConfigUpsert {
  provider: WebhookProvider
  url: string
  auth_headers: Record<string, string>
  payload_template: string | null
  is_active: boolean
}

export interface WebhookTestResult {
  success: boolean
  status_code: number | null
  error: string | null
}

// ---------------------------------------------------------------------------
// Security / SOC2
// ---------------------------------------------------------------------------
export interface SecuritySummary {
  total_vendors: number
  critical_vendors: number
  overdue_reviews: number
  controls_implemented: number
  controls_total: number
  implementation_pct: number
}

export interface VendorRegistry {
  id: number
  org_id: number
  vendor_name: string
  category: string
  risk_tier: string
  description: string | null
  soc2_compliant: boolean
  gdpr_compliant: boolean
  iso27001_compliant: boolean
  is_active: boolean
}

export interface VendorRegistryCreate {
  vendor_name: string
  category: string
  risk_tier: string
  description?: string
  soc2_compliant: boolean
  gdpr_compliant: boolean
  iso27001_compliant: boolean
}

export interface Soc2Control {
  id: number
  org_id: number
  control_id: string
  domain: string
  control_name: string
  description: string | null
  owner: string | null
  implementation_status: string
  last_reviewed_at: string | null
}

export interface Soc2ControlCreate {
  control_id: string
  domain: string
  control_name: string
  description?: string
  owner?: string
  implementation_status: string
}

// ---------------------------------------------------------------------------
// Audit Log
// ---------------------------------------------------------------------------
export interface AuditLogEntry {
  id: number
  org_id: number
  actor_user_id: number | null
  action: string
  entity_type: string
  entity_id: number | null
  details: Record<string, unknown>
  created_at: string
}

export interface AuditLogPage {
  entries: AuditLogEntry[]
  total: number
}

export interface AuditLogBreakdown {
  entity_type: string
  action: string
  count: number
}

export interface AuditLogStats {
  total_events: number
  breakdown: AuditLogBreakdown[]
}


// ---------------------------------------------------------------------------
// Risk Rating Config
// ---------------------------------------------------------------------------
export interface RiskRatingConfigRead {
  id: number
  org_id: number
  weight_permitting: number
  weight_construction: number
  weight_revenue: number
  weight_counterparty: number
  weight_market: number
  weight_operational: number
  weight_financing: number
  threshold_aaa: number
  threshold_aa_plus: number
  threshold_aa: number
  threshold_a_plus: number
  threshold_a: number
  threshold_bbb_plus: number
  threshold_bbb: number
  updated_at: string
}

export interface RiskRatingConfigUpdate {
  weight_permitting?: number
  weight_construction?: number
  weight_revenue?: number
  weight_counterparty?: number
  weight_market?: number
  weight_operational?: number
  weight_financing?: number
  threshold_aaa?: number
  threshold_aa_plus?: number
  threshold_aa?: number
  threshold_a_plus?: number
  threshold_a?: number
  threshold_bbb_plus?: number
  threshold_bbb?: number
}
