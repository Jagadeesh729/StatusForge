# StatusForge
> Premium, enterprise-grade multi-tenant status page & incident communication SaaS.

**Live Demo:** [https://status-forge-psi.vercel.app/](https://status-forge-psi.vercel.app/)

---

### 🔑 Demo Admin Credentials
* **Login URL**: [https://status-forge-psi.vercel.app/login](https://status-forge-psi.vercel.app/login)
* **Email**: `admin@acme.com`
* **Password**: `demo1234`
* *(Other seeded roles: `owner@acme.com`, `editor@acme.com`, `viewer@acme.com` / Password: `demo1234`)*

---

StatusForge provides organizations with beautiful, high-performance public portals to communicate service health, latency metrics, outages, and scheduled maintenance, with full keyboard-first admin controls, RBAC, and double-opt-in subscription alerting.

## Tech Stack
*   **Framework**: Next.js 15 (App Router)
*   **Language**: TypeScript (Strict Mode)
*   **Database & ORM**: PostgreSQL (Supabase) via Prisma
*   **Authentication**: Auth.js (NextAuth) with RBAC
*   **Validation**: Zod (Fast-failing configuration, Actions, API boundaries)
*   **Styling**: Tailwind CSS & shadcn/ui

## Quick Start

### 1. Clone & Install
```bash
git clone https://github.com/Jagadeesh729/StatusForge.git && cd StatusForge
npm install
```

### 2. Configure Environment
Copy `.env.example` to `.env` and fill in the values:
```bash
cp .env.example .env
```

### 3. Database Migration & Seeding
```bash
npx prisma migrate dev --name init
npm run db:seed
```

### 4. Run Development Server
```bash
npm run dev
# The application runs on http://localhost:3000
```

## Project Structure
*   `src/app/`: Next.js App Router folders and API endpoints.
*   `src/features/`: High-cohesion domain features (actions, schemas, services, types).
*   `src/server/`: Database abstraction layers: repositories, business service interfaces.
*   `src/config/env.ts`: Environment validation boundary using Zod (fails fast).
*   `prisma/`: Database structure, migrations, and seed scripts.

## 📖 Platform Documentation Index
For a deep dive into the engineering patterns, security practices, and deployment guides, inspect the local design documents:
*   [System Architecture Blueprint](file:///C:/Users/kunda/.gemini/antigravity/scratch/statusforge/docs/architecture.md)
*   [Caching & Rendering Pipeline Guide](file:///C:/Users/kunda/.gemini/antigravity/scratch/statusforge/docs/caching_and_rendering_milestone_3.md)
*   [Double Opt-In Subscription Alerts](file:///C:/Users/kunda/.gemini/antigravity/scratch/statusforge/docs/subscribers.md)
*   [Production Deployment Guide](file:///C:/Users/kunda/.gemini/antigravity/scratch/statusforge/docs/deployment.md)
*   [Platform System Case Study](file:///C:/Users/kunda/.gemini/antigravity/scratch/statusforge/docs/case_study.md)

## Core DB Commands
*   `npm run db:generate` - Rebuilds Prisma client types.
*   `npm run db:migrate` - Applies migrations.
*   `npm run db:seed` - Seeds database with standard tenant data.
*   `npm run db:studio` - Launches local DB visual editor.

## License
MIT — see [LICENSE](LICENSE).
