import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  EyeOff,
  History,
  MessageSquare,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  ComputedInitiative,
  DensityMode,
  InitiativeRow,
  OptionalColumnKey,
  SHEET2_GATES,
  SheetFilterMode,
  SheetNamesConfig,
  SheetSource,
  SortColumn,
  SortDirection,
  StageType,
  StatusType,
} from '../types/tracker';
import { getGateStatusForInitiative, parsePlannedEndDates, parseRemarks } from '../utils/parsers';
import {
  STAGE_ORDER,
  STATUS_ORDER,
  getSheetTagStyles,
  getStageStyles,
  getStatusStyles,
} from '../utils/styles';

interface TrackerTableProps {
  items: ComputedInitiative[];
  allCountInSheet: (sheet: SheetSource) => number;
  activeSheetMode: SheetFilterMode;
  density: DensityMode;
  visibleColumns: Set<OptionalColumnKey>;
  expandedIds: Set<string>;
  onToggleExpand: (id: string) => void;
  hideSubMilestones: boolean;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onHideItem: (id: string) => void;
  onDeleteItem: (item: ComputedInitiative) => void;
  onRenameInitiative: (id: string, newName: string) => void;
  onAddInitiative: (newRow: InitiativeRow) => void;
  onSelectInitiative: (item: ComputedInitiative) => void;
  sortColumn: SortColumn;
  sortDirection: SortDirection;
  onSort: (col: SortColumn) => void;
  searchQuery: string;
  presentationMode: boolean;
  sheetNames: SheetNamesConfig;
}

