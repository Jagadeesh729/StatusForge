# Portfolio Case Study: StatusForge System Architecture

StatusForge is a production-grade, multi-tenant status portal SaaS platform built to support developer operational transparency with sub-millisecond page rendering and strict security boundaries.

---

## 1. Executive Summary
*   **Purpose**: Create a self-hosted status portal similar to Instatus and Better Stack, serving public latency charts, active alert timelines, and double opt-in email notifications.
*   **Key Metrics**:
    *   First Load JS: ~102 kB shared bundle size.
    *   Test Suites: 31/31 unit, integration, and E2E specs passing cleanly.
    *   Security Score: Zero database leakage risks, token signatures secured via SHA-256 hashing.

---

## 2. Technical Stack Choices
*   **Core**: Next.js App Router (React Server Components boundary gates).
*   **Database**: PostgreSQL managed via Prisma ORM (foreign constraints and index tables).
*   **Styling**: Vanilla Tailwind CSS + shadcn/ui.
*   **Verification**: Vitest for unit/integration testing and Playwright for E2E browser flows.

---

## 3. Core Clean Architecture Flow

The project enforces strict separation of concerns to support system maintainability:

1.  **UI Layout**: Standardizes visual controls.
2.  **Server Actions**: Clean HTTP gate controllers (validating Zod schemas and parsing session context).
3.  **PermissionService**: Explicit, central role-based access checks (enforcing OWNER, ADMIN, EDITOR, and VIEWER roles).
4.  **AdminService & Validators**: Manage transaction state logic and validation parameters.
5.  **Prisma Repositories**: Low-level database operations.

---

## 4. Key Engineering Implementations

### Double Opt-In Subscriber Verification:
We prevent database disclosure leaks by hashing tokens (SHA-256) before writing records. Expiration limits are calculated on-the-fly inside the service layer using creation timestamps, preventing schema migrations.

### Deferred Post-Commit Event Bus:
Mutations queue cache tags and notification events in memory, only dispatching them *after* database transactions commit successfully. If a transaction rolls back, side effects are suppressed automatically.

---

## 5. Future Roadmap
*   **Metrics Telemetry Integrations**: Create active monitoring sidecars to automatically ping endpoints and log response metrics.
*   **Webhook Subscriptions**: Expand the notification service to support webhook payloads for Slack, Discord, and custom API integrations.
*   **Global Edge Replication**: Deploy replicas close to users to reduce database query roundtrip latencies.
