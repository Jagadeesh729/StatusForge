'use client';

import React, { useState } from 'react';
import { Incident, IncidentUpdate, IncidentAffectedService, Service } from '@prisma/client';
import { useRouter } from 'next/navigation';
import { DataTable } from '../../../../components/ui/DataTable';
import { IncidentForm } from './IncidentForm';
import {
  addIncidentUpdateAction,
  resolveIncidentAction,
} from '../../../../features/admin/actions/incidents.actions';
import { Plus, CheckCircle, MessageSquare, AlertTriangle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

type IncidentWithRelations = Incident & {
  updates: IncidentUpdate[];
  affectedServices: (IncidentAffectedService & { service: Service })[];
};

interface IncidentsClientViewProps {
  initialIncidents: IncidentWithRelations[];
  services: Service[];
}

const updateSchema = z.object({
  status: z.enum(['INVESTIGATING', 'IDENTIFIED', 'MONITORING', 'RESOLVED']),
  message: z.string().min(1, 'Message is required').max(1000),
});

const resolveSchema = z.object({
  message: z.string().min(1, 'Resolution message is required').max(1000),
});

export const IncidentsClientView: React.FC<IncidentsClientViewProps> = ({
  initialIncidents,
  services,
}) => {
  const router = useRouter();
  const [isAddingIncident, setIsAddingIncident] = useState(false);
  const [activeUpdateIncident, setActiveUpdateIncident] = useState<IncidentWithRelations | null>(
    null
  );
  const [activeResolveIncident, setActiveResolveIncident] = useState<IncidentWithRelations | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Forms
  const {
    register: registerUpdate,
    handleSubmit: handleUpdateSubmit,
    reset: resetUpdate,
  } = useForm({
    resolver: zodResolver(updateSchema),
    defaultValues: { status: 'INVESTIGATING', message: '' },
  });

  const {
    register: registerResolve,
    handleSubmit: handleResolveSubmit,
    reset: resetResolve,
  } = useForm({
    resolver: zodResolver(resolveSchema),
    defaultValues: { message: '' },
  });

  const handleFormSuccess = () => {
    setIsAddingIncident(false);
    router.refresh();
    setTimeout(() => window.location.reload(), 150);
  };

  const handleAddUpdate = async (values: any) => {
    if (!activeUpdateIncident) return;
    setIsLoading(true);
    setError(null);

    try {
      const res = await addIncidentUpdateAction(activeUpdateIncident.id, values);
      if (res.success) {
        setActiveUpdateIncident(null);
        resetUpdate();
        router.refresh();
        setTimeout(() => window.location.reload(), 150);
      } else {
        setError(res.error);
      }
    } catch (err) {
      setError('An unexpected error occurred while adding the timeline update.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResolve = async (values: any) => {
    if (!activeResolveIncident) return;
    setIsLoading(true);
    setError(null);

    try {
      // Concurrency control: pass original updatedAt timestamp
      const res = await resolveIncidentAction(activeResolveIncident.id, {
        message: values.message,
        updatedAt: activeResolveIncident.updatedAt.toISOString(),
      });
      if (res.success) {
        setActiveResolveIncident(null);
        resetResolve();
        router.refresh();
        setTimeout(() => window.location.reload(), 150);
      } else {
        setError(res.error);
      }
    } catch (err) {
      setError('An unexpected error occurred while resolving the incident.');
    } finally {
      setIsLoading(false);
    }
  };

  const columns = [
    {
      header: 'Incident Title',
      accessor: (item: IncidentWithRelations) => (
        <div className="font-semibold text-zinc-950 dark:text-zinc-150">
          {item.title}
          <div className="text-[10px] text-zinc-400 font-normal leading-normal mt-0.5 max-w-sm truncate">
            Latest update: {item.updates[0]?.message || '—'}
          </div>
        </div>
      ),
    },
    {
      header: 'Severity',
      accessor: (item: IncidentWithRelations) => {
        let color = 'text-zinc-500 bg-zinc-500/10';
        if (item.severity === 'MINOR') color = 'text-amber-600 bg-amber-500/10';
        else if (item.severity === 'MAJOR') color = 'text-orange-600 bg-orange-500/10';
        else if (item.severity === 'CRITICAL') color = 'text-red-600 bg-red-500/10';
        return (
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${color}`}
          >
            {item.severity}
          </span>
        );
      },
    },
    {
      header: 'Status',
      accessor: (item: IncidentWithRelations) => {
        let color = 'bg-zinc-150 text-zinc-650';
        if (item.status === 'INVESTIGATING')
          color = 'bg-blue-500/10 text-blue-650 dark:text-blue-450';
        else if (item.status === 'IDENTIFIED')
          color = 'bg-amber-500/10 text-amber-650 dark:text-amber-450';
        else if (item.status === 'MONITORING')
          color = 'bg-purple-500/10 text-purple-650 dark:text-purple-450';
        else if (item.status === 'RESOLVED')
          color = 'bg-emerald-500/10 text-emerald-650 dark:text-emerald-450';
        return (
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${color}`}
          >
            {item.status}
          </span>
        );
      },
    },
    {
      header: 'Affected Systems',
      accessor: (item: IncidentWithRelations) => (
        <span className="text-xs text-zinc-500 dark:text-zinc-400 max-w-xs truncate block">
          {item.affectedServices.map((as) => as.service.name).join(', ') || 'None'}
        </span>
      ),
    },
    {
      header: 'Actions',
      className: 'text-right',
      accessor: (item: IncidentWithRelations) => {
        const isResolved = item.status === 'RESOLVED';
        return (
          <div className="flex items-center justify-end gap-2">
            {!isResolved && (
              <>
                <button
                  onClick={() => {
                    setError(null);
                    setActiveUpdateIncident(item);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 rounded-lg text-xs font-semibold border border-zinc-200 dark:border-zinc-800 transition"
                  title="Add timeline update"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Update
                </button>
                <button
                  onClick={() => {
                    setError(null);
                    setActiveResolveIncident(item);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow-sm transition"
                  title="Mark as resolved"
                >
                  <CheckCircle className="h-3.5 w-3.5" />
                  Resolve
                </button>
              </>
            )}
            {isResolved && (
              <span className="text-xs text-zinc-400 dark:text-zinc-500 font-medium">Archived</span>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Declare Action Header */}
      {!isAddingIncident && (
        <div className="flex justify-end">
          <button
            onClick={() => setIsAddingIncident(true)}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow-md transition"
          >
            <Plus className="h-4 w-4" />
            Declare Incident
          </button>
        </div>
      )}

      {/* Forms/Table */}
      {isAddingIncident ? (
        <div className="animate-in fade-in slide-in-from-bottom-2 duration-200">
          <IncidentForm
            services={services}
            onSuccess={handleFormSuccess}
            onCancel={() => setIsAddingIncident(false)}
          />
        </div>
      ) : (
        <DataTable
          data={initialIncidents}
          columns={columns}
          emptyMessage="No incidents declared yet."
        />
      )}

      {/* 1. Add Timeline Update Modal */}
      {activeUpdateIncident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <form
            onSubmit={handleUpdateSubmit(handleAddUpdate)}
            className="w-full max-w-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 rounded-xl shadow-2xl flex flex-col gap-4"
          >
            <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-50 pb-2 border-b border-zinc-100 dark:border-zinc-800">
              Publish Incident Timeline Update
            </h3>

            {error && (
              <div className="p-3 bg-red-500/10 text-red-655 text-xs font-semibold rounded-lg border border-red-500/20">
                {error}
              </div>
            )}

            <div className="space-y-1">
              <label htmlFor="update-status-select" className="text-xs font-semibold text-zinc-500">
                New Alert Status
              </label>
              <select
                id="update-status-select"
                {...registerUpdate('status')}
                className="w-full px-3 py-2 text-xs border border-zinc-250 dark:border-zinc-800 rounded-lg bg-zinc-50/50 dark:bg-zinc-950 text-zinc-850 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="INVESTIGATING">Investigating</option>
                <option value="IDENTIFIED">Identified</option>
                <option value="MONITORING">Monitoring</option>
                <option value="RESOLVED">Resolved</option>
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="update-message-textarea"
                className="text-xs font-semibold text-zinc-500"
              >
                Timeline Message
              </label>
              <textarea
                id="update-message-textarea"
                {...registerUpdate('message')}
                rows={4}
                className="w-full px-3 py-2 text-xs border border-zinc-250 dark:border-zinc-800 rounded-lg bg-zinc-50/50 dark:bg-zinc-950 text-zinc-850 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="Detail current diagnostic investigations, fixes, or expected resolution ETA..."
              />
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-zinc-100 dark:border-zinc-800 pt-4 mt-2">
              <button
                type="button"
                onClick={() => {
                  setActiveUpdateIncident(null);
                  resetUpdate();
                }}
                className="px-4 py-2 border border-zinc-200 dark:border-zinc-800 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-900 text-xs font-semibold text-zinc-700 dark:text-zinc-355 transition"
                disabled={isLoading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow-md transition"
                disabled={isLoading}
              >
                {isLoading ? 'Publishing...' : 'Publish Update'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 2. Resolve Incident Modal */}
      {activeResolveIncident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <form
            onSubmit={handleResolveSubmit(handleResolve)}
            className="w-full max-w-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 rounded-xl shadow-2xl flex flex-col gap-4"
          >
            <div className="flex items-start gap-4">
              <div className="p-2 bg-emerald-500/10 text-emerald-600 rounded-full flex-shrink-0">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-50">
                  Resolve Incident Outage
                </h3>
                <p className="text-[11px] text-zinc-400">
                  Resolving will automatically restore all associated affected systems to
                  operational status.
                </p>
              </div>
            </div>

            {error && (
              <div className="p-3 bg-red-500/10 text-red-655 text-xs font-semibold rounded-lg border border-red-500/20">
                {error}
              </div>
            )}

            <div className="space-y-1">
              <label
                htmlFor="resolve-message-textarea"
                className="text-xs font-semibold text-zinc-500"
              >
                Resolution timeline message
              </label>
              <textarea
                id="resolve-message-textarea"
                {...registerResolve('message')}
                rows={4}
                className="w-full px-3 py-2 text-xs border border-zinc-250 dark:border-zinc-800 rounded-lg bg-zinc-50/50 dark:bg-zinc-950 text-zinc-850 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="Detail what resolved the outage e.g. We have restored primary DNS mappings..."
              />
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-zinc-100 dark:border-zinc-800 pt-4 mt-2">
              <button
                type="button"
                onClick={() => {
                  setActiveResolveIncident(null);
                  resetResolve();
                }}
                className="px-4 py-2 border border-zinc-200 dark:border-zinc-800 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-900 text-xs font-semibold text-zinc-700 dark:text-zinc-355 transition"
                disabled={isLoading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow-md transition"
                disabled={isLoading}
              >
                {isLoading ? 'Resolving...' : 'Confirm Resolve'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
