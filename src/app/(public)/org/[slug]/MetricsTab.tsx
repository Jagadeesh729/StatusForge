'use client';

import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { MetricsViewModel } from '../../../../features/services/types/view-models.types';

interface MetricsTabProps {
  metrics: MetricsViewModel[];
}

export const MetricsTab: React.FC<MetricsTabProps> = ({ metrics }) => {
  if (!metrics || metrics.length === 0) {
    return (
      <div className="text-center py-12 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-500 text-sm">
        No performance metrics available.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {metrics.map((svcMetric) => {
        // Format dates for charts
        const formattedData = svcMetric.points.map((pt) => {
          const date = new Date(pt.timestamp);
          return {
            date: date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
            latency: pt.value,
          };
        });

        return (
          <div
            key={svcMetric.serviceId}
            className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-5 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm">
                {svcMetric.serviceName}
              </h4>
              <span className="text-[10px] text-zinc-400 font-mono">
                Response Time (Last 30 Days)
              </span>
            </div>

            {/* Stable height dimensions container */}
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={formattedData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id={`colorUptime-${svcMetric.serviceId}`}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e4e4e7"
                    className="dark:stroke-zinc-800"
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10 }}
                    stroke="#a1a1aa"
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10 }}
                    stroke="#a1a1aa"
                    axisLine={false}
                    tickLine={false}
                    unit="ms"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181b',
                      border: 'none',
                      borderRadius: '6px',
                      fontSize: '11px',
                      color: '#f4f4f5',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="latency"
                    stroke="#10b981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill={`url(#colorUptime-${svcMetric.serviceId})`}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default MetricsTab;
