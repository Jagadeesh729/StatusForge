import React from 'react';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../lib/auth';
import { redirect } from 'next/navigation';
import { db } from '../../../../lib/db';
import { MaintenanceClientView } from './MaintenanceClientView';

export const revalidate = 0;

export default async function MaintenanceDashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user || !session.user.organizationId) {
    redirect('/login');
  }

  const maintenance = await db.maintenance.findMany({
    where: {
      orgId: session.user.organizationId,
    },
    orderBy: {
      scheduledStart: 'desc',
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 tracking-tight">
          Scheduled Maintenance Events
        </h2>
        <p className="text-xs text-zinc-500">
          Schedule down-times, update active progression alerts, or cancel upcoming maintenance
          events.
        </p>
      </div>

      <MaintenanceClientView initialMaintenance={maintenance} />
    </div>
  );
}
