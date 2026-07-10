import { notFound } from 'next/navigation';
import { StatusAggregationService } from '../../../../server/services/StatusAggregationService';
import { UptimeGrid } from '../../../../components/ui/UptimeGrid';
import { ThemeToggle } from '../../../../components/ui/ThemeToggle';
import { MaintenanceBanner } from './MaintenanceBanner';
import { IncidentsTimeline } from './IncidentsTimeline';
import MetricsClientWrapper from './MetricsClientWrapper';
import { Shield, Cpu, RefreshCw, BarChart2 } from 'lucide-react';
import { SubscribeDialog } from './SubscribeDialog';

// Cache configurations: ISR dynamic revalidation setting
export const revalidate = 60; // Revalidate static cache every 60 seconds

import { Metadata } from 'next';
import { PrismaServiceRepository } from '../../../../server/repositories/PrismaServiceRepository';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const serviceRepo = new PrismaServiceRepository();
  const org = await serviceRepo.findOrgBySlug(slug);

  if (!org) {
    return {
      title: 'StatusForge | Organization Not Found',
    };
  }

  const title = `${org.name} System Status`;
  const description = `Real-time system status indicators, incident logs, and 90-day uptime metrics for ${org.name} services.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      url: `https://statusforge.com/org/${slug}`,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
    alternates: {
      canonical: `/org/${slug}`,
    },
  };
}

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string; subscribed?: string }>;
}

