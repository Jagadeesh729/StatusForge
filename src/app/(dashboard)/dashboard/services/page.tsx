import React from 'react';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../lib/auth';
import { redirect } from 'next/navigation';
import { db } from '../../../../lib/db';
import { ServicesClientView } from './ServicesClientView';

// Revalidation settings
export const revalidate = 0;

export default async function ServicesDashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user || !session.user.organizationId) {
    redirect('/login');
  }

  const services = await db.service.findMany({
    where: {
      orgId: session.user.organizationId,
      deletedAt: null,
    },
    orderBy: {
      orderIndex: 'asc',
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 tracking-tight">
          System Services & Channels
        </h2>
        <p className="text-xs text-zinc-500">
          Configure, group, and manage operational states for status sitemaps and API grids.
        </p>
      </div>

      <ServicesClientView initialServices={services} />
    </div>
  );
}
