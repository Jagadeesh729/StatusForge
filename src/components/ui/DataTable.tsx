'use client';

import React from 'react';

interface Column<T> {
  header: string;
  accessor: (_item: T) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  emptyMessage?: string;
}

export function DataTable<T>({
  data,
  columns,
  emptyMessage = 'No data available.',
}: DataTableProps<T>) {
  if (data.length === 0) {
    return (
      <div className="text-center py-12 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-500 text-sm">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto border border-zinc-200 dark:border-zinc-900 rounded-lg bg-white dark:bg-zinc-950">
      <table className="w-full text-left border-collapse text-sm">
        <thead>
          <tr className="border-b border-zinc-200 dark:border-zinc-900 bg-zinc-50 dark:bg-zinc-900/40 text-zinc-500 font-semibold select-none">
            {columns.map((col, idx) => (
              <th
                key={idx}
                className={`p-4 font-semibold text-xs uppercase tracking-wider ${col.className || ''}`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200 dark:divide-zinc-900">
          {data.map((item, rowIdx) => (
            <tr
              key={rowIdx}
              className="hover:bg-zinc-50/50 dark:hover:bg-zinc-900/20 transition-colors"
            >
              {columns.map((col, colIdx) => (
                <td
                  key={colIdx}
                  className={`p-4 align-middle text-zinc-700 dark:text-zinc-300 ${col.className || ''}`}
                >
                  {col.accessor(item)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
