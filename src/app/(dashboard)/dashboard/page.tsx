import React from 'react';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../lib/auth';
import { redirect } from 'next/navigation';
import { db } from '../../../lib/db';
import { Cpu, ShieldAlert, Clock, Users, History, Activity } from 'lucide-react';

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user || !session.user.organizationId) {
    redirect('/login');
  }

  const orgId = session.user.organizationId;

  // Run statistics queries in parallel
  const [serviceCount, activeIncidentCount, upcomingMaintenanceCount, subscriberCount, recentLogs] =
    await Promise.all([
      db.service.count({ where: { orgId, deletedAt: null } }),
      db.incident.count({
        where: {
          orgId,
          status: { in: ['INVESTIGATING', 'IDENTIFIED', 'MONITORING'] },
          deletedAt: null,
        },
      }),
      db.maintenance.count({
        where: {
          orgId,
          status: { in: ['SCHEDULED', 'IN_PROGRESS'] },
        },
      }),
      db.subscriber.count({ where: { orgId, status: 'VERIFIED' } }),
      db.auditLog.findMany({
        where: { orgId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          user: {
            select: { email: true },
          },
        },
      }),
    ]);

  const cards = [
    {
      title: 'Active Services',
      value: serviceCount,
      icon: Cpu,
      color: 'text-blue-500 bg-blue-500/10',
    },
    {
      title: 'Open Incidents',
      value: activeIncidentCount,
      icon: ShieldAlert,
      color:
        activeIncidentCount > 0
          ? 'text-red-500 bg-red-500/10 animate-pulse'
          : 'text-zinc-500 bg-zinc-500/10',
    },
    {
      title: 'Scheduled Maintenance',
      value: upcomingMaintenanceCount,
      icon: Clock,
      color: 'text-amber-500 bg-amber-500/10',
    },
    {
      title: 'Verified Subscribers',
      value: subscriberCount,
      icon: Users,
      color: 'text-emerald-500 bg-emerald-500/10',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 tracking-tight">
          System Overview Analytics
        </h2>
        <p className="text-xs text-zinc-500">
          Real-time summary of telemetry channels, active alerts, and configuration logs.
        </p>
      </div>

      {/* Analytics Widgets Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-900 p-5 rounded-xl shadow-sm flex items-start justify-between"
            >
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-400">
                  {card.title}
                </span>
                <p className="text-3xl font-extrabold tracking-tight font-mono text-zinc-900 dark:text-zinc-50">
                  {card.value}
                </p>
              </div>
              <div className={`p-2.5 rounded-lg ${card.color}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </section>

      {/* Main Panel grids */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity Logs */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-900 rounded-xl p-5 shadow-sm lg:col-span-2 space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-zinc-100 dark:border-zinc-800">
            <History className="h-4 w-4 text-zinc-400" />
            <h3 className="font-bold text-sm text-zinc-850 dark:text-zinc-100">
              Recent Audit Activity Feed
            </h3>
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {recentLogs.length === 0 ? (
              <div className="text-center py-8 text-zinc-500 text-xs">
                No recent administrative activity logged.
              </div>
            ) : (
              recentLogs.map((log) => (
                <div key={log.id} className="py-3.5 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      {log.action} on {log.entityType}
                    </p>
                    <p className="text-[10px] text-zinc-400">
                      By: {log.user.email.split('@')[0]} • ID: {log.entityId.slice(0, 8)}
                    </p>
                  </div>
                  <span className="text-[10px] text-zinc-400 font-mono">
                    {log.createdAt.toLocaleTimeString(undefined, {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Quick System Action Guides */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-900 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-zinc-100 dark:border-zinc-800">
            <Activity className="h-4 w-4 text-zinc-400" />
            <h3 className="font-bold text-sm text-zinc-850 dark:text-zinc-100">
              Outage Operations Checklist
            </h3>
          </div>

          <ul className="space-y-3.5 text-xs text-zinc-500 leading-relaxed">
            <li className="flex gap-2">
              <span className="h-4 w-4 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold text-[10px] flex-shrink-0">
                1
              </span>
              Verify service telemetry indicators via metrics cards.
            </li>
            <li className="flex gap-2">
              <span className="h-4 w-4 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold text-[10px] flex-shrink-0">
                2
              </span>
              Create an incident to notify clients of performance issues.
            </li>
            <li className="flex gap-2">
              <span className="h-4 w-4 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold text-[10px] flex-shrink-0">
                3
              </span>
              Push timely updates as investigations progress.
            </li>
            <li className="flex gap-2">
              <span className="h-4 w-4 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold text-[10px] flex-shrink-0">
                4
              </span>
              Resolve the incident to restore normal operational statuses.
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
