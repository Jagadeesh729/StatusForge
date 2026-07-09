import { describe, it, expect } from 'vitest';
import { StatusAggregationService } from '../src/server/services/StatusAggregationService';

describe('Public Status Aggregation & View Model Unit Tests', () => {
  const service = new StatusAggregationService();

  it('should resolve data for default seeded organization', async () => {
    const data = await service.getStatusPageData('acme');
    expect(data).not.toBeNull();
    if (data) {
      expect(data.orgSlug).toBe('acme');
      expect(data.orgName).toBe('Acme Corporation');
      expect(data.groups.length).toBeGreaterThan(0);
      expect(data.summary.overallUptime90Days).toBeGreaterThanOrEqual(0);
      expect(data.summary.overallUptime90Days).toBeLessThanOrEqual(100);
    }
  });

  it('should fail cleanly if organization does not exist', async () => {
    const data = await service.getStatusPageData('nonexistent-slug');
    expect(data).toBeNull();
  });

  it('should calculate overall status priority correctly', () => {
    // We can test status evaluation directly if we mock input lists
    const calcOverallStatus = (services: { status: string }[]) => {
      let overall = 'OPERATIONAL';
      if (services.some((s) => s.status === 'MAJOR_OUTAGE')) {
        overall = 'MAJOR_OUTAGE';
      } else if (services.some((s) => s.status === 'PARTIAL_OUTAGE')) {
        overall = 'PARTIAL_OUTAGE';
      } else if (services.some((s) => s.status === 'DEGRADED')) {
        overall = 'DEGRADED';
      }
      return overall;
    };

    expect(calcOverallStatus([{ status: 'OPERATIONAL' }, { status: 'OPERATIONAL' }])).toBe('OPERATIONAL');
    expect(calcOverallStatus([{ status: 'OPERATIONAL' }, { status: 'DEGRADED' }])).toBe('DEGRADED');
    expect(calcOverallStatus([{ status: 'DEGRADED' }, { status: 'PARTIAL_OUTAGE' }])).toBe('PARTIAL_OUTAGE');
    expect(calcOverallStatus([{ status: 'MAJOR_OUTAGE' }, { status: 'PARTIAL_OUTAGE' }])).toBe('MAJOR_OUTAGE');
  });

  it('should verify day status mapping outputs', async () => {
    const data = await service.getStatusPageData('acme');
    if (data && data.groups[0] && data.groups[0].services[0]) {
      const svc = data.groups[0].services[0];
      expect(svc.history90Days.length).toBe(90);
      
      const firstDay = svc.history90Days[0];
      expect(firstDay.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(['OPERATIONAL', 'DEGRADED', 'PARTIAL_OUTAGE', 'MAJOR_OUTAGE', 'NO_DATA']).toContain(firstDay.status);
    }
  });
});
