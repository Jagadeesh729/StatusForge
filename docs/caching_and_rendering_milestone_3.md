# Caching & Rendering Strategy: Milestone 3 Public Portal

This document outlines the architectural decisions, render patterns, caching configurations, and invalidation rules established for the customer-facing Status Portal.

---

## 1. Page Rendering Mode: Hybrid Static & Dynamic (ISR)

The Dynamic Status route (`/org/[slug]`) utilizes Next.js **Incremental Static Regeneration (ISR)**.

*   **Default Behavior**: Serves statically generated HTML pages directly from the Edge/Server Cache.
*   **Static Pre-rendering**: Pages are generated during build-time or upon the first request (fallback).
*   **Revalidation Interval**: `60 seconds` (`export const revalidate = 60;`).
*   **Benefits**:
    *   **High Performance**: Serves visitors static files with sub-100ms response times.
    *   **Database Relief**: Limits DB connections, preventing database starvation during traffic spikes during an incident.

---

## 2. Dynamic Hydration Boundaries & Code Splitting

To optimize client bundle sizing and prevent unnecessary client-side React hydration:

1.  **Server Components by Default**:
    *   `PublicStatusPage` (Root Layout)
    *   `IncidentsTimeline`
    *   `sitemap.ts` and `robots.ts`
    *   *Result*: These components generate 0 bytes of client-side Javascript.
2.  **Client Components (Hydration Boundaries)**:
    *   `UptimeGrid`: Interactive bar hover tooltips and keyboard navigation require state tracking.
    *   `ThemeToggle`: Resolves user preferences from local storage.
    *   `MaintenanceBanner`: Updates countdown timers dynamically in the background.
    *   `MetricsTab` (Lazy Loaded): Telemetry charting uses Recharts. Imported dynamically with `{ ssr: false }`, ensuring Recharts dependencies (`d3`, `resize-detector`) are code-split and loaded only if the metrics section is activated.

---

## 3. Query Configurations & Caching

| Query Name | Repository Interface Method | Cache Type | Duration | revalidateTag | Expected Update Frequency |
| :--- | :--- | :--- | :---: | :--- | :---: |
| Get Organization | `IServiceRepository.findOrgBySlug` | Next.js Fetch/DB | Infinite | `org-[slug]-metadata` | Extremely Rare (Rename only) |
| Get Service Cards | `IServiceRepository.findManyByOrgSlug` | Next.js Cache | 60 sec | `org-[slug]-services` | Hourly (Uptime increments) |
| Get Active Incidents | `IIncidentRepository.findActiveByOrgSlug` | Next.js Cache | 60 sec | `org-[slug]-incidents` | Minutes (Incident updates) |
| Get Upcoming Maintenance | `IMaintenanceRepository.findActiveAndUpcomingByOrgSlug` | Next.js Cache | 60 sec | `org-[slug]-maintenance` | Daily (Schedule releases) |
| Get Telemetry Metrics | `IMetricRepository.findDailyMetricsByServiceIds` | Next.js Cache | 300 sec | `org-[slug]-metrics` | Every 5 mins (Cron ticks) |

---

## 4. Cache Invalidation Strategy

While the revalidation loop keeps pages active within a 60-second window, immediate cache purges are critical during active outages.

1.  **revalidateTag Mappings**:
    Every database query is bound to a tag formatted as `org-[slug]-[entity]`.
2.  **On-Demand Purging**:
    In future milestones (Milestone 4 Admin Console and Milestone 5 Telemetry Webhooks), mutations (creating an incident update, changing service status) will trigger:
    ```typescript
    import { revalidateTag } from 'next/cache';
    
    // Purge cached status view instantly when status changes
    revalidateTag(`org-${orgSlug}-services`);
    revalidateTag(`org-${orgSlug}-incidents`);
    ```
    This triggers immediate background compilation for the next visitor, keeping the page real-time during critical status changes.
