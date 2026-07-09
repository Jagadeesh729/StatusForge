import { Metadata } from 'next';
import LoginForm from './LoginForm';

export const metadata: Metadata = {
  title: 'Sign In · StatusForge',
  description: 'Sign in to StatusForge to manage system incident reports and services.',
};

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 py-12 sm:px-6 lg:px-8 selection:bg-zinc-800 selection:text-zinc-100">
      <div className="w-full max-w-md space-y-8 bg-zinc-900/40 border border-zinc-800/60 p-8 rounded-xl shadow-2xl backdrop-blur-md">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 mb-2">
            <span className="w-3 h-3 rounded-full bg-blue-500 shadow-[0_0_12px_rgba(59,130,246,0.5)]" />
            <span className="text-sm font-bold tracking-widest uppercase text-zinc-400">
              StatusForge
            </span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-100">
            Sign in to your account
          </h2>
          <p className="mt-2 text-xs text-zinc-500">
            Admin console and incident timeline portal
          </p>
        </div>

        <LoginForm />
      </div>
    </main>
  );
}
