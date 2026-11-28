import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  EyeOff,
  Layers,
  SlidersHorizontal,
  TrendingDown,
} from 'lucide-react';
import {
  ComputedInitiative,
  StageType,
  StatusType,
  SummaryElementKey,
} from '../types/tracker';
import { STAGE_ORDER } from '../utils/styles';

const SUMMARY_ELEMENTS_META: Array<{ key: SummaryElementKey; label: string; group: 'KPI' | 'Chart' }> = [
  { key: 'kpiTotal', label: 'Total Initiatives Card', group: 'KPI' },
  { key: 'kpiOnTrack', label: 'On Track Card', group: 'KPI' },
  { key: 'kpiDelayed', label: 'Delayed / At Risk Card', group: 'KPI' },
  { key: 'kpiBlockers', label: 'Active Blockers Card', group: 'KPI' },
  { key: 'kpiUpcoming', label: 'Due 14d · Slipped Card', group: 'KPI' },
  { key: 'chartStage', label: 'Stage Pipeline Chart', group: 'Chart' },
  { key: 'chartOwner', label: 'Owner Status Chart', group: 'Chart' },
];

interface AnalyticsHeaderProps {
  items: ComputedInitiative[];
  kpiScopeLabel: string;
  kpiUseVisibleOnly: boolean;
  onToggleKpiScope: (val: boolean) => void;
  activeStatusFilter: StatusType | 'ALL';
  onFilterByStatus: (status: StatusType | 'ALL') => void;
  activeStageFilter: StageType | 'ALL';
  onFilterByStage: (stage: StageType | 'ALL') => void;
  activeHasBlockerFilter: 'ALL' | 'YES' | 'NO';
  onFilterByBlocker: (val: 'ALL' | 'YES' | 'NO') => void;
  presentationMode: boolean;
  hiddenElements: Set<SummaryElementKey>;
  onToggleElement: (key: SummaryElementKey) => void;
  onRestoreAllElements: () => void;
}

