import React, { useEffect, useRef, useState } from 'react';
import { Columns3, Check } from 'lucide-react';
import { OptionalColumnKey, SHEET2_GATES } from '../types/tracker';

interface ColumnCustomizerProps {
  visibleColumns: Set<OptionalColumnKey>;
  onToggleColumn: (col: OptionalColumnKey) => void;
  onSetAllGates: (enabled: boolean) => void;
}

const CORE_OPTIONAL_COLUMNS: Array<{ key: OptionalColumnKey; label: string }> = [
  { key: 'source', label: 'Source Sheet Tag' },
  { key: 'startDate', label: 'Start Date' },
  { key: 'actualEndDate', label: 'Actual End Date & Delta' },
  { key: 'ageing', label: 'Ageing (days)' },
  { key: 'devEffort', label: 'Dev Effort' },
  { key: 'blocker', label: 'Blocker (with Owner)' },
  { key: 'lastUpdate', label: 'Last Update' },
  { key: 'nextMilestone', label: 'Next Milestone Date' },
  { key: 'callNotes', label: 'Call Notes' },
];

export const ColumnCustomizer: React.FC<ColumnCustomizerProps> = ({
  visibleColumns,
  onToggleColumn,
  onSetAllGates,
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const allGatesOn = SHEET2_GATES.every((g) =>
    visibleColumns.has(`gate_${g.key}` as OptionalColumnKey)
  );

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
      >
        <Columns3 className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
        Columns ({visibleColumns.size})
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-1.5 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-900">
          <div className="mb-2 text-[11px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
            Table Columns
          </div>
          <div className="space-y-1">
            {CORE_OPTIONAL_COLUMNS.map((col) => {
              const checked = visibleColumns.has(col.key);
              return (
                <button
                  key={col.key}
                  type="button"
                  onClick={() => onToggleColumn(col.key)}
                  className="flex w-full items-center justify-between rounded-md px-2 py-1 text-left text-xs text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <span>{col.label}</span>
                  {checked && <Check className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />}
                </button>
              );
            })}
          </div>

          <div className="my-2.5 border-t border-slate-100 dark:border-slate-800" />

          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
              BSG 9 Gate Columns
            </span>
            <button
              type="button"
              onClick={() => onSetAllGates(!allGatesOn)}
              className="text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              {allGatesOn ? 'Hide All' : 'Show All'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {SHEET2_GATES.map((g) => {
              const key = `gate_${g.key}` as OptionalColumnKey;
              const checked = visibleColumns.has(key);
              return (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => onToggleColumn(key)}
                  className={`flex items-center justify-between rounded px-2 py-1 text-left text-[11px] ${
                    checked
                      ? 'bg-indigo-50 font-medium text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300'
                      : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="truncate">{g.shortLabel}</span>
                  {checked && <Check className="h-3 w-3 shrink-0 text-indigo-600 dark:text-indigo-400" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
