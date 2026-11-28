import React from 'react';
import { Eye, RotateCcw, X } from 'lucide-react';
import { ComputedInitiative, SheetNamesConfig } from '../types/tracker';
import { getSheetTagStyles, getStatusStyles } from '../utils/styles';

interface HiddenItemsModalProps {
  open: boolean;
  onClose: () => void;
  hiddenItems: ComputedInitiative[];
  onRestoreItem: (id: string) => void;
  onRestoreAll: () => void;
  sheetNames: SheetNamesConfig;
}

export const HiddenItemsModal: React.FC<HiddenItemsModalProps> = ({
  open,
  onClose,
  hiddenItems,
  onRestoreItem,
  onRestoreAll,
  sheetNames,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Hidden Line Items ({hiddenItems.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Hidden items are preserved safely in memory and can be restored anytime.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {hiddenItems.length > 0 && (
              <button
                type="button"
                onClick={onRestoreAll}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restore All
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {hiddenItems.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No manually hidden items. All line items are currently visible.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {hiddenItems.map((item) => {
                const statusStyle = getStatusStyles(item.status);
                const sheetStyle = getSheetTagStyles(item.sheet, sheetNames);
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-400">#{item.srNo}</span>
                        <span
                          className={`rounded border px-1.5 py-0 text-[10px] font-semibold ${sheetStyle.className}`}
                        >
                          {sheetStyle.shortLabel}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0 text-[10px] font-semibold ${statusStyle.badge}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
                          {statusStyle.label}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                        {item.initiativeName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.ownerOrProject}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRestoreItem(item.id)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-700 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Restore
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
