'use client';

import React, { useState } from 'react';
import { Subscriber } from '@prisma/client';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { DataTable } from '../../../../components/ui/DataTable';
import { ConfirmDialog } from '../../../../components/ui/ConfirmDialog';
import {
  deleteSubscriberAction,
  resendVerificationAction,
} from '../../../../features/admin/actions/subscribers.actions';
import { Mail, Trash2, RotateCw, Search, Filter, AlertCircle, CheckCircle } from 'lucide-react';

interface SubscribersClientViewProps {
  initialSubscribers: Subscriber[];
  currentPage: number;
  totalPages: number;
  totalCount: number;
  currentSearch: string;
  currentStatus: string;
}

export const SubscribersClientView: React.FC<SubscribersClientViewProps> = ({
  initialSubscribers,
  currentPage,
  totalPages,
  totalCount,
  currentSearch,
  currentStatus,
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [subList] = useState<Subscriber[]>(initialSubscribers);
  const [subscriberToDelete, setSubscriberToDelete] = useState<Subscriber | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [searchVal, setSearchVal] = useState(currentSearch);

  // Sync params to router
  const updateQuery = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.set('page', '1'); // Reset pagination
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateQuery('search', searchVal);
  };

  const handleResendVerify = async (sub: Subscriber) => {
    setToastMessage(null);
    setDeleteError(null);
    try {
      const res = await resendVerificationAction(sub.id);
      if (res.success) {
        setToastMessage(`Verification link resent successfully to ${sub.email}.`);
      } else {
        setDeleteError(res.error);
      }
    } catch (err) {
      setDeleteError('Failed to resend verification.');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!subscriberToDelete) return;
    setIsDeleting(true);
    setDeleteError(null);
    setToastMessage(null);

    try {
      const res = await deleteSubscriberAction(subscriberToDelete.id);
      if (res.success) {
        setSubscriberToDelete(null);
        router.refresh();
        setTimeout(() => window.location.reload(), 150);
      } else {
        setDeleteError(res.error);
      }
    } catch (err) {
      setDeleteError('An unexpected error occurred while deleting.');
    } finally {
      setIsDeleting(false);
    }
  };

  const columns = [
    {
      header: 'Subscriber Email',
      accessor: (item: Subscriber) => (
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 bg-zinc-50 dark:bg-zinc-900 rounded-lg text-zinc-400">
            <Mail className="h-4 w-4" />
          </div>
          <span className="font-semibold text-zinc-900 dark:text-zinc-150">{item.email}</span>
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: (item: Subscriber) => {
        let badgeColor = 'bg-zinc-100 text-zinc-650';
        if (item.status === 'VERIFIED')
          badgeColor = 'bg-emerald-500/10 text-emerald-650 dark:text-emerald-450';
        else if (item.status === 'PENDING')
          badgeColor = 'bg-blue-500/10 text-blue-650 dark:text-blue-450';
        else if (item.status === 'UNSUBSCRIBED')
          badgeColor = 'bg-red-500/10 text-red-650 dark:text-red-450';

        return (
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${badgeColor}`}
          >
            {item.status}
          </span>
        );
      },
    },
    {
      header: 'Registered Date',
      accessor: (item: Subscriber) => (
        <span className="text-xs text-zinc-400 dark:text-zinc-500 font-mono">
          {new Date(item.createdAt).toLocaleString(undefined, { dateStyle: 'short' })}
        </span>
      ),
    },
    {
      header: 'Actions',
      className: 'text-right',
      accessor: (item: Subscriber) => (
        <div className="flex items-center justify-end gap-2.5">
          {item.status === 'PENDING' && (
            <button
              onClick={() => handleResendVerify(item)}
              className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-zinc-50 rounded-lg text-xs font-semibold border border-zinc-200 dark:border-zinc-800 transition"
              title="Resend verification email"
            >
              <RotateCw className="h-3.5 w-3.5" />
              Resend Verify
            </button>
          )}
          <button
            onClick={() => setSubscriberToDelete(item)}
            className="p-1.5 hover:bg-red-500/10 text-zinc-400 hover:text-red-500 rounded-lg transition"
            title="Delete subscriber"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Filtering & Search Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 rounded-xl shadow-sm">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <input
            type="search"
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            placeholder="Search subscriber email..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-zinc-250 dark:border-zinc-800 rounded-lg bg-zinc-50/50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-zinc-850 dark:text-zinc-100"
          />
        </form>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-zinc-400" />
          <select
            value={currentStatus}
            onChange={(e) => updateQuery('status', e.target.value)}
            className="px-3.5 py-2 text-xs border border-zinc-250 dark:border-zinc-800 rounded-lg bg-zinc-50/50 dark:bg-zinc-950 text-zinc-850 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">All Statuses</option>
            <option value="VERIFIED">Verified Only</option>
            <option value="PENDING">Pending Only</option>
            <option value="UNSUBSCRIBED">Unsubscribed Only</option>
          </select>
        </div>
      </div>

      {/* Success/Error Callout Banner */}
      {toastMessage && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-450 text-xs font-semibold rounded-lg flex items-center gap-2">
          <CheckCircle className="h-4 w-4 flex-shrink-0" />
          {toastMessage}
        </div>
      )}

      {deleteError && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-650 dark:text-red-400 text-xs font-semibold rounded-lg flex items-center gap-2">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          {deleteError}
        </div>
      )}

      {/* 2. Data Grid */}
      <DataTable
        data={subList}
        columns={columns}
        emptyMessage="No alert subscribers found matching parameters."
      />

      {/* 3. Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-zinc-100 dark:border-zinc-900 pt-4">
          <span className="text-xs text-zinc-400 select-none">
            Showing page {currentPage} of {totalPages} ({totalCount} total)
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                const params = new URLSearchParams(searchParams.toString());
                params.set('page', String(currentPage - 1));
                router.push(`${pathname}?${params.toString()}`);
              }}
              disabled={currentPage <= 1}
              className="px-3 py-1.5 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs font-semibold text-zinc-700 dark:text-zinc-300 disabled:opacity-50 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition"
            >
              Previous
            </button>
            <button
              onClick={() => {
                const params = new URLSearchParams(searchParams.toString());
                params.set('page', String(currentPage + 1));
                router.push(`${pathname}?${params.toString()}`);
              }}
              disabled={currentPage >= totalPages}
              className="px-3 py-1.5 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs font-semibold text-zinc-700 dark:text-zinc-300 disabled:opacity-50 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Confirm unsubscribe/delete dialog */}
      <ConfirmDialog
        isOpen={subscriberToDelete !== null}
        title="Remove Subscription Alert"
        message={`Are you sure you want to remove the subscription for "${subscriberToDelete?.email}"? They will no longer receive any alert notifications.`}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setSubscriberToDelete(null)}
        isLoading={isDeleting}
      />
    </div>
  );
};
