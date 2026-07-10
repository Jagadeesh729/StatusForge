import { IServiceRepository } from '../repositories/IServiceRepository';
import { IIncidentRepository } from '../repositories/IIncidentRepository';
import { IMaintenanceRepository } from '../repositories/IMaintenanceRepository';
import { IMetricRepository } from '../repositories/IMetricRepository';
import { PrismaServiceRepository } from '../repositories/PrismaServiceRepository';
import { PrismaIncidentRepository } from '../repositories/PrismaIncidentRepository';
import { PrismaMaintenanceRepository } from '../repositories/PrismaMaintenanceRepository';
import { PrismaMetricRepository } from '../repositories/PrismaMetricRepository';
import {
  StatusPageViewModel,
  ServiceGroupViewModel,
  ServiceViewModel,
  DayStatusViewModel,
  IncidentViewModel,
  IncidentUpdateViewModel,
  MaintenanceViewModel,
  SystemStatus,
  SystemSummaryViewModel,
} from '../../features/services/types/view-models.types';

export class StatusAggregationService {
  private serviceRepo: IServiceRepository = new PrismaServiceRepository();
  private incidentRepo: IIncidentRepository = new PrismaIncidentRepository();
  private maintenanceRepo: IMaintenanceRepository = new PrismaMaintenanceRepository();
  private metricRepo: IMetricRepository = new PrismaMetricRepository();

  /**
   * Orchestrates read-only queries and aggregates view-model data for public consumption.
   */
  async getStatusPageData(orgSlug: string): Promise<StatusPageViewModel | null> {
    // 1. Resolve organization
    const org = await this.serviceRepo.findOrgBySlug(orgSlug);
    if (!org) {
      return null;
    }

    // 2. Fetch all raw database entities
    const rawServices = await this.serviceRepo.findManyByOrgSlug(orgSlug);
    const activeIncidents = await this.incidentRepo.findActiveByOrgSlug(orgSlug);
    const maintenanceEvents = await this.maintenanceRepo.findActiveAndUpcomingByOrgSlug(orgSlug);

    // Get date range for 90 days history
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - 90);

    const serviceIds = rawServices.map((s) => s.id);
    const rawMetrics = serviceIds.length
      ? await this.metricRepo.findDailyMetricsByServiceIds(serviceIds, startDate, endDate)
      : [];

    // Fetch all resolved historical incidents to overlay on the 90-day grid
    const historicalIncidents = await this.incidentRepo.findHistoricalByOrgSlug(orgSlug, 50, 0);
    const allIncidents = [...activeIncidents, ...historicalIncidents];

    // 3. Compile ServiceViewModels & Uptime grids
    const servicesList: ServiceViewModel[] = rawServices.map((svc) => {
      // Filter metrics for this service
      const svcMetrics = rawMetrics.filter((m) => m.serviceId === svc.id);

      // Generate 90 days calendar grid
      const history90Days: DayStatusViewModel[] = [];
      let totalUptimeScore = 0;
      let totalMetricCount = 0;
      let totalLatencySum = 0;

      for (let day = 90; day >= 1; day--) {
        const d = new Date();
        d.setDate(endDate.getDate() - day);
        const dateStr = d.toISOString().split('T')[0];

        // Calculate average metric latency for this day
        const dayMetrics = svcMetrics.filter(
          (m) => new Date(m.timestamp).toISOString().split('T')[0] === dateStr
        );

        let dayAvgLatency = 0;
        if (dayMetrics.length) {
          const sum = dayMetrics.reduce((acc, curr) => acc + curr.responseTimeMs, 0);
          dayAvgLatency = Math.round(sum / dayMetrics.length);
          totalLatencySum += sum;
          totalMetricCount += dayMetrics.length;
        }

        // Determine if an incident was active on this day affecting this service
        const activeIncidentOnDay = allIncidents.find((inc) => {
          const incStart = new Date(inc.createdAt).toISOString().split('T')[0];
          const incEnd =
            inc.status === 'RESOLVED' && inc.updatedAt
              ? new Date(inc.updatedAt).toISOString().split('T')[0]
              : '9999-12-31';

          const affectsSvc = inc.affectedServices.some((as) => as.serviceId === svc.id);
          return affectsSvc && dateStr >= incStart && dateStr <= incEnd;
        });

        let dayStatus: SystemStatus | 'NO_DATA' = 'OPERATIONAL';
        let dayScore = 1.0;

        if (activeIncidentOnDay) {
          if (activeIncidentOnDay.severity === 'CRITICAL') {
            dayStatus = 'MAJOR_OUTAGE';
            dayScore = 0.0;
          } else if (activeIncidentOnDay.severity === 'MAJOR') {
            dayStatus = 'PARTIAL_OUTAGE';
            dayScore = 0.5;
          } else {
            dayStatus = 'DEGRADED';
            dayScore = 0.98;
          }
        } else if (dayMetrics.length === 0) {
          // If no metrics data existed for this service on this day, fallback
          dayStatus = 'NO_DATA';
        }

        totalUptimeScore += dayScore;

        history90Days.push({
          date: dateStr,
          status: dayStatus,
          avgResponseTimeMs: dayAvgLatency,
        });
      }

      const uptimePercentage = rawServices.length
        ? Math.round((totalUptimeScore / 90) * 10000) / 100
        : 100;

      const avgResponseTimeMs = totalMetricCount
        ? Math.round(totalLatencySum / totalMetricCount)
        : 0;

      return {
        id: svc.id,
        name: svc.name,
        description: svc.description,
        status: svc.status as SystemStatus,
        uptimePercentage: Math.min(100, Math.max(0, uptimePercentage)),
        avgResponseTimeMs,
        history90Days,
      };
    });

