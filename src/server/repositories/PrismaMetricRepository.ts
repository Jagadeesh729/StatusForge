import { Metric } from '@prisma/client';
import { db } from '../../lib/db';
import { IMetricRepository } from './IMetricRepository';

export class PrismaMetricRepository implements IMetricRepository {
  async findDailyMetricsByServiceIds(
    serviceIds: string[],
    startDate: Date,
    endDate: Date
  ): Promise<Metric[]> {
    return db.metric.findMany({
      where: {
        serviceId: {
          in: serviceIds,
        },
        timestamp: {
          gte: startDate,
          lte: endDate,
        },
      },
      orderBy: {
        timestamp: 'asc',
      },
    });
  }
}
