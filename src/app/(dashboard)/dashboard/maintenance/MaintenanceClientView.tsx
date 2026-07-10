'use client';

import React, { useState } from 'react';
import { Maintenance } from '@prisma/client';
import { useRouter } from 'next/navigation';
import { DataTable } from '../../../../components/ui/DataTable';
import { ConfirmDialog } from '../../../../components/ui/ConfirmDialog';
import { MaintenanceForm } from './MaintenanceForm';
import { deleteMaintenanceAction } from '../../../../features/admin/actions/maintenance.actions';
import { Edit2, Trash2, Plus, AlertCircle } from 'lucide-react';

interface MaintenanceClientViewProps {
  initialMaintenance: Maintenance[];
}

export const MaintenanceClientView: React.FC<MaintenanceClientViewProps> = ({
  initialMaintenance,
}) => {
  const router = useRouter();
  const [maintenanceList] = useState<Maintenance[]>(initialMaintenance);
  const [activeFormMaintenance, setActiveFormMaintenance] = useState<
    Maintenance | null | undefined
  >(undefined);
  const [maintenanceToDelete, setMaintenanceToDelete] = useState<Maintenance | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleFormSuccess = () => {
    setActiveFormMaintenance(undefined);
    router.refresh();
    setTimeout(() => window.location.reload(), 150);
  };

  const handleDeleteConfirm = async () => {
    if (!maintenanceToDelete) return;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      const res = await deleteMaintenanceAction(maintenanceToDelete.id);
      if (res.success) {
        setMaintenanceToDelete(null);
        router.refresh();
        setTimeout(() => window.location.reload(), 150);
      } else {
        setDeleteError(res.error);
      }
    } catch (err) {
      setDeleteError(
        'An unexpected system error occurred while deleting the maintenance schedule.'
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const columns = [
    {
      header: 'Maintenance Event',
      accessor: (item: Maintenance) => (
        <div className="font-semibold text-zinc-950 dark:text-zinc-150">
          {item.title}
          {item.description && (
            <p className="text-[10px] font-normal text-zinc-400 dark:text-zinc-500 leading-normal mt-0.5 max-w-sm truncate">
              {item.description}
            </p>
          )}
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: (item: Maintenance) => {
        let badgeColor = 'bg-zinc-100 text-zinc-650 dark:bg-zinc-900/50 dark:text-zinc-400';
        if (item.status === 'SCHEDULED')
          badgeColor = 'bg-blue-500/10 text-blue-650 dark:text-blue-450';
        else if (item.status === 'IN_PROGRESS')
          badgeColor = 'bg-amber-500/10 text-amber-650 dark:text-amber-450';
        else if (item.status === 'COMPLETED')
          badgeColor = 'bg-emerald-500/10 text-emerald-650 dark:text-emerald-450';
        else if (item.status === 'CANCELLED')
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
      header: 'Scheduled Range',
      accessor: (item: Maintenance) => (
        <div className="text-xs text-zinc-500 dark:text-zinc-450 leading-relaxed font-mono">
          <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500">START: </span>
          {new Date(item.scheduledStart).toLocaleString(undefined, {
            dateStyle: 'short',
            timeStyle: 'short',
          })}
          <br />
          <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500">END: </span>
          {new Date(item.scheduledEnd).toLocaleString(undefined, {
            dateStyle: 'short',
            timeStyle: 'short',
          })}
        </div>
      ),
    },
    {
      header: 'Actions',
      className: 'text-right',
      accessor: (item: Maintenance) => (
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={() => setActiveFormMaintenance(item)}
            className="p-1 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 rounded-lg transition"
            title="Edit Schedule"
          >
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            onClick={() => {
              setDeleteError(null);
              setMaintenanceToDelete(item);
            }}
            className="p-1 hover:bg-red-500/10 text-zinc-400 hover:text-red-500 rounded-lg transition"
            title="Cancel/Delete Schedule"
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
      {activeFormMaintenance === undefined && (
        <div className="flex justify-end">
          <button
            onClick={() => setActiveFormMaintenance(null)}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow-md transition"
          >
            <Plus className="h-4 w-4" />
            Schedule Maintenance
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
      {activeFormMaintenance !== undefined ? (
        <div className="animate-in fade-in slide-in-from-bottom-2 duration-200">
          <MaintenanceForm
            maintenance={activeFormMaintenance || undefined}
            onSuccess={handleFormSuccess}
            onCancel={() => setActiveFormMaintenance(undefined)}
          />
        </div>
      ) : (
        <DataTable
          data={maintenanceList}
          columns={columns}
          emptyMessage="No system maintenance scheduled."
        />
      )}

      {/* Delete dialog */}
      <ConfirmDialog
        isOpen={maintenanceToDelete !== null}
        title="Cancel Maintenance Event"
        message={`Are you sure you want to cancel the scheduled maintenance "${maintenanceToDelete?.title}"? This operation cannot be undone.`}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setMaintenanceToDelete(null)}
        isLoading={isDeleting}
      />
    </div>
  );
};
