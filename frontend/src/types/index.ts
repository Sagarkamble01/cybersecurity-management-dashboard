export type Role = 'admin' | 'analyst' | 'viewer';
export type Severity = 'Critical' | 'High' | 'Medium' | 'Low';
export type AlertStatus = 'New' | 'Investigating' | 'Resolved';
export type IncidentStatus = 'Open' | 'Contained' | 'Resolved';

export interface NotificationPrefs {
  email_critical: boolean;
  email_daily_digest: boolean;
  slack_alerts: boolean;
  weekly_executive_pdf: boolean;
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  is_active: boolean;
  notification_prefs: NotificationPrefs;
  created_at: string;
}

export interface AuthTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: User;
}

export interface CursorPage<T> {
  items: T[];
  next_cursor: string | null;
  has_more: boolean;
  total_estimate: number;
}

export interface AlertItem {
  id: string;
  title: string;
  description: string;
  severity: Severity;
  status: AlertStatus;
  category: string;
  source_ip: string;
  source_country: string;
  source_lat: number;
  source_lon: number;
  target_endpoint: string;
  asset_id: string;
  asset_name?: string | null;
  incident_id?: string | null;
  assigned_to?: string | null;
  risk_score: number;
  raw_payload: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface AssetItem {
  id: string;
  name: string;
  hostname: string;
  ip_address: string;
  asset_type: string;
  environment: 'Production' | 'Staging' | 'Corporate';
  log_source: string;
  status: 'Healthy' | 'Degraded' | 'Offline';
  region: string;
  events_per_min: number;
  last_seen_at: string;
  created_at: string;
}

export interface TimelineEvent {
  id: string;
  incident_id: string;
  actor_name: string;
  event_type: string;
  message: string;
  created_at: string;
}

export interface IncidentItem {
  id: string;
  reference_code: string;
  title: string;
  summary: string;
  severity: Severity;
  status: IncidentStatus;
  affected_asset_id: string;
  affected_asset?: {
    id: string;
    name: string;
    hostname: string;
    asset_type: string;
    environment: string;
    status: string;
    region: string;
  } | null;
  lead_analyst_id?: string | null;
  mitre_tactic: string;
  created_at: string;
  updated_at: string;
}

export interface IncidentDetail extends IncidentItem {
  timeline: TimelineEvent[];
  linked_alerts: AlertItem[];
}

export interface DashboardSummary {
  total_alerts_24h: number;
  open_critical_alerts: number;
  active_incidents: number;
  mean_time_to_ack_min: number;
  severity_breakdown: { severity: string; count: number }[];
  alerts_over_time: {
    bucket: string;
    critical: number;
    high: number;
    medium: number;
    low: number;
    total: number;
  }[];
  top_attacked_endpoints: { endpoint: string; hits: number; critical_hits: number }[];
  geo_ip_origins: {
    country: string;
    lat: number;
    lon: number;
    count: number;
    severity: string;
  }[];
  system_health: {
    api_latency_ms: number;
    ingestion_eps: number;
    active_sensors: number;
    total_sensors: number;
    uptime_pct: number;
    redis_status: string;
    database_status: string;
  };
  cached: boolean;
}

export interface ApiKeyItem {
  id: string;
  name: string;
  key_prefix: string;
  scopes: string[];
  is_active: boolean;
  last_used_at: string | null;
  created_at: string;
  raw_key?: string;
}

export interface TeamMemberItem {
  id: string;
  email_masked: string;
  full_name: string;
  role: Role;
  is_active: boolean;
  created_at: string;
}

export interface AuditLogItem {
  id: string;
  actor_email_masked: string;
  action: string;
  resource_type: string;
  resource_id: string;
  details: Record<string, unknown>;
  ip_masked: string;
  created_at: string;
}
