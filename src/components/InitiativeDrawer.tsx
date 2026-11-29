import React, { useEffect, useRef, useState } from 'react';
import {
  AlertOctagon,
  Calendar,
  Check,
  Clock,
  EyeOff,
  FileText,
  History,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  ComputedInitiative,
  InitiativeAnnotationPatch,
  SHEET2_GATES,
  SheetNamesConfig,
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
import { ConfirmDialog } from './ConfirmDialog';

interface PendingConfirm {
  title: string;
  message: string;
  detail?: string;
  confirmLabel?: string;
  onConfirm: () => void;
}

interface InitiativeDrawerProps {
  item: ComputedInitiative | null;
  onClose: () => void;
  onUpdateAnnotations: (id: string, patch: InitiativeAnnotationPatch) => void;
  onHideItem: (id: string) => void;
  onDeleteItem: (id: string) => void;
  presentationMode: boolean;
  sheetNames: SheetNamesConfig;
}

export const InitiativeDrawer: React.FC<InitiativeDrawerProps> = ({
  item,
  onClose,
  onUpdateAnnotations,
  onHideItem,
  onDeleteItem,
  presentationMode,
  sheetNames,
}) => {
  const [editMode, setEditMode] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [stageDraft, setStageDraft] = useState<StageType>('Req Gathering');
  const [statusDraft, setStatusDraft] = useState<StatusType>('On Track');
  const [startDateDraft, setStartDateDraft] = useState('');
  const [plannedEndDraft, setPlannedEndDraft] = useState('');
  const [actualEndDraft, setActualEndDraft] = useState('');
  const [devEffortDraft, setDevEffortDraft] = useState('');
  const [lastUpdateDraft, setLastUpdateDraft] = useState('');
  const [nextMilestoneDraft, setNextMilestoneDraft] = useState('');

  const [blockerDraft, setBlockerDraft] = useState('');
  const [callNotesDraft, setCallNotesDraft] = useState('');
  const [newRemarkDraft, setNewRemarkDraft] = useState('');
  const [editingRemarkId, setEditingRemarkId] = useState<string | null>(null);
  const [remarkDateDraft, setRemarkDateDraft] = useState('');
  const [remarkTextDraft, setRemarkTextDraft] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);

  const prevItemIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!item) {
      prevItemIdRef.current = null;
      setPendingConfirm(null);
      return;
    }
    const isNewItem = prevItemIdRef.current !== item.id;
    prevItemIdRef.current = item.id;

    if (isNewItem) {
      setEditMode(false);
      setEditingName(false);
      setNewRemarkDraft('');
      setEditingRemarkId(null);
      setSavedNotice(false);
      setPendingConfirm(null);
    }

    setNameDraft(item.initiativeName);
    setStageDraft(item.currentStage);
    setStatusDraft(item.status);
    setStartDateDraft(item.startDateRaw);
    setPlannedEndDraft(item.plannedEndRaw);
    setActualEndDraft(item.actualEndRaw);
    setDevEffortDraft(item.devEffort);
    setLastUpdateDraft(item.lastUpdate);
    setNextMilestoneDraft(item.nextMilestoneDateRaw);
    setBlockerDraft(item.blockerRaw);
    setCallNotesDraft(item.callNotes);
  }, [item]);

  if (!item) return null;

  const statusStyle = getStatusStyles(item.status);
  const stageStyle = getStageStyles(item.currentStage);
  const sheetStyle = getSheetTagStyles(item.sheet, sheetNames);

  const serializeRemarks = (
    entries: Array<{ dateLabel: string; text: string; isUndated: boolean }>
  ) =>
    entries
      .map((e) => {
        const d = e.dateLabel.trim();
        const t = e.text.trim();
        if (!e.isUndated && d && d.toLowerCase() !== 'note') {
          return `${d}: ${t}`;
        }
        return t;
      })
      .filter(Boolean)
      .join('\n');

  const handleSaveHeaderName = () => {
    const trimmed = nameDraft.trim();
    if (!trimmed) return;
    if (trimmed !== item.initiativeName) {
      onUpdateAnnotations(item.id, { initiativeName: trimmed });
    }
    setEditingName(false);
  };

  const handleAddSingleRemark = () => {
    const trimmed = newRemarkDraft.trim();
    if (!trimmed) return;
    onUpdateAnnotations(item.id, { newRemarkLine: trimmed });
    setNewRemarkDraft('');
  };

  const handleStartEditRemark = (entry: { id: string; dateLabel: string; text: string }) => {
    setEditingRemarkId(entry.id);
    setRemarkDateDraft(entry.dateLabel);
    setRemarkTextDraft(entry.text);
  };

  const handleSaveEditedRemark = (entryId: string) => {
    const nextList = item.remarksList.map((entry) => {
      if (entry.id !== entryId) return entry;
      const cleanDate = remarkDateDraft.trim();
      const isUndated = !cleanDate || cleanDate.toLowerCase() === 'note';
      return {
        ...entry,
        dateLabel: isUndated ? 'Note' : cleanDate,
        text: remarkTextDraft.trim(),
        isUndated,
      };
    });
    onUpdateAnnotations(item.id, { remarksRaw: serializeRemarks(nextList) });
    setEditingRemarkId(null);
  };

  const handleRequestDeleteRemark = (entry: { id: string; dateLabel: string; text: string }) => {
    setPendingConfirm({
      title: 'Delete Comment / Remark?',
      message: 'Are you sure you want to delete this remark from the activity timeline?',
      detail: `${entry.dateLabel}: ${entry.text}`,
      confirmLabel: 'Delete Remark',
      onConfirm: () => {
        const nextList = item.remarksList.filter((r) => r.id !== entry.id);
        onUpdateAnnotations(item.id, { remarksRaw: serializeRemarks(nextList) });
        if (editingRemarkId === entry.id) {
          setEditingRemarkId(null);
        }
        setPendingConfirm(null);
      },
    });
  };

  const handleRequestDeleteField = (
    fieldLabel: string,
    currentDisplay: string,
    patch: InitiativeAnnotationPatch,
    clearLocalDraft?: () => void
  ) => {
    setPendingConfirm({
      title: `Delete ${fieldLabel}?`,
      message: `Are you sure you want to delete "${fieldLabel}" from "${item.initiativeName}"?`,
      detail: currentDisplay,
      confirmLabel: `Delete ${fieldLabel}`,
      onConfirm: () => {
        onUpdateAnnotations(item.id, patch);
        clearLocalDraft?.();
        setPendingConfirm(null);
      },
    });
  };

  const handleRequestDeletePlannedRevision = (idx: number, formattedLabel: string) => {
    const tokens = item.plannedEndRaw
      .split(/\r?\n|→|->/)
      .map((s) => s.trim())
      .filter(Boolean);
    const nextRaw = tokens.filter((_, i) => i !== idx).join('\n');
    setPendingConfirm({
      title: 'Delete Planned End Date?',
      message: `Are you sure you want to remove "${formattedLabel}" from the planned end date history?`,
      detail: `Planned End revision: ${formattedLabel}`,
      confirmLabel: 'Delete Date',
      onConfirm: () => {
        onUpdateAnnotations(item.id, { plannedEndRaw: nextRaw });
        setPlannedEndDraft(nextRaw);
        setPendingConfirm(null);
      },
    });
  };

  const commitSave = () => {
    const cleanedName = nameDraft.trim() || item.initiativeName;
    onUpdateAnnotations(item.id, {
      initiativeName: cleanedName,
      currentStage: stageDraft,
      status: statusDraft,
      startDateRaw: startDateDraft,
      plannedEndRaw: plannedEndDraft,
      actualEndRaw: actualEndDraft,
      devEffort: devEffortDraft,
      lastUpdate: lastUpdateDraft,
      nextMilestoneDateRaw: nextMilestoneDraft,
      blockerRaw: blockerDraft,
      callNotes: callNotesDraft,
      newRemarkLine: newRemarkDraft.trim() || undefined,
    });
    setNewRemarkDraft('');
    setEditMode(false);
    setEditingName(false);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleSave = () => {
    const clearedFields: string[] = [];
    if (item.startDateRaw.trim() && !startDateDraft.trim()) clearedFields.push('Start Date');
    if (item.plannedEndRaw.trim() && !plannedEndDraft.trim()) clearedFields.push('Planned End Date');
    if (item.actualEndRaw.trim() && !actualEndDraft.trim()) clearedFields.push('Actual End Date');
    if (item.nextMilestoneDateRaw.trim() && !nextMilestoneDraft.trim()) {
      clearedFields.push('Next Milestone Date');
    }
    if (item.blockerRaw.trim() && !blockerDraft.trim()) clearedFields.push('Blocker Note');
    if (item.callNotes.trim() && !callNotesDraft.trim()) clearedFields.push('Leadership Call Notes');

    if (clearedFields.length > 0) {
      setPendingConfirm({
        title: 'Confirm Deletion of Cleared Fields?',
        message: `You cleared existing data that will be permanently deleted on save: ${clearedFields.join(', ')}.`,
        confirmLabel: 'Confirm & Save',
        onConfirm: () => {
          setPendingConfirm(null);
          commitSave();
        },
      });
      return;
    }

    commitSave();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-xs no-print">
      <div className="flex h-full w-full max-w-2xl flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="border-b border-slate-200 bg-slate-50/70 px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  Sr #{item.srNo}
                </span>
                <span
                  className={`rounded border px-2 py-0.5 text-xs font-semibold ${sheetStyle.className}`}
                >
                  {sheetStyle.label}
                </span>
                <span className={`rounded border px-2 py-0.5 text-xs font-medium ${stageStyle}`}>
                  {item.currentStage}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusStyle.badge}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
                  {statusStyle.label}
                </span>
              </div>

              {editingName && !presentationMode ? (
                <div className="mt-2 flex items-center gap-1.5">
                  <input
                    type="text"
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSaveHeaderName();
                      }
                      if (e.key === 'Escape') {
                        setNameDraft(item.initiativeName);
                        setEditingName(false);
                      }
                    }}
                    autoFocus
                    aria-label="Initiative Name"
                    className="min-w-0 flex-1 rounded-lg border border-indigo-300 bg-white px-2.5 py-1 font-display text-base font-bold text-slate-900 focus:border-indigo-500 focus:outline-hidden dark:border-indigo-700 dark:bg-slate-800 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={handleSaveHeaderName}
                    disabled={!nameDraft.trim()}
                    title="Save initiative name"
                    className="rounded-lg bg-emerald-600 p-1.5 text-white hover:bg-emerald-700 disabled:opacity-40"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNameDraft(item.initiativeName);
                      setEditingName(false);
                    }}
                    title="Cancel"
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="group/title mt-2 flex items-center gap-1.5">
                  <h2
                    onClick={() => {
                      if (!presentationMode) {
                        setNameDraft(item.initiativeName);
                        setEditingName(true);
                      }
                    }}
                    title={presentationMode ? undefined : 'Click to edit initiative name'}
                    className={`font-display text-lg font-bold text-slate-900 dark:text-white ${
                      presentationMode ? '' : 'cursor-pointer hover:text-indigo-700 dark:hover:text-indigo-300'
                    }`}
                  >
                    {item.initiativeName}
                  </h2>
                  {!presentationMode && (
                    <button
                      type="button"
                      onClick={() => {
                        setNameDraft(item.initiativeName);
                        setEditingName(true);
                      }}
                      title="Edit initiative name"
                      aria-label="Edit initiative name"
                      className="rounded p-1 text-slate-400 opacity-70 transition-opacity group-hover/title:opacity-100 hover:bg-slate-200/70 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}

              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Project / Task-Owner:{' '}
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {item.ownerOrProject}
                </span>
                {item.devEffort && (
                  <>
                    {' '}
                    · Dev Effort:{' '}
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {item.devEffort}
                    </span>
                  </>
                )}
                {item.ageingDays !== null && (
                  <>
                    {' '}
                    · Ageing:{' '}
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {item.ageingDays} days {item.ageingIsComputed ? '(computed)' : ''}
                    </span>
                  </>
                )}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {!presentationMode && (
                <>
                  <button
                    type="button"
                    onClick={() => setEditMode((e) => !e)}
                    title="Edit Name, Stage, Status & Dates"
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                      editMode
                        ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    {editMode ? 'Editing' : 'Edit Fields'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onHideItem(item.id);
                      onClose();
                    }}
                    title="Hide from review"
                    className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <EyeOff className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPendingConfirm({
                        title: 'Delete Initiative?',
                        message: `Are you sure you want to permanently remove "${item.initiativeName}" (Sr #${item.srNo}) from the dashboard?`,
                        confirmLabel: 'Delete Initiative',
                        onConfirm: () => {
                          setPendingConfirm(null);
                          onDeleteItem(item.id);
                          onClose();
                        },
                      })
                    }
                    title="Delete initiative from dashboard"
                    className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-rose-800 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Inline Field Editor (When Edit Mode Active) */}
          {editMode && !presentationMode && (
            <div className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/20">
              <div className="text-xs font-bold tracking-wide text-indigo-900 uppercase dark:text-indigo-300">
                Update Initiative Details, Status &amp; Dates
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Initiative Name
                </label>
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  placeholder="Enter initiative name"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    Current Stage
                  </label>
                  <select
                    value={stageDraft}
                    onChange={(e) => setStageDraft(e.target.value as StageType)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {STAGE_ORDER.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    Status
                  </label>
                  <select
                    value={statusDraft}
                    onChange={(e) => setStatusDraft(e.target.value as StatusType)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {STATUS_ORDER.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      Start Date
                    </label>
                    {startDateDraft.trim() && (
                      <button
                        type="button"
                        onClick={() =>
                          handleRequestDeleteField(
                            'Start Date',
                            startDateDraft,
                            { startDateRaw: '' },
                            () => setStartDateDraft('')
                          )
                        }
                        title="Delete Start Date"
                        className="rounded p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={startDateDraft}
                    onChange={(e) => setStartDateDraft(e.target.value)}
                    placeholder="e.g., 16-Nov-26"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      Actual End Date
                    </label>
                    {actualEndDraft.trim() && (
                      <button
                        type="button"
                        onClick={() =>
                          handleRequestDeleteField(
                            'Actual End Date',
                            actualEndDraft,
                            { actualEndRaw: '' },
                            () => setActualEndDraft('')
                          )
                        }
                        title="Delete Actual End Date"
                        className="rounded p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={actualEndDraft}
                    onChange={(e) => setActualEndDraft(e.target.value)}
                    placeholder="e.g., 28-Nov-26"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    Dev Effort
                  </label>
                  <input
                    type="text"
                    value={devEffortDraft}
                    onChange={(e) => setDevEffortDraft(e.target.value)}
                    placeholder="e.g., 25"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    Last Update Tag
                  </label>
                  <input
                    type="text"
                    value={lastUpdateDraft}
                    onChange={(e) => setLastUpdateDraft(e.target.value)}
                    placeholder="e.g., PRD"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="sm:col-span-3">
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      Next Milestone Date
                    </label>
                    {nextMilestoneDraft.trim() && (
                      <button
                        type="button"
                        onClick={() =>
                          handleRequestDeleteField(
                            'Next Milestone Date',
                            nextMilestoneDraft,
                            { nextMilestoneDateRaw: '' },
                            () => setNextMilestoneDraft('')
                          )
                        }
                        title="Delete Next Milestone Date"
                        className="rounded p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={nextMilestoneDraft}
                    onChange={(e) => setNextMilestoneDraft(e.target.value)}
                    placeholder="e.g., 15-Dec-26"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    Planned End Date History (put one date per line to track revisions)
                  </label>
                  {plannedEndDraft.trim() && (
                    <button
                      type="button"
                      onClick={() =>
                        handleRequestDeleteField(
                          'Planned End Date History',
                          plannedEndDraft,
                          { plannedEndRaw: '' },
                          () => setPlannedEndDraft('')
                        )
                      }
                      title="Delete Planned End Dates"
                      className="rounded p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
                <textarea
                  rows={2}
                  value={plannedEndDraft}
                  onChange={(e) => setPlannedEndDraft(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          )}

          {/* Key Dates */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="group/date relative rounded-lg border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center justify-between gap-1">
                <div className="text-[11px] font-semibold text-slate-500 uppercase dark:text-slate-400">
                  Start Date
                </div>
                {!presentationMode && item.startDateRaw.trim() && (
                  <button
                    type="button"
                    onClick={() =>
                      handleRequestDeleteField(
                        'Start Date',
                        item.startParsed.formatted,
                        { startDateRaw: '' },
                        () => setStartDateDraft('')
                      )
                    }
                    title="Delete Start Date"
                    className="rounded p-0.5 text-slate-400 opacity-0 transition-opacity group-hover/date:opacity-100 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-900 tabular-nums dark:text-white">
                {item.startParsed.formatted}
              </div>
            </div>

            <div className="group/date relative rounded-lg border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center justify-between gap-1">
                <div className="text-[11px] font-semibold text-slate-500 uppercase dark:text-slate-400">
                  Planned End
                </div>
                {!presentationMode && item.plannedEndRaw.trim() && (
                  <button
                    type="button"
                    onClick={() =>
                      handleRequestDeleteField(
                        'Planned End Date',
                        item.plannedInfo.latestFormatted,
                        { plannedEndRaw: '' },
                        () => setPlannedEndDraft('')
                      )
                    }
                    title="Delete Planned End Date"
                    className="rounded p-0.5 text-slate-400 opacity-0 transition-opacity group-hover/date:opacity-100 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-900 tabular-nums dark:text-white">
                {item.plannedInfo.latestFormatted}
              </div>
            </div>

            <div className="group/date relative rounded-lg border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center justify-between gap-1">
                <div className="text-[11px] font-semibold text-slate-500 uppercase dark:text-slate-400">
                  Actual End
                </div>
                {!presentationMode && item.actualEndRaw.trim() && (
                  <button
                    type="button"
                    onClick={() =>
                      handleRequestDeleteField(
                        'Actual End Date',
                        item.actualParsed.formatted,
                        { actualEndRaw: '' },
                        () => setActualEndDraft('')
                      )
                    }
                    title="Delete Actual End Date"
                    className="rounded p-0.5 text-slate-400 opacity-0 transition-opacity group-hover/date:opacity-100 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-900 tabular-nums dark:text-white">
                <span>{item.actualParsed.formatted}</span>
                {item.deliveryDelta && (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      item.deliveryDelta.kind === 'early'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                        : item.deliveryDelta.kind === 'late'
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {item.deliveryDelta.label}
                  </span>
                )}
              </div>
            </div>

            <div className="group/date relative rounded-lg border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center justify-between gap-1">
                <div className="text-[11px] font-semibold text-slate-500 uppercase dark:text-slate-400">
                  Next Milestone
                </div>
                {!presentationMode && item.nextMilestoneDateRaw.trim() && (
                  <button
                    type="button"
                    onClick={() =>
                      handleRequestDeleteField(
                        'Next Milestone Date',
                        item.nextMilestoneParsed.formatted,
                        { nextMilestoneDateRaw: '' },
                        () => setNextMilestoneDraft('')
                      )
                    }
                    title="Delete Next Milestone Date"
                    className="rounded p-0.5 text-slate-400 opacity-0 transition-opacity group-hover/date:opacity-100 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-900 tabular-nums dark:text-white">
                {item.nextMilestoneParsed.formatted}
                {item.lastUpdate && (
                  <span className="ml-1.5 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                    {item.lastUpdate}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Pinned Blocker & Call Notes */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-rose-200/80 bg-rose-50/40 p-4 dark:border-rose-900/60 dark:bg-rose-950/20">
              <div className="flex items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-rose-900 uppercase dark:text-rose-300">
                  <AlertOctagon className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                  Blocker (with Owner)
                </h3>
                <div className="flex items-center gap-1">
                  {item.inferredDependency && !blockerDraft && (
                    <button
                      type="button"
                      onClick={() =>
                        setBlockerDraft(
                          `${item.inferredDependency?.owner || 'Owner'}: ${item.inferredDependency?.summary}`
                        )
                      }
                      className="rounded border border-amber-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-amber-800 hover:bg-amber-50 dark:border-amber-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
                    >
                      Use Remark Dependency
                    </button>
                  )}
                  {!presentationMode && (blockerDraft.trim() || item.blockerRaw.trim()) && (
                    <button
                      type="button"
                      onClick={() =>
                        handleRequestDeleteField(
                          'Blocker Note',
                          blockerDraft.trim() || item.blockerRaw,
                          { blockerRaw: '' },
                          () => setBlockerDraft('')
                        )
                      }
                      title="Delete blocker note"
                      className="rounded p-1 text-rose-400 hover:bg-rose-100 hover:text-rose-700 dark:hover:bg-rose-950 dark:hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
              {presentationMode ? (
                <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {item.blockerRaw || 'No blocker logged.'}
                </p>
              ) : (
                <textarea
                  rows={3}
                  value={blockerDraft}
                  onChange={(e) => setBlockerDraft(e.target.value)}
                  placeholder="e.g., Network Team: 2 firewall issues pending..."
                  className="mt-2 w-full rounded-lg border border-rose-200 bg-white p-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-rose-400 focus:outline-hidden dark:border-rose-900/60 dark:bg-slate-950 dark:text-slate-100"
                />
              )}
            </div>

            <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/20">
              <div className="flex items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-indigo-900 uppercase dark:text-indigo-300">
                  <FileText className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  Leadership Call Notes
                </h3>
                {!presentationMode && (callNotesDraft.trim() || item.callNotes.trim()) && (
                  <button
                    type="button"
                    onClick={() =>
                      handleRequestDeleteField(
                        'Leadership Call Notes',
                        callNotesDraft.trim() || item.callNotes,
                        { callNotes: '' },
                        () => setCallNotesDraft('')
                      )
                    }
                    title="Delete leadership call notes"
                    className="rounded p-1 text-indigo-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              {presentationMode ? (
                <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {item.callNotes || 'No call notes captured.'}
                </p>
              ) : (
                <textarea
                  rows={3}
                  value={callNotesDraft}
                  onChange={(e) => setCallNotesDraft(e.target.value)}
                  placeholder="Capture action items or leadership decisions from weekly call..."
                  className="mt-2 w-full rounded-lg border border-indigo-200 bg-white p-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-hidden dark:border-indigo-900/60 dark:bg-slate-950 dark:text-slate-100"
                />
              )}
            </div>
          </div>

          {/* Planned Date Revision History */}
          {item.plannedInfo.history.length > 1 && (
            <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-4 dark:border-amber-900/60 dark:bg-amber-950/20">
              <div className="flex items-center justify-between">
                <h3 className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-amber-900 uppercase dark:text-amber-300">
                  <RotateCcw className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
                  Planned End Date Revision History ({item.plannedInfo.revisionCount} dates)
                </h3>
                {item.plannedInfo.slippageDays !== null && item.plannedInfo.slippageDays > 0 && (
                  <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                    +{item.plannedInfo.slippageDays} days slipped vs baseline
                  </span>
                )}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {item.plannedInfo.history.map((h, idx) => {
                  const isLatest = idx === item.plannedInfo.history.length - 1;
                  return (
                    <React.Fragment key={`${h.raw}-${idx}`}>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold tabular-nums ${
                          isLatest
                            ? 'border-indigo-300 bg-indigo-50 text-indigo-900 dark:border-indigo-700 dark:bg-indigo-950 dark:text-indigo-200'
                            : 'border-slate-200 bg-white text-slate-500 line-through dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        <span>{h.formatted}</span>
                        {!presentationMode && (
                          <button
                            type="button"
                            onClick={() => handleRequestDeletePlannedRevision(idx, h.formatted)}
                            title={`Delete planned date ${h.formatted}`}
                            className="ml-0.5 rounded p-0.5 text-slate-400 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-950 dark:hover:text-rose-400"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </span>
                      {!isLatest && <span className="text-xs text-slate-400">→</span>}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          )}

          {/* Sheet 2: 9-Gate Horizontal Stage Progress Stepper */}
          {item.sheet === 'bsg' && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-bold tracking-wide text-slate-800 uppercase dark:text-slate-200">
                  BSG 9-Gate Delivery Stepper
                </h3>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Current Stage: <strong>{item.currentStage}</strong>
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-9">
                {SHEET2_GATES.map((gate, idx) => {
                  const info = getGateStatusForInitiative(item, gate.key);
                  return (
                    <div
                      key={gate.key}
                      className={`flex flex-col items-center rounded-lg border p-2 text-center ${
                        info.state === 'done'
                          ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/40'
                          : info.state === 'active'
                          ? 'border-sky-300 bg-sky-50 ring-1 ring-sky-200 dark:border-sky-700 dark:bg-sky-950/50 dark:ring-sky-800'
                          : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/40'
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                          info.state === 'done'
                            ? 'bg-emerald-600 text-white'
                            : info.state === 'active'
                            ? 'bg-sky-600 text-white'
                            : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {info.state === 'done' ? <Check className="h-3 w-3" /> : idx + 1}
                      </span>
                      <span className="mt-1.5 text-[10px] leading-tight font-semibold text-slate-800 dark:text-slate-200">
                        {gate.shortLabel}
                      </span>
                      <span className="mt-0.5 text-[9px] text-slate-500 dark:text-slate-400">
                        {info.value}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Sheet 1: Nested Sub-Milestones */}
          {item.sheet === 'product' && item.subRows.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="mb-3 text-xs font-bold tracking-wide text-slate-800 uppercase dark:text-slate-200">
                Nested Delivery Phases
              </h3>
              <div className="space-y-2.5">
                {item.subRows.map((sub) => {
                  const pInfo = parsePlannedEndDates(sub.plannedEndRaw);
                  const sInfo = parsePlannedEndDates(sub.startDateRaw);
                  const rList = parseRemarks(sub.remarksRaw);
                  const stStyle = getStatusStyles(sub.status);
                  return (
                    <div
                      key={sub.id}
                      className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {sub.phaseName}
                        </span>
                        <div className="flex items-center gap-2">
                          {sub.currentStage && (
                            <span className="rounded bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700">
                              {sub.currentStage}
                            </span>
                          )}
                          {sub.status && (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${stStyle.badge}`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${stStyle.dot}`} />
                              {stStyle.label}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-slate-400" />
                          Start: {sInfo.latestFormatted}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 text-slate-400" />
                          Planned: {pInfo.latestFormatted}
                          {pInfo.revisionCount > 0 && (
                            <span className="text-[11px] text-amber-700 dark:text-amber-400">
                              (from {pInfo.baselineFormatted})
                            </span>
                          )}
                        </span>
                      </div>
                      {rList.length > 0 && (
                        <div className="mt-2 border-t border-slate-200/70 pt-1.5 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300">
                          {rList.map((r) => (
                            <div key={r.id}>
                              <strong className="mr-1.5 text-slate-700 dark:text-slate-200">
                                {r.dateLabel}:
                              </strong>
                              {r.text}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Full Reverse-Chronological Remarks Timeline */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-800 uppercase dark:text-slate-200">
                <History className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                Activity &amp; Weekly Remarks Timeline ({item.remarksList.length})
              </h3>
              {item.isStale && (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  Stale Update ({item.daysSinceLastRemark ?? 'N/A'}d ago)
                </span>
              )}
            </div>

            {!presentationMode && (
              <div className="mb-4 flex gap-2">
                <input
                  type="text"
                  value={newRemarkDraft}
                  onChange={(e) => setNewRemarkDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSingleRemark();
                    }
                  }}
                  placeholder="Add dated weekly update (e.g., 28 Nov: UAT sign-off completed)..."
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-hidden dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={handleAddSingleRemark}
                  disabled={!newRemarkDraft.trim()}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>
            )}

            {item.remarksList.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-400 italic">
                No dated remarks recorded in the tracker for this initiative.
              </p>
            ) : (
              <ol className="relative ml-2.5 space-y-4 border-l-2 border-slate-200 pl-5 dark:border-slate-700">
                {item.remarksList.map((entry, idx) => {
                  const isEditingThis = editingRemarkId === entry.id;
                  return (
                    <li key={entry.id} className="group/item relative">
                      <span
                        className={`absolute -left-[27px] top-1 flex h-3 w-3 items-center justify-center rounded-full ring-4 ring-white dark:ring-slate-900 ${
                          idx === 0
                            ? 'bg-indigo-600 dark:bg-indigo-400'
                            : 'bg-slate-300 dark:bg-slate-600'
                        }`}
                      />
                      {isEditingThis && !presentationMode ? (
                        <div className="space-y-2 rounded-lg border border-indigo-200 bg-indigo-50/40 p-2.5 dark:border-indigo-800 dark:bg-indigo-950/30">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={remarkDateDraft}
                              onChange={(e) => setRemarkDateDraft(e.target.value)}
                              placeholder="28 Nov or Note"
                              aria-label="Remark date"
                              className="w-28 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800 focus:border-indigo-400 focus:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                            />
                            <div className="ml-auto flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleSaveEditedRemark(entry.id)}
                                title="Save remark"
                                className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                              >
                                <Check className="h-3 w-3" /> Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingRemarkId(null)}
                                title="Cancel"
                                className="rounded border border-slate-200 bg-white p-1 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                          <textarea
                            rows={2}
                            value={remarkTextDraft}
                            onChange={(e) => setRemarkTextDraft(e.target.value)}
                            aria-label="Remark text"
                            className="w-full rounded border border-slate-200 bg-white p-2 text-xs text-slate-800 focus:border-indigo-400 focus:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          />
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                                  idx === 0
                                    ? 'bg-indigo-50 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300'
                                    : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                                }`}
                              >
                                {entry.dateLabel}
                              </span>
                              {idx === 0 && (
                                <span className="text-[10px] font-semibold tracking-wide text-indigo-600 uppercase dark:text-indigo-400">
                                  Latest
                                </span>
                              )}
                            </div>

                            {!presentationMode && (
                              <div className="flex items-center gap-1 opacity-70 transition-opacity group-hover/item:opacity-100">
                                <button
                                  type="button"
                                  onClick={() => handleStartEditRemark(entry)}
                                  title="Edit remark"
                                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRequestDeleteRemark(entry)}
                                  title="Delete remark"
                                  className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                            {entry.text}
                          </p>
                        </>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </div>

        {/* Footer Save Bar */}
        {!presentationMode && (
          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3 dark:border-slate-800 dark:bg-slate-900">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Saves locally; use &ldquo;Update Data → Publish&rdquo; to sync to GitHub Pages.
            </span>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
            >
              {savedNotice ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Saved
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" /> Save Changes
                </>
              )}
            </button>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={pendingConfirm !== null}
        title={pendingConfirm?.title ?? ''}
        message={pendingConfirm?.message ?? ''}
        detail={pendingConfirm?.detail}
        confirmLabel={pendingConfirm?.confirmLabel}
        onConfirm={() => pendingConfirm?.onConfirm()}
        onCancel={() => setPendingConfirm(null)}
      />
    </div>
  );
};
