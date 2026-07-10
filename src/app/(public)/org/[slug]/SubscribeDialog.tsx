'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { subscribeAction } from '../../../../features/subscribers/actions/subscribe.actions';
import { Bell, Mail, X, CheckCircle, AlertCircle } from 'lucide-react';

const subscribeSchema = z.object({
  email: z.string().email('Please enter a valid email address.'),
});

type SubscribeValues = z.infer<typeof subscribeSchema>;

interface SubscribeDialogProps {
  orgSlug: string;
}

export const SubscribeDialog: React.FC<SubscribeDialogProps> = ({ orgSlug }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [statusState, setStatusState] = useState<
    'IDLE' | 'SUCCESS' | 'ALREADY_SUBSCRIBED' | 'RESENT' | 'ERROR'
  >('IDLE');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SubscribeValues>({
    resolver: zodResolver(subscribeSchema),
  });

  const onSubmit = async (values: SubscribeValues) => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await subscribeAction(orgSlug, values.email);
      if (res.success) {
        if (res.data.status === 'ALREADY_VERIFIED') {
          setStatusState('ALREADY_SUBSCRIBED');
        } else if (res.data.status === 'RESENT') {
          setStatusState('RESENT');
        } else {
          setStatusState('SUCCESS');
        }
        reset();
      } else {
        setStatusState('ERROR');
        setErrorMessage(res.error);
      }
    } catch (err) {
      setStatusState('ERROR');
      setErrorMessage('An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    setStatusState('IDLE');
    setErrorMessage(null);
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow-md transition-all active:scale-95 duration-100"
      >
        <Bell className="h-4 w-4" />
        Subscribe to Updates
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 rounded-xl shadow-2xl flex flex-col gap-4 relative animate-in zoom-in-95 duration-200">
            <button
              onClick={handleClose}
              className="absolute top-4 right-4 p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 transition"
              aria-label="Close dialog"
            >
              <X className="h-4 w-4" />
            </button>

            {statusState === 'IDLE' || statusState === 'ERROR' ? (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="flex items-start gap-4">
                  <div className="p-2.5 bg-emerald-500/10 text-emerald-600 rounded-full flex-shrink-0">
                    <Mail className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-50">
                      Subscribe to Alert Updates
                    </h3>
                    <p className="text-xs text-zinc-400 dark:text-zinc-500 leading-normal">
                      Get real-time email alerts whenever outages are declared or maintenance is
                      scheduled.
                    </p>
                  </div>
                </div>

                {statusState === 'ERROR' && errorMessage && (
                  <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-650 dark:text-red-400 text-xs font-semibold rounded-lg flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 flex-shrink-0" />
                    {errorMessage}
                  </div>
                )}

                <div className="space-y-1">
                  <label
                    htmlFor="subscribe-email"
                    className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider"
                  >
                    Email Address
                  </label>
                  <input
                    id="subscribe-email"
                    type="email"
                    {...register('email')}
                    className="w-full px-3.5 py-2 text-xs border border-zinc-250 dark:border-zinc-800 rounded-lg bg-zinc-50/50 dark:bg-zinc-950 text-zinc-855 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="you@example.com"
                    disabled={isLoading}
                    autoFocus
                  />
                  {errors.email && (
                    <p className="text-[10px] font-semibold text-red-550 dark:text-red-400">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-4 py-2 border border-zinc-250 dark:border-zinc-805 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-900 text-xs font-semibold text-zinc-700 dark:text-zinc-350 transition"
                    disabled={isLoading}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow-md transition"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Subscribing...' : 'Subscribe'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="text-center py-6 space-y-4 animate-in fade-in zoom-in-95 duration-300">
                <div className="p-3 bg-emerald-500/10 text-emerald-600 rounded-full inline-flex items-center justify-center">
                  <CheckCircle className="h-8 w-8" />
                </div>

                {statusState === 'SUCCESS' && (
                  <div className="space-y-1.5 px-4">
                    <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-50">
                      Verification Link Sent
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-normal">
                      We have sent a confirmation email to verify your address. Please click the
                      link to activate your updates subscription.
                    </p>
                  </div>
                )}

                {statusState === 'RESENT' && (
                  <div className="space-y-1.5 px-4">
                    <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-50">
                      Verification Link Resent
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-normal">
                      A fresh verification link has been sent to your email address. It will remain
                      active for the next 24 hours.
                    </p>
                  </div>
                )}

                {statusState === 'ALREADY_SUBSCRIBED' && (
                  <div className="space-y-1.5 px-4">
                    <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-50">
                      Already Subscribed
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-normal">
                      Your email address is already verified and actively subscribed to system
                      status updates.
                    </p>
                  </div>
                )}

                <button
                  onClick={handleClose}
                  className="px-6 py-2 border border-zinc-200 dark:border-zinc-800 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-900 text-xs font-semibold text-zinc-700 dark:text-zinc-350 transition mt-4"
                >
                  Close Window
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
