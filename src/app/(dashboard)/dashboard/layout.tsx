import React from 'react';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../lib/auth';
import Link from 'next/link';
import { ThemeToggle } from '../../../components/ui/ThemeToggle';
import { Shield, Activity, Cpu, Clock, History, LogOut, Menu, Mail } from 'lucide-react';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default async function DashboardLayout({ children }: DashboardLayoutProps) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect('/login');
  }

  const role = session.user.role || 'VIEWER';
  const email = session.user.email || '';
  const initial = email ? email[0].toUpperCase() : 'U';

  const menuItems = [
    {
      name: 'Dashboard',
      href: '/dashboard',
      icon: Activity,
      roles: ['OWNER', 'ADMIN', 'EDITOR', 'VIEWER'],
    },
    { name: 'Services', href: '/dashboard/services', icon: Cpu, roles: ['OWNER', 'ADMIN'] },
    {
      name: 'Incidents',
      href: '/dashboard/incidents',
      icon: Shield,
      roles: ['OWNER', 'ADMIN', 'EDITOR'],
    },
    {
      name: 'Maintenance',
      href: '/dashboard/maintenance',
      icon: Clock,
      roles: ['OWNER', 'ADMIN', 'EDITOR'],
    },
    { name: 'Audit Logs', href: '/dashboard/audit-logs', icon: History, roles: ['OWNER', 'ADMIN'] },
    { name: 'Subscribers', href: '/dashboard/subscribers', icon: Mail, roles: ['OWNER', 'ADMIN'] },
  ];

  const filteredMenu = menuItems.filter((item) => item.roles.includes(role));

  return (
    <div className="flex h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 transition-colors duration-200">
      {/* 1. Sidebar Wrapper */}
      <aside className="hidden md:flex flex-col w-64 bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-900">
        {/* Branding header */}
        <div className="p-5 border-b border-zinc-200 dark:border-zinc-900 flex items-center gap-3">
          <div className="bg-emerald-500 text-white p-1.5 rounded-lg">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-bold text-sm tracking-tight text-zinc-900 dark:text-zinc-50">
              StatusForge Console
            </h1>
            <span className="text-[10px] bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 font-mono px-2 py-0.5 rounded uppercase tracking-wider font-semibold">
              {role}
            </span>
          </div>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          {filteredMenu.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 px-3 py-2 text-xs font-semibold text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-all"
              >
                <Icon className="h-4 w-4 flex-shrink-0 text-zinc-400" />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer (Profile / Signout) */}
        <div className="p-4 border-t border-zinc-200 dark:border-zinc-900 flex items-center justify-between gap-3 bg-zinc-50/50 dark:bg-zinc-900/10">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-xs font-mono shadow-sm">
              {initial}
            </div>
            <div className="truncate w-32">
              <p className="text-xs font-bold text-zinc-700 dark:text-zinc-300 truncate">
                {email.split('@')[0]}
              </p>
              <p className="text-[10px] text-zinc-400 truncate">{email}</p>
            </div>
          </div>
          <Link
            href="/api/auth/signout"
            className="p-1.5 hover:bg-red-500/10 hover:text-red-500 rounded-lg transition-colors text-zinc-400"
            aria-label="Log Out"
          >
            <LogOut className="h-4 w-4" />
          </Link>
        </div>
      </aside>

      {/* 2. Main Content viewport */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header toolbar */}
        <header className="h-16 border-b border-zinc-200 dark:border-zinc-900 bg-white dark:bg-zinc-950 flex items-center justify-between px-6 z-10">
          <div className="flex items-center gap-3">
            <button className="md:hidden p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-500">
              <Menu className="h-5 w-5" />
            </button>
            <div className="text-xs text-zinc-400 select-none">
              <span>Admin Console</span> /{' '}
              <span className="text-zinc-600 dark:text-zinc-300 font-semibold uppercase">
                Management
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <ThemeToggle />
          </div>
        </header>

        {/* Content canvas container */}
        <main className="flex-grow p-6 overflow-y-auto bg-zinc-50 dark:bg-zinc-950">
          {children}
        </main>
      </div>
    </div>
  );
}
