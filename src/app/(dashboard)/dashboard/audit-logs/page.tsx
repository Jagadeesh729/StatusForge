import React from 'react';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../lib/auth';
import { redirect } from 'next/navigation';
import { db } from '../../../../lib/db';
import { DataTable } from '../../../../components/ui/DataTable';
import Link from 'next/link';
import { History, ChevronRight } from 'lucide-react';

export const revalidate = 0;

interface PageProps {
  searchParams: Promise<{ cursor?: string }>;
}

export default async function AuditLogsPage({ searchParams }: PageProps) {
  const session = await getServerSession(authOptions);
  if (!session?.user || !session.user.organizationId) {
    redirect('/login');
  }

  const orgId = session.user.organizationId;
  const { cursor } = await searchParams;

  const pageSize = 10;

  // Run cursor query
  const logs = await db.auditLog.findMany({
    where: { orgId },
    orderBy: { createdAt: 'desc' },
    take: pageSize + 1, // Fetch one extra to see if there is a next page!
    ...(cursor
      ? {
          cursor: { id: cursor },
          skip: 1, // Skip the cursor element itself
        }
      : {}),
    include: {
      user: {
        select: { email: true },
      },
    },
  });

  const hasNextPage = logs.length > pageSize;
  const displayLogs = hasNextPage ? logs.slice(0, pageSize) : logs;
  const nextCursor = hasNextPage ? displayLogs[displayLogs.length - 1]?.id : null;

  const columns = [
    {
      header: 'Operation Action',
      accessor: (item: any) => (
        <span className="font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100">
          {item.action}
        </span>
      ),
    },
    {
      header: 'Target Entity',
      accessor: (item: any) => (
        <span className="text-xs text-zinc-500">
          {item.entityType} ({item.entityId.slice(0, 8)})
        </span>
      ),
    },
    {
      header: 'Actor',
      accessor: (item: any) => (
        <span className="text-xs text-zinc-600 dark:text-zinc-300">{item.user.email}</span>
      ),
    },
    {
      header: 'IP Address',
      accessor: (item: any) => (
        <span className="text-xs font-mono text-zinc-400">{item.ipAddress || '—'}</span>
      ),
    },
    {
      header: 'Timestamp',
      accessor: (item: any) => (
        <span className="text-xs font-mono text-zinc-400">
          {new Date(item.createdAt).toLocaleString()}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 tracking-tight flex items-center gap-2.5">
          <History className="h-5 w-5 text-zinc-400" />
          Audit Trail Log History
        </h2>
        <p className="text-xs text-zinc-500">
          Trace structural alterations, status writes, and state mutations mapped across the
          organization workspace.
        </p>
      </div>

      {/* Grid */}
      <DataTable
        data={displayLogs}
        columns={columns}
        emptyMessage="No admin activity logs recorded."
      />

      {/* Pagination Toolbar */}
      {(cursor || nextCursor) && (
        <div className="flex items-center justify-between border-t border-zinc-200 dark:border-zinc-900 pt-4">
          <div>
            {cursor ? (
              <Link
                href="/dashboard/audit-logs"
                className="px-4 py-2 border border-zinc-200 dark:border-zinc-800 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-900 text-xs font-semibold text-zinc-700 dark:text-zinc-300 transition"
              >
                Back to Start
              </Link>
            ) : (
              <div />
            )}
          </div>

          <div>
            {nextCursor ? (
              <Link
                href={`/dashboard/audit-logs?cursor=${nextCursor}`}
                className="flex items-center gap-1.5 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-250 dark:text-zinc-900 text-white rounded-lg text-xs font-semibold shadow-sm transition"
              >
                Next Page
                <ChevronRight className="h-4 w-4" />
              </Link>
            ) : (
              <div />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
