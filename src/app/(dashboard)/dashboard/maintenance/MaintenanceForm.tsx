'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Maintenance } from '@prisma/client';
import {
  createMaintenanceAction,
  updateMaintenanceAction,
} from '../../../../features/admin/actions/maintenance.actions';

const maintenanceFormSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  description: z.string().max(1000).optional().or(z.literal('')),
  scheduledStart: z.string().min(1, 'Scheduled start date is required'),
  scheduledEnd: z.string().min(1, 'Scheduled end date is required'),
});

type MaintenanceFormValues = z.infer<typeof maintenanceFormSchema>;

interface MaintenanceFormProps {
  maintenance?: Maintenance;
  onSuccess: () => void;
  onCancel: () => void;
}

export const MaintenanceForm: React.FC<MaintenanceFormProps> = ({
  maintenance,
  onSuccess,
  onCancel,
}) => {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Helper to format Date for datetime-local input (YYYY-MM-DDThh:mm)
  const formatDateForInput = (date?: Date) => {
    if (!date) return '';
    const d = new Date(date);
    const pad = (num: number) => num.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<MaintenanceFormValues>({
    resolver: zodResolver(maintenanceFormSchema),
    defaultValues: {
      title: maintenance?.title || '',
      description: maintenance?.description || '',
      scheduledStart: formatDateForInput(maintenance?.scheduledStart),
      scheduledEnd: formatDateForInput(maintenance?.scheduledEnd),
    },
  });

  const onSubmit = async (values: MaintenanceFormValues) => {
    setIsLoading(true);
    setError(null);

    const payload = {
      title: values.title,
      description: values.description || undefined,
      scheduledStart: new Date(values.scheduledStart).toISOString(),
      scheduledEnd: new Date(values.scheduledEnd).toISOString(),
    };

    try {
      let res;
      if (maintenance) {
        res = await updateMaintenanceAction(maintenance.id, {
          ...payload,
          updatedAt: maintenance.updatedAt.toISOString(),
        });
      } else {
        res = await createMaintenanceAction(payload);
      }

      if (res.success) {
        onSuccess();
      } else {
        setError(res.error);
      }
    } catch (err) {
      setError('An unexpected system error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-4 max-w-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-xl shadow-sm"
    >
      <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-50 border-b border-zinc-100 dark:border-zinc-850 pb-3">
        {maintenance ? 'Edit Scheduled Maintenance' : 'Schedule System Maintenance'}
      </h3>

      {error && (
        <div className="p-3 bg-red-500/10 text-red-655 text-xs font-semibold rounded-lg border border-red-500/20">
          {error}
        </div>
      )}

      {/* Title */}
      <div className="space-y-1">
        <label htmlFor="maintenance-title" className="text-xs font-semibold text-zinc-500">
          Maintenance Title <span className="text-red-500">*</span>
        </label>
        <input
          id="maintenance-title"
          {...register('title')}
          className="w-full px-3.5 py-2 text-xs border border-zinc-250 dark:border-zinc-800 rounded-lg bg-zinc-50/50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-zinc-800 dark:text-zinc-100"
          placeholder="e.g. Database OS Upgrades, Router Firmware Updates"
          disabled={isLoading}
        />
        {errors.title && (
          <p className="text-[10px] font-semibold text-red-555 dark:text-red-400">
            {errors.title.message}
          </p>
        )}
      </div>

      {/* Description */}
      <div className="space-y-1">
        <label htmlFor="maintenance-description" className="text-xs font-semibold text-zinc-500">
          Description
        </label>
        <textarea
          id="maintenance-description"
          {...register('description')}
          rows={3}
          className="w-full px-3.5 py-2 text-xs border border-zinc-250 dark:border-zinc-800 rounded-lg bg-zinc-50/50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-zinc-800 dark:text-zinc-100"
          placeholder="Describe scheduled downtime windows, potential service disruptions..."
          disabled={isLoading}
        />
        {errors.description && (
          <p className="text-[10px] font-semibold text-red-555 dark:text-red-400">
            {errors.description.message}
          </p>
        )}
      </div>

      {/* Date ranges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Scheduled Start */}
        <div className="space-y-1">
          <label htmlFor="maintenance-start" className="text-xs font-semibold text-zinc-500">
            Scheduled Start Date & Time <span className="text-red-500">*</span>
          </label>
          <input
            id="maintenance-start"
            type="datetime-local"
            {...register('scheduledStart')}
            className="w-full px-3.5 py-2 text-xs border border-zinc-250 dark:border-zinc-800 rounded-lg bg-zinc-50/50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-zinc-800 dark:text-zinc-100"
            disabled={isLoading}
          />
          {errors.scheduledStart && (
            <p className="text-[10px] font-semibold text-red-555 dark:text-red-400">
              {errors.scheduledStart.message}
            </p>
          )}
        </div>

        {/* Scheduled End */}
        <div className="space-y-1">
          <label htmlFor="maintenance-end" className="text-xs font-semibold text-zinc-500">
            Scheduled End Date & Time <span className="text-red-500">*</span>
          </label>
          <input
            id="maintenance-end"
            type="datetime-local"
            {...register('scheduledEnd')}
            className="w-full px-3.5 py-2 text-xs border border-zinc-250 dark:border-zinc-800 rounded-lg bg-zinc-50/50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-zinc-800 dark:text-zinc-100"
            disabled={isLoading}
          />
          {errors.scheduledEnd && (
            <p className="text-[10px] font-semibold text-red-555 dark:text-red-400">
              {errors.scheduledEnd.message}
            </p>
          )}
        </div>
      </div>

      {/* Buttons */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-100 dark:border-zinc-850">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 border border-zinc-200 dark:border-zinc-800 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-900 text-xs font-semibold text-zinc-700 dark:text-zinc-300 transition"
          disabled={isLoading}
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow-md transition"
          disabled={isLoading}
        >
          {isLoading ? 'Saving...' : maintenance ? 'Update Schedule' : 'Schedule'}
        </button>
      </div>
    </form>
  );
};