export default async function PublicStatusPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const { tab = 'incidents', subscribed } = await searchParams;

  const statusService = new StatusAggregationService();
  const data = await statusService.getStatusPageData(slug);

  if (!data) {
    return notFound();
  }

  // Fetch telemetry metrics dataset for charts
  const metrics = await statusService.getTelemetryMetrics(slug, 30);

  // Status visual mappings
  const statusBannerStyles = {
    OPERATIONAL: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-400',
    DEGRADED: 'bg-yellow-500/10 border-yellow-500/20 text-yellow-700 dark:text-yellow-400',
    PARTIAL_OUTAGE: 'bg-orange-500/10 border-orange-500/20 text-orange-700 dark:text-orange-400',
    MAJOR_OUTAGE: 'bg-red-500/10 border-red-500/20 text-red-700 dark:text-red-400',
  };

  const statusIndicatorStyles = {
    OPERATIONAL: 'bg-emerald-500',
    DEGRADED: 'bg-yellow-500',
    PARTIAL_OUTAGE: 'bg-orange-500',
    MAJOR_OUTAGE: 'bg-red-500',
  };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `https://statusforge.com/org/${slug}#organization`,
        name: data.orgName,
        url: `https://statusforge.com/org/${slug}`,
      },
      {
        '@type': 'WebPage',
        '@id': `https://statusforge.com/org/${slug}#webpage`,
        url: `https://statusforge.com/org/${slug}`,
        name: `${data.orgName} System Status`,
        description: `Real-time uptime and incident tracking dashboard for ${data.orgName} platforms.`,
        isPartOf: {
          '@type': 'SoftwareApplication',
          name: 'StatusForge',
          applicationCategory: 'DeveloperApplication',
          operatingSystem: 'All',
        },
      },
    ],
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 transition-colors duration-200">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* 1. Page Header */}
      <header className="border-b border-zinc-200 dark:border-zinc-900 bg-white dark:bg-zinc-950/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="bg-emerald-500 text-white p-1.5 rounded-lg">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-bold text-base tracking-tight text-zinc-900 dark:text-zinc-100">
                {data.orgName} Status
              </h1>
              <p className="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono">
                powered by statusforge
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <SubscribeDialog orgSlug={slug} />
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* 2. Main Page Layout */}
      <main className="max-w-4xl mx-auto px-4 py-8 space-y-8">
        {subscribed === 'true' && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-semibold rounded-xl flex items-center gap-2.5 shadow-sm animate-in slide-in-from-top duration-300">
            <Shield className="h-5 w-5 text-emerald-500" />
            Your email subscription has been successfully verified! You will now receive alert
            updates.
          </div>
        )}

        {/* Maintenance Indicator Banner */}
        <MaintenanceBanner maintenance={data.maintenance} />

        {/* Global Overall Status Header Banner */}
        <div
          className={`border rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm ${
            statusBannerStyles[data.overallStatus]
          }`}
          role="status"
        >
          <div className="space-y-1">
            <h2 className="text-xl font-bold tracking-tight">{data.overallStatusMessage}</h2>
            <p className="text-xs opacity-90">
              Uptime verified continuously against multiple global telemetry nodes.
            </p>
          </div>
          <span className="flex h-3.5 w-3.5 relative items-center justify-center">
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                statusIndicatorStyles[data.overallStatus]
              }`}
            />
            <span
              className={`relative inline-flex rounded-full h-3 w-3 ${
                statusIndicatorStyles[data.overallStatus]
              }`}
            />
          </span>
        </div>

        {/* System Statistics Summary Widgets */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-900 rounded-xl p-5 shadow-sm space-y-1 flex items-start gap-4">
            <div className="p-2.5 bg-zinc-100 dark:bg-zinc-900 rounded-lg text-zinc-500">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider font-semibold text-zinc-400">
                90-Day Uptime average
              </span>
              <p className="text-2xl font-bold tracking-tight font-mono text-zinc-900 dark:text-zinc-100">
                {data.summary.overallUptime90Days}%
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-900 rounded-xl p-5 shadow-sm space-y-1 flex items-start gap-4">
            <div className="p-2.5 bg-zinc-100 dark:bg-zinc-900 rounded-lg text-zinc-500">
              <RefreshCw className="h-5 w-5 animate-spin-slow" />
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider font-semibold text-zinc-400">
                Average Latency
              </span>
              <p className="text-2xl font-bold tracking-tight font-mono text-zinc-900 dark:text-zinc-100">
                {data.summary.avgResponseTime90Days}ms
              </p>
            </div>
          </div>
        </section>

        {/* 3. Services Grouping Cards List */}
        <section className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-900 rounded-xl shadow-sm overflow-hidden">
          <div className="border-b border-zinc-200 dark:border-zinc-900 bg-zinc-50/50 dark:bg-zinc-900/20 px-5 py-4">
            <h3 className="font-semibold text-sm text-zinc-700 dark:text-zinc-300">
              Platform Components & Uptime History
            </h3>
          </div>

          <div className="divide-y divide-zinc-200 dark:divide-zinc-900">
            {data.groups.map((group) => (
              <div key={group.name} className="p-5 space-y-5">
                <h4 className="text-xs uppercase tracking-wider font-bold text-zinc-400 dark:text-zinc-500">
                  {group.name}
                </h4>

                <div className="space-y-6">
                  {group.services.map((svc) => (
                    <div key={svc.id} className="space-y-3">
                      {/* Service Info Row */}
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-0.5">
                          <h5 className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm">
                            {svc.name}
                          </h5>
                          {svc.description && (
                            <p className="text-xs text-zinc-500 dark:text-zinc-400">
                              {svc.description}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-[11px] font-mono text-zinc-400">
                            {svc.uptimePercentage}% uptime
                          </span>
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${
                              statusIndicatorStyles[svc.status]
                            }`}
                          />
                        </div>
                      </div>

                      {/* Interactive Uptime Calendar History Grid */}
                      <UptimeGrid history={svc.history90Days} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Tab Layout Toggles (Timeline vs. Performance Metrics) */}
        <section className="space-y-6">
          <div className="flex border-b border-zinc-200 dark:border-zinc-900">
            <a
              href={`/org/${slug}?tab=incidents`}
              className={`px-5 py-2.5 border-b-2 text-xs font-semibold tracking-wide transition-all ${
                tab === 'incidents'
                  ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                  : 'border-transparent text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300'
              }`}
            >
              Incident History
            </a>
            <a
              href={`/org/${slug}?tab=performance`}
              className={`px-5 py-2.5 border-b-2 text-xs font-semibold tracking-wide transition-all flex items-center gap-1.5 ${
                tab === 'performance'
                  ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                  : 'border-transparent text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300'
              }`}
            >
              <BarChart2 className="h-3.5 w-3.5" />
              Metrics Telemetry
            </a>
          </div>

          <div>
            {tab === 'incidents' ? (
              <IncidentsTimeline incidents={data.activeIncidents} />
            ) : (
              <MetricsClientWrapper metrics={metrics} />
            )}
          </div>
        </section>
      </main>

      {/* Footer Info */}
      <footer className="border-t border-zinc-200 dark:border-zinc-900 bg-white dark:bg-zinc-950 py-8 text-center text-xs text-zinc-400">
        <p>© 2026 {data.orgName}. All rights reserved.</p>
        <p className="mt-1 text-[10px] text-zinc-500">
          Powered by StatusForge • Verified Service Monitoring
        </p>
      </footer>
    </div>
  );
}
