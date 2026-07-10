'use client';

import React, { useState } from 'react';
import { DayStatusViewModel, SystemStatus } from '../../features/services/types/view-models.types';

interface UptimeGridProps {
  history: DayStatusViewModel[];
}

export const UptimeGrid: React.FC<UptimeGridProps> = ({ history }) => {
  const [hoveredDay, setHoveredDay] = useState<{
    date: string;
    status: string;
    latency: number;
    index: number;
  } | null>(null);

  // Status-to-Color mappings
  const statusColors: Record<SystemStatus | 'NO_DATA', string> = {
    OPERATIONAL:
      'bg-emerald-500 hover:bg-emerald-400 dark:bg-emerald-600 dark:hover:bg-emerald-500',
    DEGRADED: 'bg-yellow-500 hover:bg-yellow-400 dark:bg-yellow-600 dark:hover:bg-yellow-500',
    PARTIAL_OUTAGE: 'bg-orange-500 hover:bg-orange-400 dark:bg-orange-600 dark:hover:bg-orange-500',
    MAJOR_OUTAGE: 'bg-red-500 hover:bg-red-400 dark:bg-red-600 dark:hover:bg-red-500',
    NO_DATA: 'bg-zinc-200 hover:bg-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700',
  };

  const statusLabels: Record<SystemStatus | 'NO_DATA', string> = {
    OPERATIONAL: 'Operational',
    DEGRADED: 'Degraded Performance',
    PARTIAL_OUTAGE: 'Partial Outage',
    MAJOR_OUTAGE: 'Major Outage',
    NO_DATA: 'No Telemetry Data',
  };

  return (
    <div className="w-full space-y-2">
      {/* 90-Day Bar Layout */}
      <div className="relative flex items-center justify-between gap-[3px] h-9">
        {history.map((day, idx) => {
          const isHovered = hoveredDay?.index === idx;

          return (
            <button
              key={day.date}
              type="button"
              className={`flex-1 h-full rounded-sm transition-all duration-150 relative ${
                statusColors[day.status]
              } ${isHovered ? 'scale-y-125 z-10' : ''}`}
              aria-label={`Date: ${day.date}, Status: ${statusLabels[day.status]}${
                day.avgResponseTimeMs ? `, Response Time: ${day.avgResponseTimeMs}ms` : ''
              }`}
              onMouseEnter={() =>
                setHoveredDay({
                  date: day.date,
                  status: statusLabels[day.status],
                  latency: day.avgResponseTimeMs,
                  index: idx,
                })
              }
              onMouseLeave={() => setHoveredDay(null)}
              onFocus={() =>
                setHoveredDay({
                  date: day.date,
                  status: statusLabels[day.status],
                  latency: day.avgResponseTimeMs,
                  index: idx,
                })
              }
              onBlur={() => setHoveredDay(null)}
            />
          );
        })}

        {/* Hover Tooltip Block */}
        {hoveredDay && (
          <div
            className="absolute bottom-11 left-1/2 -translate-x-1/2 bg-zinc-900/95 dark:bg-zinc-950/95 border border-zinc-800 dark:border-zinc-850 px-3 py-1.5 rounded-md text-xs text-zinc-100 shadow-xl pointer-events-none flex flex-col items-center gap-0.5 animate-in fade-in slide-in-from-bottom-2 duration-100 z-30 min-w-[140px]"
            role="tooltip"
          >
            <span className="font-semibold text-zinc-400">
              {new Date(hoveredDay.date).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
            <span className="font-medium text-zinc-200">{hoveredDay.status}</span>
            {hoveredDay.latency > 0 && (
              <span className="text-zinc-500 font-mono">{hoveredDay.latency}ms average</span>
            )}
          </div>
        )}
      </div>

      {/* Grid Legend Footer */}
      <div className="flex items-center justify-between text-[10px] text-zinc-400 dark:text-zinc-500 px-0.5 font-medium">
        <span>90 days ago</span>
        <div className="w-16 h-[1px] bg-zinc-200 dark:bg-zinc-800 flex-grow mx-4" />
        <span>Today</span>
      </div>
    </div>
  );
};
