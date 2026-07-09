'use client';

import React, { useEffect, useState } from 'react';
import { Clock, AlertTriangle } from 'lucide-react';
import { MaintenanceViewModel } from '../../../../features/services/types/view-models.types';

interface MaintenanceBannerProps {
  maintenance: MaintenanceViewModel[];
}

export const MaintenanceBanner: React.FC<MaintenanceBannerProps> = ({ maintenance }) => {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const interval = setInterval(() => {
      setNow(new Date());
    }, 60000); // update every minute
    return () => clearInterval(interval);
  }, []);

  if (!maintenance || maintenance.length === 0 || !now) {
    return null;
  }

  // Active maintenance has higher priority
  const activeEvents = maintenance.filter((m) => {
    const start = new Date(m.scheduledStart);
    const end = new Date(m.scheduledEnd);
    return now >= start && now <= end && m.status === 'IN_PROGRESS';
  });

  const upcomingEvents = maintenance.filter((m) => {
    const start = new Date(m.scheduledStart);
    return now < start && m.status === 'SCHEDULED';
  });

  const active = activeEvents[0] || null;
  const upcoming = upcomingEvents[0] || null;

  if (!active && !upcoming) {
    return null;
  }

  const formatCountdown = (targetDate: Date) => {
    const diff = targetDate.getTime() - now.getTime();
    if (diff <= 0) return 'starting now';

    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);

    if (hours > 24) {
      const days = Math.floor(hours / 24);
      return `starts in ${days} day${days > 1 ? 's' : ''}`;
    }

    if (hours > 0) {
      return `starts in ${hours}h ${minutes}m`;
    }

    return `starts in ${minutes}m`;
  };

  if (active) {
    return (
      <div
        className="w-full bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 p-4 rounded-lg flex items-start gap-3 shadow-sm animate-pulse"
        role="alert"
        aria-live="assertive"
      >
        <AlertTriangle className="h-5 w-5 mt-0.5 flex-shrink-0" />
        <div className="space-y-1">
          <h4 className="font-semibold text-sm">Active Scheduled Maintenance</h4>
          <p className="text-xs text-amber-600/90 dark:text-amber-400/90">
            {active.title} — {active.description || 'System upgrade in progress.'}
          </p>
          <span className="inline-flex items-center gap-1.5 text-[10px] bg-amber-500/20 px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider mt-1">
            In Progress
          </span>
        </div>
      </div>
    );
  }

  if (upcoming) {
    const startDate = new Date(upcoming.scheduledStart);
    return (
      <div
        className="w-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 p-4 rounded-lg flex items-start gap-3 shadow-sm"
        role="status"
      >
        <Clock className="h-5 w-5 mt-0.5 text-zinc-500 flex-shrink-0" />
        <div className="space-y-1">
          <h4 className="font-semibold text-sm">Upcoming Scheduled Maintenance</h4>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {upcoming.title} — scheduled on{' '}
            {startDate.toLocaleDateString(undefined, {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
              timeZoneName: 'short',
            })}
          </p>
          <span className="inline-flex items-center gap-1 text-[11px] text-zinc-600 dark:text-zinc-300 font-medium bg-zinc-200 dark:bg-zinc-800 px-2.5 py-0.5 rounded-full mt-1.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            {formatCountdown(startDate)}
          </span>
        </div>
      </div>
    );
  }

  return null;
};
