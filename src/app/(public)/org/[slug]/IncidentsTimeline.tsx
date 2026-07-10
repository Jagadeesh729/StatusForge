import React from 'react';
import { IncidentViewModel } from '../../../../features/services/types/view-models.types';

interface IncidentsTimelineProps {
  incidents: IncidentViewModel[];
}

export const IncidentsTimeline: React.FC<IncidentsTimelineProps> = ({ incidents }) => {
  if (!incidents || incidents.length === 0) {
    return (
      <div className="text-center py-12 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-500 text-sm">
        No incidents reported in the last 90 days.
      </div>
    );
  }

  const severityColor: Record<string, string> = {
    MINOR: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    MAJOR: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
    CRITICAL: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  };

  const statusLabel: Record<string, string> = {
    INVESTIGATING: 'Investigating',
    IDENTIFIED: 'Identified',
    MONITORING: 'Monitoring',
    RESOLVED: 'Resolved',
  };

  return (
    <div className="space-y-8">
      {incidents.map((incident) => {
        const start = new Date(incident.createdAt);

        return (
          <div
            key={incident.id}
            className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-5 shadow-sm space-y-4"
          >
            {/* Header info */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 dark:border-zinc-900 pb-3">
              <div className="space-y-1">
                <h4 className="font-semibold text-zinc-900 dark:text-zinc-100 text-base">
                  {incident.title}
                </h4>
                <p className="text-xs text-zinc-500">
                  Opened on{' '}
                  {start.toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full ${severityColor[incident.severity]}`}
                >
                  {incident.severity}
                </span>
                <span
                  className={`text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full ${
                    incident.status === 'RESOLVED'
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                      : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                  }`}
                >
                  {statusLabel[incident.status]}
                </span>
              </div>
            </div>

            {/* Affected services info */}
            {incident.affectedServices.length > 0 && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-zinc-400 font-medium">Affected Services:</span>
                <div className="flex flex-wrap gap-1.5">
                  {incident.affectedServices.map((svc) => (
                    <span
                      key={svc}
                      className="bg-zinc-100 dark:bg-zinc-900 px-2 py-0.5 rounded border border-zinc-200/50 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 font-mono text-[10px]"
                    >
                      {svc}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Updates list */}
            <div className="space-y-4 relative pl-4 border-l-2 border-zinc-200 dark:border-zinc-800 mt-4">
              {incident.updates.map((update, uIdx) => {
                const updateDate = new Date(update.createdAt);

                return (
                  <div key={update.id} className="relative space-y-1">
                    {/* Bullet marker */}
                    <div
                      className={`absolute -left-[23px] top-1.5 h-3 w-3 rounded-full border-2 border-white dark:border-zinc-950 ${
                        uIdx === 0 && incident.status !== 'RESOLVED'
                          ? 'bg-yellow-500 animate-pulse'
                          : 'bg-zinc-400 dark:bg-zinc-600'
                      }`}
                    />

                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        {statusLabel[update.status]}
                      </span>
                      <span className="text-[10px] text-zinc-400">
                        {updateDate.toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed whitespace-pre-wrap">
                      {update.message}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};