function highlightMatch(text: string, query: string): React.ReactNode {
  const q = query.trim();
  if (!q) return text;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    regex.test(part) ? (
      <mark
        key={i}
        className="rounded bg-amber-200/80 px-0.5 text-slate-900 dark:bg-amber-500/40 dark:text-amber-100"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

export const TrackerTable: React.FC<TrackerTableProps> = ({
  items,
  allCountInSheet,
  activeSheetMode,
  density,
  visibleColumns,
  expandedIds,
  onToggleExpand,
  hideSubMilestones,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onHideItem,
  onDeleteItem,
  onRenameInitiative,
  onAddInitiative,
  onSelectInitiative,
  sortColumn,
  sortDirection,
  onSort,
  searchQuery,
  presentationMode,
  sheetNames,
}) => {
  const padY = density === 'compact' ? 'py-2' : 'py-3';
  const textSize = density === 'compact' ? 'text-xs' : 'text-[13px]';

  // Inline rename state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState('');

  // Inline quick-add state
  const [isAdding, setIsAdding] = useState(false);
  const [newSheet, setNewSheet] = useState<SheetSource>('product');
  const [newSrNo, setNewSrNo] = useState('');
  const [newName, setNewName] = useState('');
  const [newOwner, setNewOwner] = useState('NPS PRO');
  const [newStage, setNewStage] = useState<StageType>('Req Gathering');
  const [newStatus, setNewStatus] = useState<StatusType>('On Track');
  const [newStartDate, setNewStartDate] = useState('');
  const [newPlannedEnd, setNewPlannedEnd] = useState('');

  const allSelected = items.length > 0 && items.every((i) => selectedIds.has(i.id));

  const activeGateColumns = useMemo(
    () => SHEET2_GATES.filter((g) => visibleColumns.has(`gate_${g.key}` as OptionalColumnKey)),
    [visibleColumns]
  );

  const openQuickAdd = () => {
    const defaultSheet: SheetSource = activeSheetMode === 'bsg' ? 'bsg' : 'product';
    setNewSheet(defaultSheet);
    setNewOwner(defaultSheet === 'bsg' ? 'BSG' : 'NPS PRO');
    setNewSrNo('');
    setNewName('');
    setNewStage('Req Gathering');
    setNewStatus('On Track');
    setNewStartDate('');
    setNewPlannedEnd('');
    setIsAdding(true);
  };

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    if (!trimmedName) return;
    const nextSr = newSrNo.trim() || String(allCountInSheet(newSheet) + 1);
    const row: InitiativeRow = {
      id: `${newSheet}-${Date.now()}`,
      srNo: nextSr,
      sheet: newSheet,
      initiativeName: trimmedName,
      ownerOrProject: newOwner.trim() || (newSheet === 'bsg' ? 'BSG' : 'NPS PRO'),
      currentStage: newStage,
      status: newStatus,
      startDateRaw: newStartDate.trim(),
      plannedEndRaw: newPlannedEnd.trim() || 'TBD',
      actualEndRaw: '',
      ageingRaw: '',
      devEffort: '',
      remarksRaw: '',
      blockerRaw: '',
      lastUpdate: '',
      nextMilestoneDateRaw: '',
      callNotes: '',
      subRows: [],
      gates: {},
    };
    onAddInitiative(row);
    setIsAdding(false);
    setNewName('');
  };

  const startEditName = (item: ComputedInitiative) => {
    setEditingId(item.id);
    setNameDraft(item.initiativeName);
  };

  const saveEditName = (id: string) => {
    const trimmed = nameDraft.trim();
    if (trimmed) {
      onRenameInitiative(id, trimmed);
    }
    setEditingId(null);
  };

  const SortHeader: React.FC<{ label: string; col: SortColumn; className?: string }> = ({
    label,
    col,
    className = '',
  }) => {
    const active = sortColumn === col;
    return (
      <th
        scope="col"
        className={`px-3 py-2.5 text-left text-[11px] font-semibold tracking-wider text-slate-500 uppercase select-none dark:text-slate-400 ${className}`}
      >
        <button
          type="button"
          onClick={() => onSort(col)}
          className="inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-slate-200"
        >
          <span>{label}</span>
          {active ? (
            sortDirection === 'asc' ? (
              <ArrowUp className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
            ) : (
              <ArrowDown className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
            )
          ) : (
            <ArrowUpDown className="h-3 w-3 opacity-35" />
          )}
        </button>
      </th>
    );
  };

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
      {/* Table Action Bar (Add Initiative in Dashboard View) */}
      {!presentationMode && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/60 px-4 py-2 no-print dark:border-slate-800 dark:bg-slate-900/80">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Click an initiative name to open details, or use the row icons to edit, hide, or delete.
          </span>
          {!isAdding && (
            <button
              type="button"
              onClick={openQuickAdd}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Initiative
            </button>
          )}
        </div>
      )}

      {/* Inline Quick-Add Initiative Bar */}
      {isAdding && !presentationMode && (
        <form
          onSubmit={handleQuickAddSubmit}
          className="border-b border-indigo-200 bg-indigo-50/50 px-4 py-3 no-print dark:border-indigo-900/60 dark:bg-indigo-950/30"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-bold tracking-wide text-indigo-900 uppercase dark:text-indigo-300">
              Add New Initiative
            </span>
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              title="Close"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
            <div className="sm:col-span-1">
              <label className="mb-0.5 block text-[10px] font-semibold text-slate-600 uppercase dark:text-slate-400">
                Sr
              </label>
              <input
                type="text"
                value={newSrNo}
                onChange={(e) => setNewSrNo(e.target.value)}
                placeholder="Auto"
                className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="mb-0.5 block text-[10px] font-semibold text-slate-600 uppercase dark:text-slate-400">
                Initiative Name *
              </label>
              <input
                type="text"
                required
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setIsAdding(false);
                }}
                placeholder="Enter initiative name..."
                className="w-full rounded-lg border border-indigo-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-indigo-500 focus:outline-hidden dark:border-indigo-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-0.5 block text-[10px] font-semibold text-slate-600 uppercase dark:text-slate-400">
                Sheet
              </label>
              <select
                value={newSheet}
                onChange={(e) => {
                  const s = e.target.value as SheetSource;
                  setNewSheet(s);
                  setNewOwner(s === 'bsg' ? 'BSG' : 'NPS PRO');
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="product">{sheetNames.product}</option>
                <option value="bsg">{sheetNames.bsg}</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-0.5 block text-[10px] font-semibold text-slate-600 uppercase dark:text-slate-400">
                Project / Owner
              </label>
              <input
                type="text"
                value={newOwner}
                onChange={(e) => setNewOwner(e.target.value)}
                placeholder="e.g., NPS PRO"
                className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-0.5 block text-[10px] font-semibold text-slate-600 uppercase dark:text-slate-400">
                Stage
              </label>
              <select
                value={newStage}
                onChange={(e) => setNewStage(e.target.value as StageType)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {STAGE_ORDER.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-0.5 block text-[10px] font-semibold text-slate-600 uppercase dark:text-slate-400">
                Status
              </label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as StatusType)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {STATUS_ORDER.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <div>
                <label className="mb-0.5 block text-[10px] font-semibold text-slate-600 uppercase dark:text-slate-400">
                  Start Date
                </label>
                <input
                  type="text"
                  value={newStartDate}
                  onChange={(e) => setNewStartDate(e.target.value)}
                  placeholder="e.g., 29-Nov-26"
                  className="w-32 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 focus:border-indigo-400 focus:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-0.5 block text-[10px] font-semibold text-slate-600 uppercase dark:text-slate-400">
                  Planned End
                </label>
                <input
                  type="text"
                  value={newPlannedEnd}
                  onChange={(e) => setNewPlannedEnd(e.target.value)}
                  placeholder="TBD or 15-Dec-26"
                  className="w-36 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 focus:border-indigo-400 focus:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newName.trim()}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-45"
              >
                <Plus className="h-3.5 w-3.5" />
                Save Initiative
              </button>
            </div>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <div className="p-12 text-center">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            No initiatives match the current visibility and filter settings.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Adjust your filters, restore hidden items from the bottom bar, or add a new initiative above.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50/95 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/95">
              <tr>
                {!presentationMode && (
                  <th className="w-9 px-3 py-2.5 no-print">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={onToggleSelectAll}
                      aria-label="Select all visible rows"
                      className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
                    />
                  </th>
                )}
                <SortHeader label="Sr" col="srNo" className="w-14" />
                <SortHeader label="Initiative" col="initiativeName" className="min-w-[240px]" />
                <SortHeader label="Project / Owner" col="ownerOrProject" className="min-w-[140px]" />
                {visibleColumns.has('source') && (
                  <th className="px-3 py-2.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                    Source
                  </th>
                )}
                <SortHeader label="Stage" col="currentStage" className="w-28" />
                <SortHeader label="Status" col="status" className="w-28" />
                {visibleColumns.has('startDate') && (
                  <SortHeader label="Start Date" col="startDate" className="w-28" />
                )}
                <SortHeader label="Planned End" col="plannedEndDate" className="min-w-[155px]" />
                {visibleColumns.has('actualEndDate') && (
                  <th className="min-w-[130px] px-3 py-2.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                    Actual End
                  </th>
                )}
                {visibleColumns.has('ageing') && (
                  <SortHeader label="Ageing" col="ageing" className="w-20" />
                )}
                {visibleColumns.has('devEffort') && (
                  <th className="w-24 px-3 py-2.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                    Dev Effort
                  </th>
                )}
                {visibleColumns.has('blocker') && (
                  <th className="min-w-[170px] px-3 py-2.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                    Blocker / Dependency
                  </th>
                )}
                <SortHeader label="Latest Remark" col="latestRemarkDate" className="min-w-[270px]" />
                {visibleColumns.has('lastUpdate') && (
                  <th className="w-24 px-3 py-2.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                    Last Update
                  </th>
                )}
                {visibleColumns.has('nextMilestone') && (
                  <th className="w-28 px-3 py-2.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                    Next Milestone
                  </th>
                )}
                {visibleColumns.has('callNotes') && (
                  <th className="min-w-[170px] px-3 py-2.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                    Call Notes
                  </th>
                )}
                {activeGateColumns.map((g) => (
                  <th
                    key={g.key}
                    className="min-w-[105px] px-2.5 py-2.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400"
                  >
                    {g.shortLabel}
                  </th>
                ))}
                {!presentationMode && (
                  <th className="w-24 px-3 py-2.5 text-right text-[11px] font-semibold tracking-wider text-slate-500 uppercase no-print dark:text-slate-400">
                    Actions
                  </th>
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {items.map((item) => {
                const hasSubRows = !hideSubMilestones && item.subRows.length > 0;
                const isExpanded = expandedIds.has(item.id);
                const statusStyle = getStatusStyles(item.status);
                const stageStyle = getStageStyles(item.currentStage);
                const sheetStyle = getSheetTagStyles(item.sheet, sheetNames);
                const isSelected = selectedIds.has(item.id);
                const isEditingName = editingId === item.id;

                const q = searchQuery.trim().toLowerCase();
                const matchedOlderRemark =
                  q &&
                  item.remarksList
                    .slice(1)
                    .find(
                      (r) =>
                        r.text.toLowerCase().includes(q) || r.dateLabel.toLowerCase().includes(q)
                    );

                return (
                  <React.Fragment key={item.id}>
                    <tr
                      className={`group transition-colors ${
                        isSelected
                          ? 'bg-indigo-50/40 dark:bg-indigo-950/30'
                          : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      {!presentationMode && (
                        <td className={`px-3 ${padY} align-top no-print`}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => onToggleSelect(item.id)}
                            aria-label={`Select ${item.initiativeName}`}
                            className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
                          />
                        </td>
                      )}

                      {/* Sr No. */}
                      <td
                        className={`px-3 ${padY} align-top text-xs font-semibold text-slate-500 tabular-nums dark:text-slate-400`}
                      >
                        {item.srNo}
                      </td>

                      {/* Initiative Name + Sub-row Chevron + Inline Edit */}
                      <td className={`px-3 ${padY} align-top`}>
                        <div className="flex items-start gap-1.5">
                          {hasSubRows ? (
                            <button
                              type="button"
                              onClick={() => onToggleExpand(item.id)}
                              aria-label={isExpanded ? 'Collapse sub-milestones' : 'Expand sub-milestones'}
                              className="mt-0.5 rounded p-0.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
                            >
                              {isExpanded ? (
                                <ChevronDown className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5" />
                              )}
                            </button>
                          ) : (
                            <span className="w-4.5 shrink-0" />
                          )}
                          <div className="min-w-0 flex-1">
                            {isEditingName && !presentationMode ? (
                              <div className="flex items-center gap-1">
                                <input
                                  type="text"
                                  value={nameDraft}
                                  onChange={(e) => setNameDraft(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      saveEditName(item.id);
                                    }
                                    if (e.key === 'Escape') {
                                      setEditingId(null);
                                    }
                                  }}
                                  autoFocus
                                  aria-label={`Edit initiative name for ${item.initiativeName}`}
                                  className="min-w-[160px] flex-1 rounded border border-indigo-400 bg-white px-2 py-0.5 text-xs font-semibold text-slate-900 focus:outline-hidden dark:border-indigo-600 dark:bg-slate-800 dark:text-white"
                                />
                                <button
                                  type="button"
                                  onClick={() => saveEditName(item.id)}
                                  disabled={!nameDraft.trim()}
                                  title="Save name"
                                  className="rounded bg-emerald-600 p-1 text-white hover:bg-emerald-700 disabled:opacity-40"
                                >
                                  <Check className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingId(null)}
                                  title="Cancel"
                                  className="rounded border border-slate-200 bg-white p-1 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-start gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onSelectInitiative(item)}
                                  className={`text-left font-semibold text-slate-900 hover:text-indigo-600 dark:text-slate-100 dark:hover:text-indigo-400 ${textSize}`}
                                >
                                  {highlightMatch(item.initiativeName, searchQuery)}
                                </button>
                                {!presentationMode && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      startEditName(item);
                                    }}
                                    title="Edit initiative name"
                                    aria-label={`Edit ${item.initiativeName}`}
                                    className="mt-0.5 shrink-0 rounded p-0.5 text-slate-400 opacity-30 transition-opacity group-hover:opacity-100 hover:bg-slate-200/80 hover:text-indigo-600 dark:hover:bg-slate-700 dark:hover:text-indigo-400"
                                  >
                                    <Pencil className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            )}
                            {hasSubRows && (
                              <div className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                                {item.subRows.length} phases ({item.subRows.map((s) => s.phaseName).join(' · ')})
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Project / Task-Owner */}
                      <td className={`px-3 ${padY} align-top`}>
                        <div className="flex flex-col items-start gap-1">
                          <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                            {highlightMatch(item.ownerOrProject, searchQuery)}
                          </span>
                          {!visibleColumns.has('source') && (
                            <span
                              className={`rounded border px-1.5 py-0 text-[10px] font-medium ${sheetStyle.className}`}
                            >
                              {sheetStyle.label}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Optional Source Column */}
                      {visibleColumns.has('source') && (
                        <td className={`px-3 ${padY} align-top`}>
                          <span
                            className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-semibold ${sheetStyle.className}`}
                          >
                            {sheetStyle.label}
                          </span>
                        </td>
                      )}

                      {/* Current Stage */}
                      <td className={`px-3 ${padY} align-top`}>
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${stageStyle}`}
                        >
                          {item.currentStage}
                        </span>
                      </td>

                      {/* Status */}
                      <td className={`px-3 ${padY} align-top`}>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${statusStyle.badge}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
                          {statusStyle.label}
                        </span>
                      </td>

                      {/* Start Date */}
                      {visibleColumns.has('startDate') && (
                        <td
                          className={`px-3 ${padY} align-top text-xs text-slate-600 tabular-nums whitespace-nowrap dark:text-slate-300`}
                        >
                          {item.startParsed.formatted}
                        </td>
                      )}

                      {/* Planned End Date */}
                      <td className={`px-3 ${padY} align-top`}>
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`text-xs font-medium tabular-nums whitespace-nowrap ${
                              item.plannedInfo.statusKind === 'tbd' ||
                              item.plannedInfo.statusKind === 'awaited'
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            {item.plannedInfo.latestFormatted}
                          </span>
                          {item.plannedInfo.revisionCount > 0 && (
                            <button
                              type="button"
                              onClick={() => onSelectInitiative(item)}
                              title={`Original Baseline: ${item.plannedInfo.baselineFormatted} (${item.plannedInfo.history
                                .map((h) => h.formatted)
                                .join(' → ')})`}
                              className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-900/60"
                            >
                              <RotateCcw className="h-2.5 w-2.5" />
                              <span>{item.plannedInfo.revisionCount} rev</span>
                              {item.plannedInfo.slippageDays !== null &&
                                item.plannedInfo.slippageDays > 0 && (
                                  <span className="text-rose-700 dark:text-rose-400">
                                    +{item.plannedInfo.slippageDays}d
                                  </span>
                                )}
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Actual End Date */}
                      {visibleColumns.has('actualEndDate') && (
                        <td className={`px-3 ${padY} align-top`}>
                          <div className="flex flex-col items-start gap-0.5">
                            <span className="text-xs text-slate-700 tabular-nums whitespace-nowrap dark:text-slate-300">
                              {item.actualParsed.formatted}
                            </span>
                            {item.deliveryDelta && (
                              <span
                                className={`rounded px-1.5 py-0 text-[10px] font-semibold ${
                                  item.deliveryDelta.kind === 'early'
                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                    : item.deliveryDelta.kind === 'late'
                                    ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                                }`}
                              >
                                {item.deliveryDelta.label}
                              </span>
                            )}
                          </div>
                        </td>
                      )}

                      {/* Ageing */}
                      {visibleColumns.has('ageing') && (
                        <td
                          className={`px-3 ${padY} align-top text-xs text-slate-600 tabular-nums dark:text-slate-300`}
                        >
                          {item.ageingDays !== null ? (
                            <span
                              title={
                                item.ageingIsComputed
                                  ? 'Computed from Start Date to Actual End / Review Date'
                                  : 'Recorded Ageing'
                              }
                            >
                              {item.ageingDays}d
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                      )}

                      {/* Dev Effort */}
                      {visibleColumns.has('devEffort') && (
                        <td
                          className={`px-3 ${padY} align-top text-xs text-slate-600 tabular-nums dark:text-slate-300`}
                        >
                          {item.devEffort || '—'}
                        </td>
                      )}

                      {/* Blocker */}
                      {visibleColumns.has('blocker') && (
                        <td className={`px-3 ${padY} align-top`}>
                          {item.blockerInfo ? (
                            <button
                              type="button"
                              onClick={() => onSelectInitiative(item)}
                              className="inline-flex max-w-[190px] items-start gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-left text-[11px] text-rose-900 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200 dark:hover:bg-rose-900/60"
                            >
                              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-rose-600 dark:text-rose-400" />
                              <span className="line-clamp-2">
                                {item.blockerInfo.owner && (
                                  <strong className="font-semibold">{item.blockerInfo.owner}: </strong>
                                )}
                                {item.blockerInfo.summary}
                              </span>
                            </button>
                          ) : item.inferredDependency ? (
                            <button
                              type="button"
                              onClick={() => onSelectInitiative(item)}
                              title="Detected from remarks (click to inspect or promote)"
                              className="inline-flex max-w-[190px] items-center gap-1 rounded border border-amber-200/80 bg-amber-50/70 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-900/60"
                            >
                              <AlertTriangle className="h-2.5 w-2.5 shrink-0 text-amber-600 dark:text-amber-400" />
                              <span className="truncate">Dep: {item.inferredDependency.owner}</span>
                            </button>
                          ) : (
                            <span className="text-xs text-slate-300 dark:text-slate-700">—</span>
                          )}
                        </td>
                      )}

                      {/* Smart Remarks Preview */}
                      <td className={`px-3 ${padY} align-top`}>
                        <button
                          type="button"
                          onClick={() => onSelectInitiative(item)}
                          className="group/rem flex w-full flex-col items-start gap-1 text-left"
                        >
                          {item.latestRemark ? (
                            <div className="flex w-full items-start gap-1.5">
                              <span className="mt-0.5 shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-300">
                                {item.latestRemark.dateLabel}
                              </span>
                              <span className="line-clamp-2 flex-1 text-xs leading-snug text-slate-700 group-hover/rem:text-indigo-700 dark:text-slate-300 dark:group-hover/rem:text-indigo-400">
                                {highlightMatch(item.latestRemark.text, searchQuery)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400 italic dark:text-slate-500">
                              No remarks logged
                            </span>
                          )}

                          <div className="flex flex-wrap items-center gap-1.5">
                            {item.olderRemarksCount > 0 && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                                <History className="h-2.5 w-2.5" />+{item.olderRemarksCount} older
                              </span>
                            )}
                            {item.isStale && (
                              <span
                                title={
                                  item.daysSinceLastRemark !== null
                                    ? `Latest remark is ${item.daysSinceLastRemark} days old (>7 days)`
                                    : 'Active initiative has no dated remark'
                                }
                                className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                              >
                                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                                Stale Update
                              </span>
                            )}
                            {matchedOlderRemark && (
                              <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-900 dark:bg-amber-900/60 dark:text-amber-200">
                                Match in {matchedOlderRemark.dateLabel}
                              </span>
                            )}
                          </div>
                        </button>
                      </td>

                      {/* Last Update */}
                      {visibleColumns.has('lastUpdate') && (
                        <td className={`px-3 ${padY} align-top`}>
                          {item.lastUpdate ? (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              {item.lastUpdate}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-300 dark:text-slate-700">—</span>
                          )}
                        </td>
                      )}

                      {/* Next Milestone */}
                      {visibleColumns.has('nextMilestone') && (
                        <td className={`px-3 ${padY} align-top whitespace-nowrap`}>
                          {item.nextMilestoneParsed.raw ? (
                            <span
                              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium tabular-nums ${
                                item.nextMilestoneUrgency === 'overdue'
                                  ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                  : item.nextMilestoneUrgency === 'due-soon'
                                  ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                  : 'text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {(item.nextMilestoneUrgency === 'overdue' ||
                                item.nextMilestoneUrgency === 'due-soon') && (
                                <Clock className="h-3 w-3" />
                              )}
                              {item.nextMilestoneParsed.formatted}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-300 dark:text-slate-700">—</span>
                          )}
                        </td>
                      )}

                      {/* Call Notes */}
                      {visibleColumns.has('callNotes') && (
                        <td className={`px-3 ${padY} align-top`}>
                          {item.callNotes ? (
                            <span className="line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                              {item.callNotes}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-300 dark:text-slate-700">—</span>
                          )}
                        </td>
                      )}

                      {/* Optional Gate Columns */}
                      {activeGateColumns.map((g) => {
                        if (item.sheet !== 'bsg') {
                          return (
                            <td
                              key={g.key}
                              className={`px-2.5 ${padY} align-top text-xs text-slate-300 dark:text-slate-700`}
                            >
                              —
                            </td>
                          );
                        }
                        const gate = getGateStatusForInitiative(item, g.key);
                        return (
                          <td key={g.key} className={`px-2.5 ${padY} align-top`}>
                            <span
                              className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-medium ${
                                gate.state === 'done'
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : gate.state === 'active'
                                  ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                                  : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                              }`}
                            >
                              {gate.value}
                            </span>
                          </td>
                        );
                      })}

                      {/* Row Actions */}
                      {!presentationMode && (
                        <td className={`px-3 ${padY} align-top text-right no-print`}>
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => onSelectInitiative(item)}
                              title="View History & Details"
                              className="rounded p-1 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-400"
                            >
                              <MessageSquare className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => startEditName(item)}
                              title="Edit initiative name"
                              className="rounded p-1 text-slate-400 opacity-35 group-hover:opacity-100 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-400"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onHideItem(item.id)}
                              title="Hide line item during review"
                              className="rounded p-1 text-slate-400 opacity-35 group-hover:opacity-100 hover:bg-slate-200/80 hover:text-slate-800 dark:hover:bg-slate-700 dark:hover:text-slate-100"
                            >
                              <EyeOff className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteItem(item)}
                              title="Delete initiative"
                              aria-label={`Delete ${item.initiativeName}`}
                              className="rounded p-1 text-slate-400 opacity-35 group-hover:opacity-100 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>

                    {/* Nested Sub-Milestone Rows */}
                    {hasSubRows &&
                      isExpanded &&
                      item.subRows.map((sub) => {
                        const subPlanned = parsePlannedEndDates(sub.plannedEndRaw);
                        const subStart = parsePlannedEndDates(sub.startDateRaw);
                        const subRemarks = parseRemarks(sub.remarksRaw);
                        const subLatest = subRemarks[0];
                        const subStatusStyle = getStatusStyles(sub.status);
                        const subStageStyle = getStageStyles(sub.currentStage);

                        return (
                          <tr
                            key={sub.id}
                            className="bg-slate-50/70 text-slate-600 dark:bg-slate-800/40 dark:text-slate-300"
                          >
                            {!presentationMode && <td className="px-3 py-1.5 no-print" />}
                            <td className="px-3 py-1.5 text-[11px] text-slate-400">↳</td>
                            <td className="px-3 py-1.5 pl-9">
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                                <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                                {sub.phaseName}
                              </span>
                            </td>
                            <td className="px-3 py-1.5 text-[11px] text-slate-400">—</td>
                            {visibleColumns.has('source') && (
                              <td className="px-3 py-1.5 text-[11px] text-slate-400">Phase</td>
                            )}
                            <td className="px-3 py-1.5">
                              {sub.currentStage ? (
                                <span
                                  className={`inline-flex rounded border px-1.5 py-0.5 text-[10px] font-medium ${subStageStyle}`}
                                >
                                  {sub.currentStage}
                                </span>
                              ) : (
                                <span className="text-[11px] text-slate-400">—</span>
                              )}
                            </td>
                            <td className="px-3 py-1.5">
                              {sub.status ? (
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${subStatusStyle.badge}`}
                                >
                                  <span className={`h-1.5 w-1.5 rounded-full ${subStatusStyle.dot}`} />
                                  {subStatusStyle.label}
                                </span>
                              ) : (
                                <span className="text-[11px] text-slate-400">—</span>
                              )}
                            </td>
                            {visibleColumns.has('startDate') && (
                              <td className="px-3 py-1.5 text-[11px] text-slate-600 tabular-nums dark:text-slate-300">
                                {subStart.latestFormatted}
                                {subStart.revisionCount > 0 && (
                                  <span className="ml-1 text-[10px] text-amber-700 dark:text-amber-400">
                                    ({subStart.revisionCount} rev)
                                  </span>
                                )}
                              </td>
                            )}
                            <td className="px-3 py-1.5 text-[11px] text-slate-700 tabular-nums dark:text-slate-200">
                              <span>{subPlanned.latestFormatted}</span>
                              {subPlanned.revisionCount > 0 && (
                                <span className="ml-1.5 rounded bg-amber-100 px-1 py-0 text-[10px] font-medium text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                                  ↻ {subPlanned.revisionCount}
                                </span>
                              )}
                            </td>
                            {visibleColumns.has('actualEndDate') && (
                              <td className="px-3 py-1.5 text-[11px] text-slate-400">—</td>
                            )}
                            {visibleColumns.has('ageing') && (
                              <td className="px-3 py-1.5 text-[11px] text-slate-400">—</td>
                            )}
                            {visibleColumns.has('devEffort') && (
                              <td className="px-3 py-1.5 text-[11px] text-slate-400">—</td>
                            )}
                            {visibleColumns.has('blocker') && (
                              <td className="px-3 py-1.5 text-[11px] text-slate-400">—</td>
                            )}
                            <td className="px-3 py-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                              {subLatest ? (
                                <span>
                                  <strong className="mr-1 rounded bg-slate-200/70 px-1 py-0 text-[10px] font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                                    {subLatest.dateLabel}
                                  </strong>
                                  {subLatest.text}
                                </span>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                            {visibleColumns.has('lastUpdate') && (
                              <td className="px-3 py-1.5 text-[11px] text-slate-400">—</td>
                            )}
                            {visibleColumns.has('nextMilestone') && (
                              <td className="px-3 py-1.5 text-[11px] text-slate-400">—</td>
                            )}
                            {visibleColumns.has('callNotes') && (
                              <td className="px-3 py-1.5 text-[11px] text-slate-400">—</td>
                            )}
                            {activeGateColumns.map((g) => (
                              <td key={g.key} className="px-2.5 py-1.5 text-[11px] text-slate-300 dark:text-slate-700">
                                —
                              </td>
                            ))}
                            {!presentationMode && <td className="px-3 py-1.5 no-print" />}
                          </tr>
                        );
                      })}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
