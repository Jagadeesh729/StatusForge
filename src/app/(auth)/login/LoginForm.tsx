'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { signIn } from 'next-auth/react';
import { Mail, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import { loginSchema, LoginInput } from '../../../features/auth/schemas/login.schema';
import { loginAction } from '../../../features/auth/actions/login.action';

export default function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
  });

  const onSubmit = async (data: LoginInput) => {
    setIsLoading(true);
    setErrorMsg(null);

    try {
      // 1. Verify credentials via Server Action (retrieves customized domain error messages)
      const actionResult = await loginAction(data, {
        userAgent: typeof window !== 'undefined' ? navigator.userAgent : undefined,
      });

      if (!actionResult.success) {
        setErrorMsg(actionResult.error || 'Authentication failed.');
        setIsLoading(false);
        return;
      }

      // 2. Perform NextAuth Sign In to establish secure cookies
      const signInResult = await signIn('credentials', {
        email: data.email,
        password: data.password,
        redirect: true,
        callbackUrl: '/dashboard',
      });

      if (signInResult?.error) {
        setErrorMsg('Failed to establish session. Please try again.');
        setIsLoading(false);
      }
    } catch (err: unknown) {
      setErrorMsg('An unexpected error occurred. Please try again.');
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    signIn('google', { callbackUrl: '/dashboard' });
  };

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div
          role="alert"
          className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 text-xs rounded-md font-medium animate-pulse"
        >
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {/* Email Field */}
        <div className="space-y-1">
          <label
            htmlFor="email"
            className="text-xs font-semibold text-zinc-400 block"
          >
            Email Address
          </label>
          <div className="relative">
            <span className="absolute left-3 top-2.5 text-zinc-500">
              <Mail className="w-4 h-4" aria-hidden="true" />
            </span>
            <input
              {...register('email')}
              id="email"
              type="email"
              placeholder="you@example.com"
              disabled={isLoading}
              aria-invalid={errors.email ? 'true' : 'false'}
              aria-describedby={errors.email ? 'email-error' : undefined}
              className="w-full pl-10 pr-4 py-2 bg-zinc-900 border border-zinc-800 rounded-md text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-zinc-950 transition duration-150 disabled:opacity-50"
            />
          </div>
          {errors.email && (
            <p id="email-error" className="text-red-500 text-xs mt-1" role="alert">
              {errors.email.message}
            </p>
          )}
        </div>

        {/* Password Field */}
        <div className="space-y-1">
          <div className="flex justify-between items-center">
            <label
              htmlFor="password"
              className="text-xs font-semibold text-zinc-400"
            >
              Password
            </label>
            <a
              href="#"
              onClick={(e) => e.preventDefault()}
              className="text-xs text-blue-500 hover:text-blue-400 transition"
              aria-label="Forgot password? Placeholder link."
            >
              Forgot password?
            </a>
          </div>
          <div className="relative">
            <span className="absolute left-3 top-2.5 text-zinc-500">
              <Lock className="w-4 h-4" aria-hidden="true" />
            </span>
            <input
              {...register('password')}
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              disabled={isLoading}
              aria-invalid={errors.password ? 'true' : 'false'}
              aria-describedby={errors.password ? 'password-error' : undefined}
              className="w-full pl-10 pr-10 py-2 bg-zinc-900 border border-zinc-800 rounded-md text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-zinc-950 transition duration-150 disabled:opacity-50"
            />
            <button
              type="button"
              disabled={isLoading}
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-2.5 text-zinc-500 hover:text-zinc-300 focus:outline-none"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.password && (
            <p id="password-error" className="text-red-500 text-xs mt-1" role="alert">
              {errors.password.message}
            </p>
          )}
        </div>

        {/* Remember Me */}
        <div className="flex items-center space-x-2">
          <input
            {...register('rememberMe')}
            id="rememberMe"
            type="checkbox"
            disabled={isLoading}
            className="w-4 h-4 rounded border-zinc-800 bg-zinc-900 text-blue-500 focus:ring-blue-500 focus:ring-offset-zinc-950"
          />
          <label htmlFor="rememberMe" className="text-xs text-zinc-400 select-none cursor-pointer">
            Remember me
          </label>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full flex items-center justify-center gap-2 py-2 bg-zinc-100 text-zinc-900 hover:bg-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-zinc-950 rounded-md text-sm font-semibold transition duration-150 disabled:opacity-50"
        >
          {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
          {isLoading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      {/* Divider */}
      <div className="relative flex py-2 items-center">
        <div className="flex-grow border-t border-zinc-800"></div>
        <span className="flex-shrink mx-4 text-zinc-500 text-xs">or</span>
        <div className="flex-grow border-t border-zinc-800"></div>
      </div>

      {/* Google Login Provider Option */}
      <button
        type="button"
        disabled={isLoading}
        onClick={handleGoogleLogin}
        className="w-full flex items-center justify-center gap-2 py-2 bg-zinc-900 border border-zinc-800 text-zinc-100 hover:bg-zinc-800/80 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-zinc-950 rounded-md text-sm font-medium transition duration-150"
      >
        <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.113-5.111 4.113-3.418 0-6.192-2.774-6.192-6.192s2.774-6.192 6.192-6.192c1.492 0 2.856.54 3.926 1.43l3.053-3.053C18.91 2.43 15.753 1.2 12.24 1.2 6.14 1.2 1.2 6.14 1.2 12.24s4.94 11.04 11.04 11.04c6.262 0 10.4-4.4 10.4-10.6 0-.712-.064-1.398-.184-2.08H12.24z" />
        </svg>
        Continue with Google
      </button>
    </div>
  );
}
