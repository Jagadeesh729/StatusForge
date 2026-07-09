import { Metric } from '@prisma/client';

export interface IMetricRepository {
  findDailyMetricsByServiceIds(
    _serviceIds: string[],
    _startDate: Date,
    _endDate: Date
  ): Promise<Metric[]>;
}
