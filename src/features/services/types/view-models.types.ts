export type SystemStatus = 'OPERATIONAL' | 'DEGRADED' | 'PARTIAL_OUTAGE' | 'MAJOR_OUTAGE';

export interface DayStatusViewModel {
  date: string; // YYYY-MM-DD
  status: SystemStatus | 'NO_DATA';
  avgResponseTimeMs: number;
}

export interface ServiceViewModel {
  id: string;
  name: string;
  description: string | null;
  status: SystemStatus;
  uptimePercentage: number;
  avgResponseTimeMs: number;
  history90Days: DayStatusViewModel[];
}

export interface ServiceGroupViewModel {
  name: string;
  services: ServiceViewModel[];
}

export interface IncidentUpdateViewModel {
  id: string;
  status: 'INVESTIGATING' | 'IDENTIFIED' | 'MONITORING' | 'RESOLVED';
  message: string;
  createdAt: string;
}

export interface IncidentViewModel {
  id: string;
  title: string;
  status: 'INVESTIGATING' | 'IDENTIFIED' | 'MONITORING' | 'RESOLVED';
  severity: 'MINOR' | 'MAJOR' | 'CRITICAL';
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  updates: IncidentUpdateViewModel[];
  affectedServices: string[];
}

export interface MaintenanceViewModel {
  id: string;
  title: string;
  description: string | null;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  scheduledStart: string;
  scheduledEnd: string;
  isActive: boolean;
}

export interface MetricPointViewModel {
  timestamp: string; // ISO date string
  value: number; // response time in ms
}

export interface MetricsViewModel {
  serviceId: string;
  serviceName: string;
  points: MetricPointViewModel[];
}

export interface SystemSummaryViewModel {
  overallUptime90Days: number;
  avgResponseTime90Days: number;
}

export interface StatusPageViewModel {
  orgName: string;
  orgSlug: string;
  overallStatus: SystemStatus;
  overallStatusMessage: string;
  groups: ServiceGroupViewModel[];
  activeIncidents: IncidentViewModel[];
  maintenance: MaintenanceViewModel[];
  summary: SystemSummaryViewModel;
}