export const AnalyticsHeader: React.FC<AnalyticsHeaderProps> = ({
  items,
  kpiScopeLabel,
  kpiUseVisibleOnly,
  onToggleKpiScope,
  activeStatusFilter,
  onFilterByStatus,
  activeStageFilter,
  onFilterByStage,
  activeHasBlockerFilter,
  onFilterByBlocker,
  presentationMode,
  hiddenElements,
  onToggleElement,
  onRestoreAllElements,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const metrics = useMemo(() => {
    const total = items.length;
    const done = items.filter((i) => i.status === 'Done').length;
    const active = total - done;
    const onTrack = items.filter((i) => i.status === 'On Track').length;
    const delayed = items.filter((i) => i.status === 'Delayed').length;
    const explicitBlockers = items.filter((i) => i.blockerInfo !== null).length;
    const inferredDependencies = items.filter((i) => i.inferredDependency !== null).length;
    const upcoming14d = items.filter(
      (i) =>
        i.status !== 'Done' &&
        ((i.daysUntilNextMilestone !== null && i.daysUntilNextMilestone <= 14 && i.daysUntilNextMilestone >= -7) ||
          (i.plannedInfo.latestIso !== null &&
            (() => {
              const ref = new Date('2026-11-28T00:00:00Z').getTime();
              const planned = Date.parse(`${i.plannedInfo.latestIso}T00:00:00Z`);
              const diff = Math.round((planned - ref) / 86_400_000);
              return diff >= 0 && diff <= 14;
            })()))
    ).length;
    const slippedCount = items.filter((i) => i.plannedInfo.revisionCount > 0).length;

    const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

    const stageCounts = STAGE_ORDER.map((stage) => ({
      stage,
      count: items.filter((i) => i.currentStage === stage).length,
    })).filter((s) => s.stage !== 'No Update' || s.count > 0);
    const maxStageCount = Math.max(1, ...stageCounts.map((s) => s.count));

    const ownerMap = new Map<
      string,
      { owner: string; Done: number; 'On Track': number; Delayed: number; 'Not Started': number; total: number }
    >();
    items.forEach((item) => {
      const key = item.ownerOrProject || 'Unassigned';
      const entry = ownerMap.get(key) || {
        owner: key,
        Done: 0,
        'On Track': 0,
        Delayed: 0,
        'Not Started': 0,
        total: 0,
      };
      entry[item.status] += 1;
      entry.total += 1;
      ownerMap.set(key, entry);
    });
    const ownerBreakdown = Array.from(ownerMap.values()).sort((a, b) => b.total - a.total);
    const maxOwnerCount = Math.max(1, ...ownerBreakdown.map((o) => o.total));

    return {
      total,
      done,
      active,
      onTrack,
      delayed,
      explicitBlockers,
      inferredDependencies,
      upcoming14d,
      slippedCount,
      pct,
      stageCounts,
      maxStageCount,
      ownerBreakdown,
      maxOwnerCount,
    };
  }, [items]);

  const stageBarColor: Record<StageType, string> = {
    'Req Gathering': 'bg-indigo-500',
    PRD: 'bg-sky-500',
    Dev: 'bg-amber-500',
    UAT: 'bg-violet-500',
    'Live CUG': 'bg-teal-500',
    Live: 'bg-emerald-500',
    'No Update': 'bg-slate-400',
  };

  const kpiKeys: SummaryElementKey[] = [
    'kpiTotal',
    'kpiOnTrack',
    'kpiDelayed',
    'kpiBlockers',
    'kpiUpcoming',
  ];
  const visibleKpiCount = kpiKeys.filter((k) => !hiddenElements.has(k)).length;
  const visibleChartCount = (['chartStage', 'chartOwner'] as SummaryElementKey[]).filter(
    (k) => !hiddenElements.has(k)
  ).length;
  const visibleTotalCount = SUMMARY_ELEMENTS_META.length - hiddenElements.size;

  const kpiGridCols =
    visibleKpiCount === 1
      ? 'grid-cols-1'
      : visibleKpiCount === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : visibleKpiCount === 3
      ? 'grid-cols-1 sm:grid-cols-3'
      : visibleKpiCount === 4
      ? 'grid-cols-2 lg:grid-cols-4'
      : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5';

  const chartGridCols = visibleChartCount === 1 ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2';

  const HideElementButton: React.FC<{ elementKey: SummaryElementKey; label: string }> = ({
    elementKey,
    label,
  }) => {
    if (presentationMode) return null;
    return (
      <span
        role="button"
        tabIndex={0}
        title={`Hide ${label}`}
        onClick={(e) => {
          e.stopPropagation();
          onToggleElement(elementKey);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            onToggleElement(elementKey);
          }
        }}
        className="ml-1 inline-flex cursor-pointer rounded p-0.5 text-slate-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-slate-200/70 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-700 dark:hover:text-slate-200"
      >
        <EyeOff className="h-3.5 w-3.5" />
      </span>
    );
  };

  return (
    <section className="rounded-xl border border-slate-200/90 bg-white shadow-xs transition-colors print-break-avoid dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-2.5 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-2 w-2 rounded-full bg-indigo-600 dark:bg-indigo-400" />
          <h2 className="text-xs font-semibold tracking-wider text-slate-700 uppercase dark:text-slate-200">
            Executive Portfolio Summary
          </h2>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {kpiScopeLabel}
          </span>
          {!presentationMode && hiddenElements.size > 0 && (
            <button
              type="button"
              onClick={onRestoreAllElements}
              className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-800/80 dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-900/60"
            >
              <Eye className="h-3 w-3" />
              Show {hiddenElements.size} hidden
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 no-print">
          {!presentationMode && (
            <>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600 select-none dark:text-slate-300">
                <button
                  type="button"
                  role="switch"
                  aria-checked={kpiUseVisibleOnly}
                  onClick={() => onToggleKpiScope(!kpiUseVisibleOnly)}
                  className={`relative inline-flex h-4.5 w-8 shrink-0 items-center rounded-full transition-colors ${
                    kpiUseVisibleOnly ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                      kpiUseVisibleOnly ? 'translate-x-4' : 'translate-x-0.5'
                    }`}
                  />
                </button>
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {kpiUseVisibleOnly ? 'KPIs: Visible items only' : 'KPIs: Full portfolio'}
                </span>
              </label>

              {/* Toggle Summary Elements Popover */}
              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  Elements ({visibleTotalCount}/{SUMMARY_ELEMENTS_META.length})
                </button>

                {menuOpen && (
                  <div className="absolute right-0 z-30 mt-1.5 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[11px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                        Summary Elements
                      </span>
                      {hiddenElements.size > 0 && (
                        <button
                          type="button"
                          onClick={onRestoreAllElements}
                          className="text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                        >
                          Show All
                        </button>
                      )}
                    </div>
                    <div className="space-y-1">
                      {SUMMARY_ELEMENTS_META.map((el) => {
                        const isVisible = !hiddenElements.has(el.key);
                        return (
                          <button
                            key={el.key}
                            type="button"
                            onClick={() => onToggleElement(el.key)}
                            className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            <span>{el.label}</span>
                            {isVisible ? (
                              <Check className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                            ) : (
                              <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            {collapsed ? (
              <>
                <ChevronDown className="h-3.5 w-3.5" /> Expand Analytics
              </>
            ) : (
              <>
                <ChevronUp className="h-3.5 w-3.5" /> Collapse
              </>
            )}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="space-y-4 p-4">
          {visibleTotalCount === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 py-8 text-center dark:border-slate-700 dark:bg-slate-800/40">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                All summary elements are currently hidden.
              </p>
              <button
                type="button"
                onClick={onRestoreAllElements}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Eye className="h-3.5 w-3.5" /> Restore Summary Elements
              </button>
            </div>
          ) : (
            <>
              {/* Dynamic Reflowing KPI Cards */}
              {visibleKpiCount > 0 && (
                <div className={`grid gap-3 ${kpiGridCols}`}>
                  {!hiddenElements.has('kpiTotal') && (
                    <button
                      type="button"
                      onClick={() => onFilterByStatus('ALL')}
                      className={`group flex flex-col justify-between rounded-lg border p-3 text-left transition-all ${
                        activeStatusFilter === 'ALL'
                          ? 'border-indigo-300 bg-indigo-50/30 ring-1 ring-indigo-200 dark:border-indigo-700 dark:bg-indigo-950/30 dark:ring-indigo-800'
                          : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                          Total Initiatives
                        </span>
                        <div className="flex items-center">
                          <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                          <HideElementButton elementKey="kpiTotal" label="Total Initiatives" />
                        </div>
                      </div>
                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                          {metrics.total}
                        </span>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {metrics.active} active · {metrics.done} done
                        </span>
                      </div>
                    </button>
                  )}

                  {!hiddenElements.has('kpiOnTrack') && (
                    <button
                      type="button"
                      onClick={() =>
                        onFilterByStatus(activeStatusFilter === 'On Track' ? 'ALL' : 'On Track')
                      }
                      className={`group flex flex-col justify-between rounded-lg border p-3 text-left transition-all ${
                        activeStatusFilter === 'On Track'
                          ? 'border-sky-400 bg-sky-50/50 ring-1 ring-sky-200 dark:border-sky-700 dark:bg-sky-950/30 dark:ring-sky-800'
                          : 'border-slate-200 bg-white hover:border-sky-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-sky-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                          On Track
                        </span>
                        <div className="flex items-center">
                          <CheckCircle2 className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                          <HideElementButton elementKey="kpiOnTrack" label="On Track" />
                        </div>
                      </div>
                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="font-display text-2xl font-bold text-sky-700 dark:text-sky-300">
                          {metrics.onTrack}
                        </span>
                        <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[11px] font-semibold text-sky-800 dark:bg-sky-900/70 dark:text-sky-200">
                          {metrics.pct(metrics.onTrack)}%
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">healthy</span>
                      </div>
                    </button>
                  )}

                  {!hiddenElements.has('kpiDelayed') && (
                    <button
                      type="button"
                      onClick={() =>
                        onFilterByStatus(activeStatusFilter === 'Delayed' ? 'ALL' : 'Delayed')
                      }
                      className={`group flex flex-col justify-between rounded-lg border p-3 text-left transition-all ${
                        activeStatusFilter === 'Delayed'
                          ? 'border-rose-400 bg-rose-50/60 ring-1 ring-rose-200 dark:border-rose-700 dark:bg-rose-950/30 dark:ring-rose-800'
                          : 'border-slate-200 bg-white hover:border-rose-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-rose-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                          Delayed / At Risk
                        </span>
                        <div className="flex items-center">
                          <Clock className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                          <HideElementButton elementKey="kpiDelayed" label="Delayed / At Risk" />
                        </div>
                      </div>
                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="font-display text-2xl font-bold text-rose-700 dark:text-rose-300">
                          {metrics.delayed}
                        </span>
                        <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[11px] font-semibold text-rose-800 dark:bg-rose-900/70 dark:text-rose-200">
                          {metrics.pct(metrics.delayed)}%
                        </span>
                        <span className="text-[11px] text-rose-600/80 group-hover:underline dark:text-rose-400">
                          Filter
                        </span>
                      </div>
                    </button>
                  )}

                  {!hiddenElements.has('kpiBlockers') && (
                    <button
                      type="button"
                      onClick={() =>
                        onFilterByBlocker(activeHasBlockerFilter === 'YES' ? 'ALL' : 'YES')
                      }
                      className={`group flex flex-col justify-between rounded-lg border p-3 text-left transition-all ${
                        activeHasBlockerFilter === 'YES'
                          ? 'border-amber-400 bg-amber-50/60 ring-1 ring-amber-200 dark:border-amber-700 dark:bg-amber-950/30 dark:ring-amber-800'
                          : 'border-slate-200 bg-white hover:border-amber-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                          Active Blockers
                        </span>
                        <div className="flex items-center">
                          <AlertOctagon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                          <HideElementButton elementKey="kpiBlockers" label="Active Blockers" />
                        </div>
                      </div>
                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                          {metrics.explicitBlockers}
                        </span>
                        <span
                          className="text-xs text-slate-500 dark:text-slate-400"
                          title="Dependencies spotted in weekly remarks"
                        >
                          +{metrics.inferredDependencies} in remarks
                        </span>
                      </div>
                    </button>
                  )}

                  {!hiddenElements.has('kpiUpcoming') && (
                    <div className="group flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                          Due 14d · Slipped
                        </span>
                        <div className="flex items-center">
                          <CalendarClock className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                          <HideElementButton elementKey="kpiUpcoming" label="Due 14d · Slipped" />
                        </div>
                      </div>
                      <div className="mt-2 flex items-baseline gap-2.5">
                        <div className="flex items-baseline gap-1">
                          <span className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                            {metrics.upcoming14d}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">due</span>
                        </div>
                        <span className="text-slate-300 dark:text-slate-700">/</span>
                        <div className="flex items-baseline gap-1">
                          <span className="inline-flex items-center gap-0.5 font-display text-lg font-bold text-amber-700 dark:text-amber-400">
                            <TrendingDown className="h-3.5 w-3.5" />
                            {metrics.slippedCount}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">revised</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Dynamic Reflowing Charts */}
              {visibleChartCount > 0 && (
                <div className={`grid gap-4 ${chartGridCols}`}>
                  {!hiddenElements.has('chartStage') && (
                    <div className="group rounded-lg border border-slate-200/80 bg-slate-50/40 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                      <div className="mb-2.5 flex items-center justify-between">
                        <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                          Stage Pipeline Distribution
                        </h3>
                        <div className="flex items-center gap-2">
                          {activeStageFilter !== 'ALL' && (
                            <button
                              type="button"
                              onClick={() => onFilterByStage('ALL')}
                              className="text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                            >
                              Clear stage ({activeStageFilter})
                            </button>
                          )}
                          <HideElementButton elementKey="chartStage" label="Stage Pipeline Chart" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        {metrics.stageCounts.map(({ stage, count }) => {
                          const widthPct = Math.max(
                            4,
                            Math.round((count / metrics.maxStageCount) * 100)
                          );
                          const isSelected = activeStageFilter === stage;
                          return (
                            <button
                              key={stage}
                              type="button"
                              onClick={() => onFilterByStage(isSelected ? 'ALL' : stage)}
                              className={`flex w-full items-center gap-2.5 rounded px-1.5 py-0.5 text-left transition-colors ${
                                isSelected
                                  ? 'bg-indigo-50 ring-1 ring-indigo-200 dark:bg-indigo-950/60 dark:ring-indigo-800'
                                  : 'hover:bg-white dark:hover:bg-slate-800'
                              }`}
                            >
                              <span className="w-24 shrink-0 text-xs font-medium text-slate-700 dark:text-slate-300">
                                {stage}
                              </span>
                              <div className="h-4 flex-1 overflow-hidden rounded-sm bg-slate-200/70 dark:bg-slate-700/70">
                                <div
                                  className={`h-full rounded-sm transition-all duration-300 ${stageBarColor[stage]}`}
                                  style={{ width: `${count === 0 ? 0 : widthPct}%` }}
                                />
                              </div>
                              <span className="w-7 text-right text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-200">
                                {count}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {!hiddenElements.has('chartOwner') && (
                    <div className="group rounded-lg border border-slate-200/80 bg-slate-50/40 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                          Status Breakdown by Project / Task-Owner
                        </h3>
                        <div className="flex items-center gap-2.5 text-[10px] font-medium text-slate-600 dark:text-slate-300">
                          <span className="inline-flex items-center gap-1">
                            <span className="h-2 w-2 rounded-xs bg-emerald-500" /> Done
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="h-2 w-2 rounded-xs bg-sky-500" /> On Track
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="h-2 w-2 rounded-xs bg-rose-500" /> Delayed
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="h-2 w-2 rounded-xs bg-slate-400" /> Not Started
                          </span>
                          <HideElementButton elementKey="chartOwner" label="Owner Status Chart" />
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        {metrics.ownerBreakdown.map((row) => {
                          const totalBarPct = Math.max(
                            8,
                            Math.round((row.total / metrics.maxOwnerCount) * 100)
                          );
                          return (
                            <div key={row.owner} className="flex items-center gap-2.5">
                              <span
                                className="w-32 shrink-0 truncate text-xs font-medium text-slate-700 dark:text-slate-300"
                                title={row.owner}
                              >
                                {row.owner}
                              </span>
                              <div className="flex-1">
                                <div
                                  className="flex h-4.5 overflow-hidden rounded-sm bg-slate-200/70 dark:bg-slate-700/70"
                                  style={{ width: `${totalBarPct}%` }}
                                >
                                  {row.Done > 0 && (
                                    <div
                                      className="bg-emerald-500"
                                      style={{ width: `${(row.Done / row.total) * 100}%` }}
                                      title={`Done: ${row.Done}`}
                                    />
                                  )}
                                  {row['On Track'] > 0 && (
                                    <div
                                      className="bg-sky-500"
                                      style={{ width: `${(row['On Track'] / row.total) * 100}%` }}
                                      title={`On Track: ${row['On Track']}`}
                                    />
                                  )}
                                  {row.Delayed > 0 && (
                                    <div
                                      className="bg-rose-500"
                                      style={{ width: `${(row.Delayed / row.total) * 100}%` }}
                                      title={`Delayed: ${row.Delayed}`}
                                    />
                                  )}
                                  {row['Not Started'] > 0 && (
                                    <div
                                      className="bg-slate-400"
                                      style={{ width: `${(row['Not Started'] / row.total) * 100}%` }}
                                      title={`Not Started: ${row['Not Started']}`}
                                    />
                                  )}
                                </div>
                              </div>
                              <span className="w-16 shrink-0 text-right text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-200">
                                {row.total}{' '}
                                <span className="font-normal text-slate-400 dark:text-slate-500">
                                  ({row.Delayed > 0 ? `${row.Delayed}!` : 'ok'})
                                </span>
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
};
