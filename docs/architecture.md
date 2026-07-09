# StatusForge Architecture Overview
**Version**: 2.0.0

StatusForge is built with a layered, multi-tenant clean architecture designed to scale public views easily while isolating administrative modifications.

## Core Architectural Layout

```
[UI Layer / React Server Components]
               ▲
               │
[Application Boundary / Server Actions & APIs]
               ▲
               │
[Business Logic Service Layer (server/services)]
               ▲
               │
[Repository Layer (server/repositories)]
               ▲
               │
[Prisma / Database Engine]
```

## Key Technical Systems

### 1. Multi-Tenant Data Model
Every operational resource is linked to an `Organization` (tenant) and a specific `Workspace`. Data security is enforced at the database query level using indexed tenant filters (`orgId` fields) inside repository calls.

### 2. Service & Repository Layers
*   **Repositories** (`server/repositories`): Encapsulate SQL/Prisma operations. No business rules are evaluated here.
*   **Services** (`server/services`): Contain business and validation checks. This ensures logic is centralized and testable without relying on HTTP routing contexts.

### 3. Fast-Failing Configurations
Environment variable checks are executed immediately upon node loading inside `src/config/env.ts` using a strict Zod validator schema. If any required configuration key is missing, process bootstrap fails fast to prevent running in an undefined state.

### 4. High-Performance Caching
Read requests (public status panels) utilize Next.js ISR (Incremental Static Regeneration). Operations updating service states or incident timelines trigger on-demand page revalidation to ensure instant updates.
