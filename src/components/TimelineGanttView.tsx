import React, { useMemo, useState } from 'react';
import { Calendar, EyeOff, Info, Trash2, TrendingDown } from 'lucide-react';
import { ComputedInitiative, SheetNamesConfig } from '../types/tracker';
import { getSheetTagStyles, getStatusStyles } from '../utils/styles';

interface TimelineGanttViewProps {
  items: ComputedInitiative[];
  onSelectInitiative: (item: ComputedInitiative) => void;
  onHideItem: (id: string) => void;
  onDeleteItem: (item: ComputedInitiative) => void;
  presentationMode: boolean;
  sheetNames: SheetNamesConfig;
}

export const TimelineGanttView: React.FC<TimelineGanttViewProps> = ({
  items,
  onSelectInitiative,
  onHideItem,
  onDeleteItem,
  presentationMode,
  sheetNames,
}) => {
  const [includeDone, setIncludeDone] = useState(false);

  const chartData = useMemo(() => {
    const scoped = items.filter((item) => {
      if (!includeDone && item.status === 'Done') return false;
      return item.startParsed.iso !== null || item.plannedInfo.latestIso !== null;
    });

    const timestamps: number[] = [];
    scoped.forEach((item) => {
      if (item.startParsed.iso) timestamps.push(Date.parse(`${item.startParsed.iso}T00:00:00Z`));
      if (item.plannedInfo.latestIso)
        timestamps.push(Date.parse(`${item.plannedInfo.latestIso}T00:00:00Z`));
      if (item.plannedInfo.baselineIso)
        timestamps.push(Date.parse(`${item.plannedInfo.baselineIso}T00:00:00Z`));
      if (item.actualParsed.iso)
        timestamps.push(Date.parse(`${item.actualParsed.iso}T00:00:00Z`));
    });

    const minTs =
      timestamps.length > 0
        ? Math.min(...timestamps) - 7 * 86_400_000
        : Date.parse('2026-07-01T00:00:00Z');
    const maxTs =
      timestamps.length > 0
        ? Math.max(...timestamps) + 14 * 86_400_000
        : Date.parse('2027-03-01T00:00:00Z');
    const span = Math.max(86_400_000 * 30, maxTs - minTs);

    const ticks: Array<{ label: string; leftPct: number }> = [];
    const cursor = new Date(minTs);
    cursor.setUTCDate(1);
    cursor.setUTCHours(0, 0, 0, 0);
    while (cursor.getTime() <= maxTs) {
      const ts = cursor.getTime();
      if (ts >= minTs) {
        const leftPct = ((ts - minTs) / span) * 100;
        const label = cursor.toLocaleDateString('en-US', {
          month: 'short',
          year: '2-digit',
          timeZone: 'UTC',
        });
        ticks.push({ label, leftPct });
      }
      cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    }

    const todayTs = Date.parse('2026-11-28T00:00:00Z');
    const todayPct = todayTs >= minTs && todayTs <= maxTs ? ((todayTs - minTs) / span) * 100 : null;

    return { scoped, minTs, maxTs, span, ticks, todayPct };
  }, [items, includeDone]);

  const toPct = (iso: string | null) => {
    if (!iso) return null;
    const ts = Date.parse(`${iso}T00:00:00Z`);
    return ((ts - chartData.minTs) / chartData.span) * 100;
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Delivery Timeline &amp; Slippage Gantt
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Plots Start Date → Latest Planned End Date. Red markers indicate baseline dates where timelines slipped.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={includeDone}
              onChange={(e) => setIncludeDone(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
            />
            Include Done / Historical Live
          </label>
          <div className="hidden items-center gap-3 text-[11px] text-slate-600 sm:flex dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full border-2 border-rose-500 bg-white dark:bg-slate-900" />
              Original Baseline
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-0.5 bg-indigo-500" />
              Review Date (28 Nov)
            </span>
          </div>
        </div>
      </div>

      {chartData.scoped.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
          <Calendar className="h-8 w-8 text-slate-300 dark:text-slate-600" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            No initiatives with scheduled Start/Planned dates match the current filter.
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Try enabling &ldquo;Include Done&rdquo; or clearing active filters.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <div className="min-w-[820px]">
            <div className="relative flex border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
              <div className="w-72 shrink-0 border-r border-slate-200 px-4 py-2 dark:border-slate-800">
                Initiative
              </div>
              <div className="relative flex-1 py-2">
                {chartData.ticks.map((t, i) => (
                  <div
                    key={i}
                    className="absolute top-2 -translate-x-1/2 text-[10px] font-semibold text-slate-500 dark:text-slate-400"
                    style={{ left: `${t.leftPct}%` }}
                  >
                    {t.label}
                  </div>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {chartData.scoped.map((item) => {
                const startPct = toPct(item.startParsed.iso);
                const endPct = toPct(item.plannedInfo.latestIso || item.actualParsed.iso);
                const baselinePct = toPct(item.plannedInfo.baselineIso);
                const statusStyle = getStatusStyles(item.status);
                const sheetStyle = getSheetTagStyles(item.sheet, sheetNames);

                const barLeft =
                  startPct !== null ? startPct : endPct !== null ? Math.max(0, endPct - 4) : 0;
                const barRight =
                  endPct !== null ? endPct : startPct !== null ? Math.min(100, startPct + 6) : barLeft + 4;
                const barWidth = Math.max(1.5, barRight - barLeft);

                return (
                  <div
                    key={item.id}
                    className="group flex items-center hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <div className="flex w-72 shrink-0 items-center justify-between gap-2 border-r border-slate-100 px-4 py-2.5 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => onSelectInitiative(item)}
                        className="min-w-0 text-left"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-semibold text-slate-400">
                            #{item.srNo}
                          </span>
                          <span
                            className={`rounded border px-1 py-0 text-[9px] font-semibold ${sheetStyle.className}`}
                          >
                            {sheetStyle.shortLabel}
                          </span>
                          <span className="truncate text-xs font-semibold text-slate-800 hover:text-indigo-600 dark:text-slate-100 dark:hover:text-indigo-400">
                            {item.initiativeName}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span>{item.ownerOrProject}</span>
                          <span>·</span>
                          <span>
                            {item.startParsed.formatted} → {item.plannedInfo.latestFormatted}
                          </span>
                        </div>
                      </button>

                      {!presentationMode && (
                        <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => onHideItem(item.id)}
                            title="Hide item"
                            className="rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-100"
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

                    <div
                      onClick={() => onSelectInitiative(item)}
                      className="relative h-12 flex-1 cursor-pointer"
                    >
                      {chartData.ticks.map((t, i) => (
                        <div
                          key={i}
                          className="absolute top-0 bottom-0 border-l border-slate-100 dark:border-slate-800/80"
                          style={{ left: `${t.leftPct}%` }}
                        />
                      ))}

                      {chartData.todayPct !== null && (
                        <div
                          className="absolute top-0 bottom-0 z-10 border-l-2 border-dashed border-indigo-400/70"
                          style={{ left: `${chartData.todayPct}%` }}
                        />
                      )}

                      {baselinePct !== null && item.plannedInfo.revisionCount > 0 && (
                        <div
                          className="absolute top-1/2 z-20 -translate-x-1/2 -translate-y-1/2"
                          style={{ left: `${baselinePct}%` }}
                          title={`Original Baseline: ${item.plannedInfo.baselineFormatted}`}
                        >
                          <span className="block h-3 w-3 rounded-full border-2 border-rose-500 bg-white shadow-xs dark:bg-slate-900" />
                        </div>
                      )}

                      {startPct !== null || endPct !== null ? (
                        <div
                          className={`absolute top-1/2 z-10 flex h-5 -translate-y-1/2 items-center rounded-full px-2 text-[10px] font-semibold text-white shadow-xs ${statusStyle.bar}`}
                          style={{ left: `${barLeft}%`, width: `${barWidth}%` }}
                        >
                          {item.plannedInfo.latestIso === null ? (
                            <span className="truncate">{item.plannedInfo.latestFormatted}</span>
                          ) : item.plannedInfo.slippageDays && item.plannedInfo.slippageDays > 0 ? (
                            <span className="inline-flex items-center gap-0.5 truncate">
                              <TrendingDown className="h-2.5 w-2.5 shrink-0" />+
                              {item.plannedInfo.slippageDays}d
                            </span>
                          ) : (
                            <span className="truncate">{item.currentStage}</span>
                          )}
                        </div>
                      ) : (
                        <div className="flex h-full items-center px-3 text-[11px] text-slate-400">
                          <Info className="mr-1 h-3 w-3" /> Dates TBD
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
