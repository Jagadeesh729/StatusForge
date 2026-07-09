# Production Deployment Guide

This document outlines the deployment procedure for StatusForge onto production environments (Vercel + Supabase).

---

## 1. Database Provisioning (Supabase)

StatusForge uses PostgreSQL as its primary database. Supabase provides managed PostgreSQL instances compatible with Prisma.

### Provisioning Steps:
1.  Sign in to [Supabase](https://supabase.com) and create a new project.
2.  Set your database password and choose your regional cluster location.
3.  Once the instance is ready, navigate to **Project Settings -> Database** to extract the Connection String.
4.  Copy the connection string for **Prisma** (which includes connection pooling parameters, typically mapping port `6543` for transaction mode pooling):
    ```env
    DATABASE_URL="postgres://postgres.[YOUR-PROJECT]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"
    DIRECT_URL="postgres://postgres.[YOUR-PROJECT]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres"
    ```

---

## 2. Server Configuration & Deployment (Vercel)

StatusForge runs as a Next.js App Router application optimized for Vercel edge deployment.

### Provisioning Steps:
1.  Connect your code repository to [Vercel](https://vercel.com).
2.  Initialize a new project and map target build configuration details:
    *   **Framework Preset**: Next.js
    *   **Build Command**: `npm run build`
    *   **Install Command**: `npm install`
3.  Configure Environment variables (see Section 3).
4.  Run deployment build checks.

---

## 3. Environment Variables Registry

Ensure the following variables are configured in Vercel settings:

```env
# Database Credentials
DATABASE_URL="postgres://..."
DIRECT_URL="postgres://..."

# Auth.js Settings
NEXTAUTH_URL="https://yourdomain.com"
NEXTAUTH_SECRET="[run: openssl rand -base64 32 to generate]"

# Google OAuth Parameters (Optional, if using SSO)
GOOGLE_CLIENT_ID="[Google Developer Console Client ID]"
GOOGLE_CLIENT_SECRET="[Google Developer Console Client Secret]"
```

---

## 4. Google OAuth Configuration

To support Google authentication, configure credentials inside the Google Cloud Console:
1.  Navigate to **APIs & Services -> OAuth consent screen**. Configure support.
2.  Create credentials of type **OAuth client ID** (Application type: Web application).
3.  Set **Authorized JavaScript origins**:
    *   `http://localhost:3000` (development)
    *   `https://yourdomain.com` (production)
4.  Set **Authorized redirect URIs**:
    *   `http://localhost:3000/api/auth/callback/google`
    *   `https://yourdomain.com/api/auth/callback/google`
5.  Copy the Client ID and Client Secret into your production environment settings variables.
