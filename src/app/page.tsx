import Link from 'next/link';
import { Shield, ArrowRight } from 'lucide-react';

export default function Home() {
  return (
    <main className="flex flex-col items-center justify-center min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 p-4 transition-colors">
      <div className="max-w-md w-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 rounded-xl text-center shadow-lg space-y-6">
        <div className="flex justify-center">
          <div className="bg-emerald-500 text-white p-3 rounded-2xl shadow-md">
            <Shield className="h-8 w-8" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
            StatusForge
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400 text-sm">
            Developer-first status portals, metric timelines, and active incident response
            dashboards.
          </p>
        </div>

        <div className="flex flex-col gap-3 pt-2">
          <Link
            href="/org/acme"
            className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition shadow-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            View Acme Corp Status Page
            <ArrowRight className="h-4 w-4" />
          </Link>

          <Link
            href="/login"
            className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-850 text-sm font-semibold transition text-zinc-700 dark:text-zinc-300 focus:outline-none focus:ring-2 focus:ring-zinc-400"
          >
            Admin Dashboard Gateway
          </Link>
        </div>
      </div>
    </main>
  );
}
