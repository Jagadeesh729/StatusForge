'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Service } from '@prisma/client';
import {
  createServiceAction,
  updateServiceAction,
} from '../../../../features/admin/actions/services.actions';

const serviceFormSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name must be under 100 characters'),
  description: z
    .string()
    .max(500, 'Description must be under 500 characters')
    .optional()
    .or(z.literal('')),
  status: z.enum(['OPERATIONAL', 'DEGRADED', 'PARTIAL_OUTAGE', 'MAJOR_OUTAGE']),
  groupName: z
    .string()
    .max(100, 'Group Name must be under 100 characters')
    .optional()
    .or(z.literal('')),
});

type ServiceFormValues = z.infer<typeof serviceFormSchema>;

interface ServiceFormProps {
  service?: Service; // Provided on edit
  onSuccess: () => void;
  onCancel: () => void;
}

export const ServiceForm: React.FC<ServiceFormProps> = ({ service, onSuccess, onCancel }) => {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: {
      name: service?.name || '',
      description: service?.description || '',
      status: service?.status || 'OPERATIONAL',
      groupName: service?.groupName || '',
    },
  });

  const onSubmit = async (values: ServiceFormValues) => {
    setIsLoading(true);
    setError(null);

    // Format optional values
    const payload = {
      ...values,
      description: values.description || undefined,
      groupName: values.groupName || undefined,
    };

    try {
      let res;
      if (service) {
        // Concurrency OCC validation: pass the loaded updatedAt value
        res = await updateServiceAction(service.id, {
          ...payload,
          updatedAt: service.updatedAt.toISOString(),
        });
      } else {
        res = await createServiceAction(payload);
      }

      if (res.success) {
        onSuccess();
      } else {
        setError(res.error);
      }
    } catch (err: any) {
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
        {service ? 'Edit Service Properties' : 'Register New Service'}
      </h3>

      {error && (
        <div className="p-3 bg-red-500/10 text-red-650 dark:text-red-400 text-xs font-semibold rounded-lg border border-red-500/20">
          {error}
        </div>
      )}

      {/* 1. Name */}
      <div className="space-y-1">
        <label htmlFor="name-input" className="text-xs font-semibold text-zinc-500">
          Service Name <span className="text-red-500">*</span>
        </label>
        <input
          id="name-input"
          {...register('name')}
          className="w-full px-3.5 py-2 text-xs border border-zinc-250 dark:border-zinc-800 rounded-lg bg-zinc-50/50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-zinc-800 dark:text-zinc-100"
          placeholder="e.g. API Gateway, Database Cluster"
          disabled={isLoading}
        />
        {errors.name && (
          <p className="text-[10px] font-semibold text-red-550 dark:text-red-400">
            {errors.name.message}
          </p>
        )}
      </div>

      {/* 2. Description */}
      <div className="space-y-1">
        <label htmlFor="description-input" className="text-xs font-semibold text-zinc-500">
          Description
        </label>
        <textarea
          id="description-input"
          {...register('description')}
          rows={3}
          className="w-full px-3.5 py-2 text-xs border border-zinc-250 dark:border-zinc-800 rounded-lg bg-zinc-50/50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-zinc-800 dark:text-zinc-100"
          placeholder="Describe service dependencies and system functions..."
          disabled={isLoading}
        />
        {errors.description && (
          <p className="text-[10px] font-semibold text-red-550 dark:text-red-400">
            {errors.description.message}
          </p>
        )}
      </div>

      {/* 3. Group Name */}
      <div className="space-y-1">
        <label htmlFor="groupName-input" className="text-xs font-semibold text-zinc-500">
          Group Name
        </label>
        <input
          id="groupName-input"
          {...register('groupName')}
          className="w-full px-3.5 py-2 text-xs border border-zinc-250 dark:border-zinc-800 rounded-lg bg-zinc-50/50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-zinc-800 dark:text-zinc-100"
          placeholder="e.g. Core Infrastructure, Web Services"
          disabled={isLoading}
        />
        {errors.groupName && (
          <p className="text-[10px] font-semibold text-red-550 dark:text-red-400">
            {errors.groupName.message}
          </p>
        )}
      </div>

      {/* 4. Status */}
      <div className="space-y-1">
        <label htmlFor="status-select" className="text-xs font-semibold text-zinc-500">
          Current State Status
        </label>
        <select
          id="status-select"
          {...register('status')}
          className="w-full px-3.5 py-2 text-xs border border-zinc-250 dark:border-zinc-800 rounded-lg bg-zinc-50/50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-zinc-800 dark:text-zinc-100"
          disabled={isLoading}
        >
          <option value="OPERATIONAL">Operational</option>
          <option value="DEGRADED">Degraded Performance</option>
          <option value="PARTIAL_OUTAGE">Partial Outage</option>
          <option value="MAJOR_OUTAGE">Major Outage</option>
        </select>
        {errors.status && (
          <p className="text-[10px] font-semibold text-red-550 dark:text-red-400">
            {errors.status.message}
          </p>
        )}
      </div>

      {/* Action buttons */}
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
          {isLoading ? 'Saving...' : service ? 'Update' : 'Register'}
        </button>
      </div>
    </form>
  );
};
