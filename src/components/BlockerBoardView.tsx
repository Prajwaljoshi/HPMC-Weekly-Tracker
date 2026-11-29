import React from 'react';
import {
  AlertOctagon,
  ArrowUpRight,
  CheckCircle2,
  EyeOff,
  MessageSquareWarning,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { ComputedInitiative, SheetNamesConfig } from '../types/tracker';
import { getSheetTagStyles, getStageStyles, getStatusStyles } from '../utils/styles';

interface BlockerBoardViewProps {
  items: ComputedInitiative[];
  onSelectInitiative: (item: ComputedInitiative) => void;
  onPromoteDependencyToBlocker: (id: string, blockerText: string) => void;
  onHideItem: (id: string) => void;
  onDeleteItem: (item: ComputedInitiative) => void;
  presentationMode: boolean;
  sheetNames: SheetNamesConfig;
}

export const BlockerBoardView: React.FC<BlockerBoardViewProps> = ({
  items,
  onSelectInitiative,
  onPromoteDependencyToBlocker,
  onHideItem,
  onDeleteItem,
  presentationMode,
  sheetNames,
}) => {
  const explicitBlockers = items.filter((i) => i.blockerInfo !== null);
  const delayedWithoutExplicit = items.filter(
    (i) => i.blockerInfo === null && i.status === 'Delayed'
  );
  const remarkDependencies = items.filter(
    (i) => i.blockerInfo === null && i.status !== 'Delayed' && i.inferredDependency !== null
  );

  const renderCard = (item: ComputedInitiative, mode: 'explicit' | 'delayed' | 'dependency') => {
    const statusStyle = getStatusStyles(item.status);
    const sheetStyle = getSheetTagStyles(item.sheet, sheetNames);
    const stageStyle = getStageStyles(item.currentStage);
    const blockerObj = item.blockerInfo || item.inferredDependency;

    return (
      <div
        key={item.id}
        className="group rounded-lg border border-slate-200 bg-white p-3.5 shadow-xs transition-all hover:border-slate-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-400">#{item.srNo}</span>
            <span
              className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${sheetStyle.className}`}
            >
              {sheetStyle.shortLabel}
            </span>
            <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${stageStyle}`}>
              {item.currentStage}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${statusStyle.badge}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
              {statusStyle.label}
            </span>
          </div>

          {!presentationMode && (
            <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
              <button
                type="button"
                onClick={() => onHideItem(item.id)}
                title="Hide item"
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <EyeOff className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteItem(item)}
                title="Delete initiative"
                className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelectInitiative(item)}
          className="mt-2 flex w-full items-start justify-between gap-2 text-left"
        >
          <h4 className="text-sm font-semibold text-slate-900 hover:text-indigo-600 dark:text-slate-100 dark:hover:text-indigo-400">
            {item.initiativeName}
          </h4>
          <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
        </button>

        <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-medium text-slate-700 dark:text-slate-300">
            {item.ownerOrProject}
          </span>
          <span>·</span>
          <span>Planned: {item.plannedInfo.latestFormatted}</span>
          {item.plannedInfo.slippageDays && item.plannedInfo.slippageDays > 0 ? (
            <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
              +{item.plannedInfo.slippageDays}d slipped
            </span>
          ) : null}
        </div>

        {blockerObj && (
          <div
            className={`mt-3 rounded-md border p-2.5 text-xs ${
              mode === 'explicit'
                ? 'border-rose-200 bg-rose-50/70 text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200'
                : 'border-amber-200 bg-amber-50/60 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 font-semibold">
                <UserCheck className="h-3.5 w-3.5" />
                Owner: {blockerObj.owner || 'Unassigned'}
              </span>
              {!blockerObj.isExplicit && (
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/70 dark:text-amber-200">
                  From Remarks
                </span>
              )}
            </div>
            <p className="mt-1 leading-relaxed">{blockerObj.summary}</p>
            {!blockerObj.isExplicit && !presentationMode && (
              <button
                type="button"
                onClick={() =>
                  onPromoteDependencyToBlocker(
                    item.id,
                    `${blockerObj.owner || 'Dependency'}: ${blockerObj.summary}`
                  )
                }
                className="mt-2 inline-flex items-center gap-1 rounded border border-amber-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-50 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-slate-800"
              >
                Promote to Official Blocker
              </button>
            )}
          </div>
        )}

        {item.latestRemark && (
          <div className="mt-2.5 border-t border-slate-100 pt-2 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
            <span className="mr-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {item.latestRemark.dateLabel}
            </span>
            {item.latestRemark.text}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertOctagon className="h-4 w-4 text-rose-600 dark:text-rose-400" />
            <h3 className="text-xs font-bold tracking-wide text-slate-800 uppercase dark:text-slate-200">
              Active Blockers
            </h3>
          </div>
          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-800 dark:bg-rose-950 dark:text-rose-300">
            {explicitBlockers.length}
          </span>
        </div>
        {explicitBlockers.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white/80 p-5 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-400">
            <CheckCircle2 className="mx-auto mb-1.5 h-6 w-6 text-emerald-500" />
            No explicit entries in the <code className="font-mono">Blocker (with Owner)</code> column.
            Promote a flagged dependency or log one in any initiative drawer.
          </div>
        ) : (
          <div className="space-y-3">
            {explicitBlockers.map((item) => renderCard(item, 'explicit'))}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquareWarning className="h-4 w-4 text-rose-500 dark:text-rose-400" />
            <h3 className="text-xs font-bold tracking-wide text-slate-800 uppercase dark:text-slate-200">
              Delayed Initiatives
            </h3>
          </div>
          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-800 dark:bg-rose-950 dark:text-rose-300">
            {delayedWithoutExplicit.length}
          </span>
        </div>
        <div className="space-y-3">
          {delayedWithoutExplicit.map((item) => renderCard(item, 'delayed'))}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <h3 className="text-xs font-bold tracking-wide text-slate-800 uppercase dark:text-slate-200">
              Dependencies in Remarks
            </h3>
          </div>
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
            {remarkDependencies.length}
          </span>
        </div>
        {remarkDependencies.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white/80 p-5 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-400">
            No additional external dependencies detected in active remarks.
          </div>
        ) : (
          <div className="space-y-3">
            {remarkDependencies.map((item) => renderCard(item, 'dependency'))}
          </div>
        )}
      </div>
    </div>
  );
};