    // 4. Calculate Grouping
    const groupsMap = new Map<string, ServiceViewModel[]>();
    const ungroupedServices: ServiceViewModel[] = [];

    for (const svcVM of servicesList) {
      const rawSvc = rawServices.find((s) => s.id === svcVM.id);
      if (rawSvc?.groupName) {
        if (!groupsMap.has(rawSvc.groupName)) {
          groupsMap.set(rawSvc.groupName, []);
        }
        groupsMap.get(rawSvc.groupName)!.push(svcVM);
      } else {
        ungroupedServices.push(svcVM);
      }
    }

    const groups: ServiceGroupViewModel[] = [];
    groupsMap.forEach((services, name) => {
      groups.push({ name, services });
    });

    if (ungroupedServices.length) {
      groups.push({ name: 'General', services: ungroupedServices });
    }

    // 5. Calculate Overall Status Priority: MAJOR_OUTAGE > PARTIAL_OUTAGE > DEGRADED > OPERATIONAL
    let overallStatus: SystemStatus = 'OPERATIONAL';
    if (servicesList.some((s) => s.status === 'MAJOR_OUTAGE')) {
      overallStatus = 'MAJOR_OUTAGE';
    } else if (servicesList.some((s) => s.status === 'PARTIAL_OUTAGE')) {
      overallStatus = 'PARTIAL_OUTAGE';
    } else if (servicesList.some((s) => s.status === 'DEGRADED')) {
      overallStatus = 'DEGRADED';
    }

    const statusMessages: Record<SystemStatus, string> = {
      OPERATIONAL: 'All Systems Operational',
      DEGRADED: 'Some Systems Experiencing Degraded Performance',
      PARTIAL_OUTAGE: 'Partial Outage Detected',
      MAJOR_OUTAGE: 'Major System Outage',
    };

    // 6. Map Active Incidents DTOs
    const activeIncidentsVMs: IncidentViewModel[] = activeIncidents.map((inc) => {
      const updates: IncidentUpdateViewModel[] = inc.updates.map((up) => ({
        id: up.id,
        status: up.status,
        message: up.message,
        createdAt: up.createdAt.toISOString(),
      }));

      return {
        id: inc.id,
        title: inc.title,
        status: inc.status,
        severity: inc.severity,
        createdAt: inc.createdAt.toISOString(),
        updatedAt: inc.updatedAt.toISOString(),
        resolvedAt: inc.status === 'RESOLVED' ? inc.updatedAt.toISOString() : null,
        updates,
        affectedServices: inc.affectedServices.map((as) => as.service.name),
      };
    });

    // 7. Map Maintenance DTOs
    const maintenanceVMs: MaintenanceViewModel[] = maintenanceEvents.map((m) => {
      const isActive = endDate >= m.scheduledStart && endDate <= m.scheduledEnd;
      return {
        id: m.id,
        title: m.title,
        description: m.description,
        status: m.status,
        scheduledStart: m.scheduledStart.toISOString(),
        scheduledEnd: m.scheduledEnd.toISOString(),
        isActive,
      };
    });

    // 8. Compile Summary Statistics
    const totalUptimeSum = servicesList.reduce((acc, s) => acc + s.uptimePercentage, 0);
    const overallUptime90Days = servicesList.length
      ? Math.round((totalUptimeSum / servicesList.length) * 100) / 100
      : 100.0;

    const totalLatencyAvgSum = servicesList.reduce((acc, s) => acc + s.avgResponseTimeMs, 0);
    const avgResponseTime90Days = servicesList.length
      ? Math.round(totalLatencyAvgSum / servicesList.length)
      : 0;

    const summary: SystemSummaryViewModel = {
      overallUptime90Days,
      avgResponseTime90Days,
    };

    return {
      orgName: org.name,
      orgSlug: org.slug,
      overallStatus,
      overallStatusMessage: statusMessages[overallStatus],
      groups,
      activeIncidents: activeIncidentsVMs,
      maintenance: maintenanceVMs,
      summary,
    };
  }

  /**
   * Generates dynamic telemetry metrics dataset for Recharts
   */
  async getTelemetryMetrics(orgSlug: string, daysWindow: number = 30) {
    const rawServices = await this.serviceRepo.findManyByOrgSlug(orgSlug);
    const serviceIds = rawServices.map((s) => s.id);

    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - daysWindow);

    const rawMetrics = serviceIds.length
      ? await this.metricRepo.findDailyMetricsByServiceIds(serviceIds, startDate, endDate)
      : [];

    return rawServices.map((svc) => {
      const svcMetrics = rawMetrics.filter((m) => m.serviceId === svc.id);
      const points = svcMetrics.map((m) => ({
        timestamp: m.timestamp.toISOString(),
        value: m.responseTimeMs,
      }));

      return {
        serviceId: svc.id,
        serviceName: svc.name,
        points,
      };
    });
  }
}
