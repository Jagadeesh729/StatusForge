import React from 'react';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../lib/auth';
import { redirect } from 'next/navigation';
import { db } from '../../../../lib/db';
import { IncidentsClientView } from './IncidentsClientView';

export const revalidate = 0;

export default async function IncidentsDashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user || !session.user.organizationId) {
    redirect('/login');
  }

  const orgId = session.user.organizationId;

  const [incidents, services] = await Promise.all([
    db.incident.findMany({
      where: {
        orgId,
        deletedAt: null,
      },
      include: {
        updates: {
          orderBy: {
            createdAt: 'desc',
          },
        },
        affectedServices: {
          include: {
            service: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    }),
    db.service.findMany({
      where: {
        orgId,
        deletedAt: null,
      },
      orderBy: {
        orderIndex: 'asc',
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 tracking-tight">
          System Alerts & Outages
        </h2>
        <p className="text-xs text-zinc-500">
          Declare incidents, publish timeline updates, and restore system components back to
          operational parameters.
        </p>
      </div>

      <IncidentsClientView initialIncidents={incidents} services={services} />
    </div>
  );
}
