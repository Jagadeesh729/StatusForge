'use client';

import React, { useState } from 'react';
import { Service } from '@prisma/client';
import { useRouter } from 'next/navigation';
import { DataTable } from '../../../../components/ui/DataTable';
import { ConfirmDialog } from '../../../../components/ui/ConfirmDialog';
import { ServiceForm } from './ServiceForm';
import { deleteServiceAction } from '../../../../features/admin/actions/services.actions';
import { Edit2, Trash2, Plus, AlertCircle } from 'lucide-react';

interface ServicesClientViewProps {
  initialServices: Service[];
}

export const ServicesClientView: React.FC<ServicesClientViewProps> = ({ initialServices }) => {
  const router = useRouter();
  const [services] = useState<Service[]>(initialServices);
  const [activeFormService, setActiveFormService] = useState<Service | null | undefined>(undefined);
  const [serviceToDelete, setServiceToDelete] = useState<Service | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleFormSuccess = () => {
    setActiveFormService(undefined);
    router.refresh();
    // Quick delay to pull server refresh before closing state triggers
    setTimeout(() => window.location.reload(), 150);
  };

  const handleDeleteConfirm = async () => {
    if (!serviceToDelete) return;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      const res = await deleteServiceAction(serviceToDelete.id);
      if (res.success) {
        setServiceToDelete(null);
        router.refresh();
        setTimeout(() => window.location.reload(), 150);
      } else {
        setDeleteError(res.error);
      }
    } catch (err) {
      setDeleteError('An unexpected system error occurred while deleting.');
    } finally {
      setIsDeleting(false);
    }
  };

  const columns = [
    {
      header: 'Service Name',
      accessor: (item: Service) => (
        <div className="font-semibold text-zinc-950 dark:text-zinc-150">
          {item.name}
          {item.description && (
            <p className="text-[10px] font-normal text-zinc-400 dark:text-zinc-500 leading-normal mt-0.5">
              {item.description}
            </p>
          )}
        </div>
      ),
    },
    {
      header: 'Group',
      accessor: (item: Service) => (
        <span className="text-xs text-zinc-500 dark:text-zinc-400">{item.groupName || '—'}</span>
      ),
    },
    {
      header: 'Status',
      accessor: (item: Service) => {
        let badgeColor = 'bg-zinc-100 text-zinc-650 dark:bg-zinc-900/50 dark:text-zinc-400';
        if (item.status === 'OPERATIONAL')
          badgeColor = 'bg-emerald-500/10 text-emerald-650 dark:text-emerald-450';
        else if (item.status === 'DEGRADED')
          badgeColor = 'bg-amber-500/10 text-amber-650 dark:text-amber-450';
        else if (item.status === 'PARTIAL_OUTAGE')
          badgeColor = 'bg-orange-500/10 text-orange-650 dark:text-orange-450';
        else if (item.status === 'MAJOR_OUTAGE')
          badgeColor = 'bg-red-500/10 text-red-650 dark:text-red-450';

        return (
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${badgeColor}`}
          >
            {item.status.replace('_', ' ')}
          </span>
        );
      },
    },
    {
      header: 'Last Updated',
      accessor: (item: Service) => (
        <span className="text-xs text-zinc-400 dark:text-zinc-500 font-mono">
          {new Date(item.updatedAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      header: 'Actions',
      className: 'text-right',
      accessor: (item: Service) => (
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={() => setActiveFormService(item)}
            className="p-1 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 rounded-lg transition"
            title="Edit Service"
          >
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            onClick={() => {
              setDeleteError(null);
              setServiceToDelete(item);
            }}
            className="p-1 hover:bg-red-500/10 text-zinc-400 hover:text-red-500 rounded-lg transition"
            title="Delete Service"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Action Toolbar */}
      {activeFormService === undefined && (
        <div className="flex justify-end">
          <button
            onClick={() => setActiveFormService(null)}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow-md transition"
          >
            <Plus className="h-4 w-4" />
            Add Service
          </button>
        </div>
      )}

      {/* Delete error callout */}
      {deleteError && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-650 dark:text-red-400 text-xs font-semibold rounded-lg flex items-center gap-2.5">
          <AlertCircle className="h-5 w-5 flex-shrink-0" />
          {deleteError}
        </div>
      )}

      {/* Conditional Forms or DataTable */}
      {activeFormService !== undefined ? (
        <div className="animate-in fade-in slide-in-from-bottom-2 duration-200">
          <ServiceForm
            service={activeFormService || undefined}
            onSuccess={handleFormSuccess}
            onCancel={() => setActiveFormService(undefined)}
          />
        </div>
      ) : (
        <DataTable
          data={services}
          columns={columns}
          emptyMessage="No system services registered yet."
        />
      )}

      {/* Delete dialog */}
      <ConfirmDialog
        isOpen={serviceToDelete !== null}
        title="Confirm Service Deletion"
        message={`Are you sure you want to delete the service "${serviceToDelete?.name}"? This operation performs a soft delete and will affect related metrics mappings.`}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setServiceToDelete(null)}
        isLoading={isDeleting}
      />
    </div>
  );
};
