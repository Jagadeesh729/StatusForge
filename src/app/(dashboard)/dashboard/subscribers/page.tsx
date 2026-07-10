import React from 'react';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../lib/auth';
import { redirect } from 'next/navigation';
import { prismaSubscriberRepository } from '../../../../server/repositories/PrismaSubscriberRepository';
import { SubscribersClientView } from './SubscribersClientView';

export const revalidate = 0;

interface PageProps {
  searchParams: Promise<{
    search?: string;
    status?: string;
    page?: string;
  }>;
}

export default async function SubscribersDashboardPage({ searchParams }: PageProps) {
  const session = await getServerSession(authOptions);
  if (!session?.user || !session.user.organizationId) {
    redirect('/login');
  }

  const orgId = session.user.organizationId;
  const { search, status, page } = await searchParams;

  const currentPage = Math.max(1, parseInt(page || '1', 10));
  const pageSize = 10;
  const offset = (currentPage - 1) * pageSize;

  const [subscribers, totalCount] = await Promise.all([
    prismaSubscriberRepository.findManyByOrgId(orgId, search, status, pageSize, offset),
    prismaSubscriberRepository.countByOrgId(orgId, search, status),
  ]);

  const totalPages = Math.ceil(totalCount / pageSize);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 tracking-tight">
          Alert Subscribers
        </h2>
        <p className="text-xs text-zinc-500">
          Monitor double opt-in email subscription states, resend verification links, or remove
          active subscriptions.
        </p>
      </div>

      <SubscribersClientView
        initialSubscribers={subscribers}
        currentPage={currentPage}
        totalPages={totalPages}
        totalCount={totalCount}
        currentSearch={search || ''}
        currentStatus={status || ''}
      />
    </div>
  );
}
