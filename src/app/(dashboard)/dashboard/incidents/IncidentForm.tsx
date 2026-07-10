'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Service } from '@prisma/client';
import { createIncidentAction } from '../../../../features/admin/actions/incidents.actions';

const incidentFormSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  status: z.enum(['INVESTIGATING', 'IDENTIFIED', 'MONITORING', 'RESOLVED']),
  severity: z.enum(['MINOR', 'MAJOR', 'CRITICAL']),
  updateMessage: z.string().min(1, 'Initial update message is required').max(1000),
  affectedServiceIds: z
    .array(z.string().uuid())
    .min(1, 'At least one affected service is required'),
});

type IncidentFormValues = z.infer<typeof incidentFormSchema>;

interface IncidentFormProps {
  services: Service[];
  onSuccess: () => void;
  onCancel: () => void;
}

export const IncidentForm: React.FC<IncidentFormProps> = ({ services, onSuccess, onCancel }) => {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<IncidentFormValues>({
    resolver: zodResolver(incidentFormSchema),
    defaultValues: {
      title: '',
      status: 'INVESTIGATING',
      severity: 'MINOR',
      updateMessage: '',
      affectedServiceIds: [],
    },
  });

  const selectedServiceIds = watch('affectedServiceIds') || [];

  const handleCheckboxChange = (serviceId: string, checked: boolean) => {
    if (checked) {
      setValue('affectedServiceIds', [...selectedServiceIds, serviceId], { shouldValidate: true });
    } else {
      setValue(
        'affectedServiceIds',
        selectedServiceIds.filter((id) => id !== serviceId),
        { shouldValidate: true }
      );
    }
  };

  const onSubmit = async (values: IncidentFormValues) => {
    setIsLoading(true);
    setError(null);

    try {
      const res = await createIncidentAction(values);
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
        Declare New System Incident
      </h3>

      {error && (
        <div className="p-3 bg-red-500/10 text-red-650 dark:text-red-400 text-xs font-semibold rounded-lg border border-red-500/20">
          {error}
        </div>
      )}

      {/* Title */}
      <div className="space-y-1">
        <label htmlFor="title-input" className="text-xs font-semibold text-zinc-500">
          Incident Title <span className="text-red-500">*</span>
        </label>
        <input
          id="title-input"
          {...register('title')}
          className="w-full px-3.5 py-2 text-xs border border-zinc-250 dark:border-zinc-800 rounded-lg bg-zinc-50/50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-zinc-800 dark:text-zinc-100"
          placeholder="e.g. Postgres Connection Timeout, API Latency Spike"
          disabled={isLoading}
        />
        {errors.title && (
          <p className="text-[10px] font-semibold text-red-550 dark:text-red-400">
            {errors.title.message}
          </p>
        )}
      </div>

      {/* Severity */}
      <div className="space-y-1">
        <label htmlFor="severity-select" className="text-xs font-semibold text-zinc-500">
          Outage Severity
        </label>
        <select
          id="severity-select"
          {...register('severity')}
          className="w-full px-3.5 py-2 text-xs border border-zinc-250 dark:border-zinc-800 rounded-lg bg-zinc-50/50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-zinc-800 dark:text-zinc-100"
          disabled={isLoading}
        >
          <option value="MINOR">Minor Degradation</option>
          <option value="MAJOR">Major Outage</option>
          <option value="CRITICAL">Critical System Outage</option>
        </select>
        {errors.severity && (
          <p className="text-[10px] font-semibold text-red-550 dark:text-red-400">
            {errors.severity.message}
          </p>
        )}
      </div>

      {/* Status */}
      <div className="space-y-1">
        <label htmlFor="status-select" className="text-xs font-semibold text-zinc-500">
          Initial Investigation Status
        </label>
        <select
          id="status-select"
          {...register('status')}
          className="w-full px-3.5 py-2 text-xs border border-zinc-250 dark:border-zinc-800 rounded-lg bg-zinc-50/50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-zinc-800 dark:text-zinc-100"
          disabled={isLoading}
        >
          <option value="INVESTIGATING">Investigating</option>
          <option value="IDENTIFIED">Identified</option>
          <option value="MONITORING">Monitoring</option>
        </select>
        {errors.status && (
          <p className="text-[10px] font-semibold text-red-550 dark:text-red-400">
            {errors.status.message}
          </p>
        )}
      </div>

      {/* Affected Services Checkboxes */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-zinc-500">
          Select Affected System Channels <span className="text-red-500">*</span>
        </label>
        <div className="border border-zinc-200 dark:border-zinc-800 rounded-lg p-3 max-h-40 overflow-y-auto bg-zinc-50/20 dark:bg-zinc-950/20 space-y-2">
          {services.map((svc) => (
            <div key={svc.id} className="flex items-center gap-2.5">
              <input
                id={`check-${svc.id}`}
                type="checkbox"
                checked={selectedServiceIds.includes(svc.id)}
                onChange={(e) => handleCheckboxChange(svc.id, e.target.checked)}
                className="rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500 h-3.5 w-3.5"
                disabled={isLoading}
              />
              <label
                htmlFor={`check-${svc.id}`}
                className="text-xs text-zinc-700 dark:text-zinc-350 select-none cursor-pointer"
              >
                {svc.name}
              </label>
            </div>
          ))}
        </div>
        {errors.affectedServiceIds && (
          <p className="text-[10px] font-semibold text-red-550 dark:text-red-400">
            {errors.affectedServiceIds.message}
          </p>
        )}
      </div>

      {/* Initial Update Message */}
      <div className="space-y-1">
        <label htmlFor="updateMessage-textarea" className="text-xs font-semibold text-zinc-500">
          Initial Update Message <span className="text-red-500">*</span>
        </label>
        <textarea
          id="updateMessage-textarea"
          {...register('updateMessage')}
          rows={3}
          className="w-full px-3.5 py-2 text-xs border border-zinc-250 dark:border-zinc-800 rounded-lg bg-zinc-50/50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-zinc-800 dark:text-zinc-100"
          placeholder="e.g. We are currently investigating reports of network timeouts..."
          disabled={isLoading}
        />
        {errors.updateMessage && (
          <p className="text-[10px] font-semibold text-red-550 dark:text-red-400">
            {errors.updateMessage.message}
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
          {isLoading ? 'Saving...' : 'Declare Incident'}
        </button>
      </div>
    </form>
  );
};
