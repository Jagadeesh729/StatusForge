'use client';

import dynamic from 'next/dynamic';
import { MetricsViewModel } from '../../../../features/services/types/view-models.types';

const MetricsTabLazy = dynamic(() => import('./MetricsTab'), {
  ssr: false,
  loading: () => <MetricsSkeleton />,
});

interface MetricsClientWrapperProps {
  metrics: MetricsViewModel[];
}

export default function MetricsClientWrapper({ metrics }: MetricsClientWrapperProps) {
  return <MetricsTabLazy metrics={metrics} />;
}

function MetricsSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-900 rounded-xl p-5 shadow-sm space-y-4">
        <div className="h-4 w-1/4 bg-zinc-200 dark:bg-zinc-800 rounded" />
        <div className="h-64 bg-zinc-100 dark:bg-zinc-900/20 rounded" />
      </div>
    </div>
  );
}
