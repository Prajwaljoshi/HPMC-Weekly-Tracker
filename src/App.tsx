import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import hdfcLogo from './assets/HPMC_Logo.jpg';
import {
  AlertTriangle,
  CalendarRange,
  Check,
  Database,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Filter,
  GanttChart,
  LayoutList,
  MonitorPlay,
  Moon,
  Pencil,
  Printer,
  RotateCcw,
  Search,
  ShieldAlert,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AnalyticsHeader } from './components/AnalyticsHeader';
import { BlockerBoardView } from './components/BlockerBoardView';
import { ColumnCustomizer } from './components/ColumnCustomizer';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DataUpdateModal } from './components/DataUpdateModal';
import { HiddenItemsModal } from './components/HiddenItemsModal';
import { InitiativeDrawer } from './components/InitiativeDrawer';
import { TimelineGanttView } from './components/TimelineGanttView';
import { TrackerTable } from './components/TrackerTable';
import { SEED_INITIATIVES } from './data/seedData';
import {
  ComputedInitiative,
  DEFAULT_SHEET_NAMES,
  DensityMode,
  InitiativeAnnotationPatch,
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
  SummaryElementKey,
  ViewMode,
} from './types/tracker';
import { enrichInitiative } from './utils/parsers';
import {
  PublishedTrackerPayload,
  exportVisibleInitiativesToCsv,
  exportVisibleInitiativesToXlsx,
  parseUploadedSpreadsheet,
} from './utils/spreadsheetIo';
import { STAGE_ORDER, STATUS_ORDER } from './utils/styles';

const STORAGE_KEYS = {
  initiatives: 'hpmc_tracker_initiatives_v1',
  hiddenIds: 'hpmc_tracker_hidden_v1',
  kpiVisibleOnly: 'hpmc_tracker_kpi_visible_only_v1',
  darkMode: 'hpmc_tracker_dark_mode_v1',
  sheetNames: 'hpmc_tracker_sheet_names_v1',
  hiddenSummary: 'hpmc_tracker_hidden_summary_v1',
  publishedAt: 'hpmc_tracker_published_at_v1',
  localDirty: 'hpmc_tracker_local_dirty_v1',
  dashboardTitle: 'hpmc_tracker_dashboard_title_v1',
};

const DEFAULT_DASHBOARD_TITLE = 'Weekly Delivery Tracker Dashboard';

const REFERENCE_ISO = '2026-11-28';

const DEFAULT_COLUMNS: OptionalColumnKey[] = [
  'startDate',
  'actualEndDate',
  'ageing',
  'blocker',
  'nextMilestone',
];

export function App() {
  // Dark mode
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.darkMode);
      return saved ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(STORAGE_KEYS.darkMode, JSON.stringify(darkMode));
    } catch {
      // Ignore quota errors
    }
  }, [darkMode]);

  // Exact sheet names (from Excel tabs or user-edited)
  const [sheetNames, setSheetNames] = useState<SheetNamesConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.sheetNames);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.product && parsed?.bsg) return parsed;
      }
    } catch {
      // Ignore
    }
    return DEFAULT_SHEET_NAMES;
  });

  const [editingSheet, setEditingSheet] = useState<SheetSource | null>(null);
  const [sheetNameDraft, setSheetNameDraft] = useState('');

  // Editable dashboard title
  const [dashboardTitle, setDashboardTitle] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.dashboardTitle);
      if (saved && saved.trim()) return saved;
    } catch {
      // Ignore
    }
    return DEFAULT_DASHBOARD_TITLE;
  });
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.dashboardTitle, dashboardTitle);
    } catch {
      // Ignore
    }
  }, [dashboardTitle]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.sheetNames, JSON.stringify(sheetNames));
    } catch {
      // Ignore
    }
  }, [sheetNames]);

  // Core dataset
  const [rawInitiatives, setRawInitiatives] = useState<InitiativeRow[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.initiatives);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback to verified seed dataset
    }
    return SEED_INITIATIVES;
  });

  // Hidden line items
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.hiddenIds);
      if (saved) return new Set(JSON.parse(saved));
    } catch {
      // Ignore
    }
    return new Set();
  });

  // Hidden Executive Summary elements
  const [hiddenSummaryElements, setHiddenSummaryElements] = useState<Set<SummaryElementKey>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.hiddenSummary);
      if (saved) return new Set(JSON.parse(saved));
    } catch {
      // Ignore
    }
    return new Set();
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.hiddenSummary,
        JSON.stringify(Array.from(hiddenSummaryElements))
      );
    } catch {
      // Ignore
    }
  }, [hiddenSummaryElements]);

  const [kpiUseVisibleOnly, setKpiUseVisibleOnly] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.kpiVisibleOnly);
      return saved ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  // Navigation & View state
  const [sheetMode, setSheetMode] = useState<SheetFilterMode>('unified');
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [density, setDensity] = useState<DensityMode>('compact');
  const [presentationMode, setPresentationMode] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [ownerFilter, setOwnerFilter] = useState<string>('ALL');
  const [stageFilter, setStageFilter] = useState<StageType | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusType | 'ALL'>('ALL');
  const [hasBlockerFilter, setHasBlockerFilter] = useState<'ALL' | 'YES' | 'NO'>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Visibility presets
  const [hideCompleted, setHideCompleted] = useState(false);
  const [hideNotStarted, setHideNotStarted] = useState(false);
  const [hideSubMilestones, setHideSubMilestones] = useState(false);
  const [showBlockersAndDelayedOnly, setShowBlockersAndDelayedOnly] = useState(false);

  // Table state
  const [visibleColumns, setVisibleColumns] = useState<Set<OptionalColumnKey>>(
    () => new Set(DEFAULT_COLUMNS)
  );
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [sortColumn, setSortColumn] = useState<SortColumn>('default');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  // Modals & Drawers
  const [selectedInitiativeId, setSelectedInitiativeId] = useState<string | null>(null);
  const [hiddenModalOpen, setHiddenModalOpen] = useState(false);
  const [dataModalOpen, setDataModalOpen] = useState(false);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    message: string;
    detail?: string;
    confirmLabel?: string;
    onConfirm: () => void;
  } | null>(null);

  const [lastPublishedAt, setLastPublishedAt] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.publishedAt);
    } catch {
      return null;
    }
  });
  const [hasLocalEdits, setHasLocalEdits] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.localDirty);
      return saved ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.localDirty, JSON.stringify(hasLocalEdits));
    } catch {
      // Ignore
    }
  }, [hasLocalEdits]);

  // Dynamic browser tab title reflecting active view context
  useEffect(() => {
    if (presentationMode) {
      document.title = `HDFC Pension — Presentation Mode`;
    } else if (sheetMode === 'bsg') {
      document.title = `HDFC Pension — ${dashboardTitle} (BSG)`;
    } else if (sheetMode === 'product') {
      document.title = `HDFC Pension — ${dashboardTitle} (Product)`;
    } else {
      document.title = `HDFC Pension — ${dashboardTitle}`;
    }
  }, [presentationMode, sheetMode, dashboardTitle]);

  const syncFromPublishedJson = useCallback(async (silent = false) => {
    const res = await fetch('./data/tracker-data.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('No published tracker-data.json found');
    const payload: PublishedTrackerPayload = await res.json();
    if (!payload || !Array.isArray(payload.initiatives) || payload.initiatives.length === 0) {
      return;
    }
    setRawInitiatives(payload.initiatives);
    if (payload.sheetNames?.product && payload.sheetNames?.bsg) {
      setSheetNames(payload.sheetNames);
    }
    setLastPublishedAt(payload.updatedAt);
    setHasLocalEdits(false);
    try {
      localStorage.setItem(STORAGE_KEYS.publishedAt, payload.updatedAt);
    } catch {
      // Ignore
    }
    if (!silent) {
      setImportNotice(
        `Loaded latest published snapshot (${payload.initiatives.length} initiatives).`
      );
    }
  }, []);

  // Automatically pick up newer published snapshots from GitHub Pages unless user has unexported local edits
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('./data/tracker-data.json', { cache: 'no-store' });
        if (!res.ok || !active) return;
        const payload: PublishedTrackerPayload = await res.json();
        if (!payload?.updatedAt || !Array.isArray(payload.initiatives) || !active) return;
        const storedAt = localStorage.getItem(STORAGE_KEYS.publishedAt);
        const dirty = localStorage.getItem(STORAGE_KEYS.localDirty) === 'true';
        if (!dirty && payload.updatedAt !== storedAt) {
          setRawInitiatives(payload.initiatives);
          if (payload.sheetNames?.product && payload.sheetNames?.bsg) {
            setSheetNames(payload.sheetNames);
          }
          setLastPublishedAt(payload.updatedAt);
          localStorage.setItem(STORAGE_KEYS.publishedAt, payload.updatedAt);
        }
      } catch {
        // Offline or file:// fallback uses compiled SEED_INITIATIVES cleanly
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.initiatives, JSON.stringify(rawInitiatives));
    } catch {
      // Ignore quota errors
    }
  }, [rawInitiatives]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.hiddenIds, JSON.stringify(Array.from(hiddenIds)));
    } catch {
      // Ignore quota errors
    }
  }, [hiddenIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.kpiVisibleOnly, JSON.stringify(kpiUseVisibleOnly));
    } catch {
      // Ignore quota errors
    }
  }, [kpiUseVisibleOnly]);

  const enrichedAll = useMemo(
    () => rawInitiatives.map((r) => enrichInitiative(r, REFERENCE_ISO)),
    [rawInitiatives]
  );

  const sheetScopedItems = useMemo(() => {
    if (sheetMode === 'unified') return enrichedAll;
    return enrichedAll.filter((i) => i.sheet === sheetMode);
  }, [enrichedAll, sheetMode]);

  const ownerOptions = useMemo(() => {
    const set = new Set<string>();
    sheetScopedItems.forEach((i) => {
      if (i.ownerOrProject) set.add(i.ownerOrProject);
    });
    return Array.from(set).sort();
  }, [sheetScopedItems]);

  const filteredVisibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = sheetScopedItems.filter((item) => {
      if (hiddenIds.has(item.id)) return false;

      if (hideCompleted && item.status === 'Done') return false;
      if (hideNotStarted && item.status === 'Not Started') return false;
      if (
        showBlockersAndDelayedOnly &&
        item.status !== 'Delayed' &&
        item.blockerInfo === null &&
        item.inferredDependency === null
      ) {
        return false;
      }

      if (ownerFilter !== 'ALL' && item.ownerOrProject !== ownerFilter) return false;
      if (stageFilter !== 'ALL' && item.currentStage !== stageFilter) return false;
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;

      if (
        hasBlockerFilter === 'YES' &&
        item.blockerInfo === null &&
        item.inferredDependency === null
      ) {
        return false;
      }
      if (
        hasBlockerFilter === 'NO' &&
        (item.blockerInfo !== null || item.inferredDependency !== null)
      ) {
        return false;
      }

      if (dateFrom && (!item.plannedInfo.latestIso || item.plannedInfo.latestIso < dateFrom)) {
        return false;
      }
      if (dateTo && (!item.plannedInfo.latestIso || item.plannedInfo.latestIso > dateTo)) {
        return false;
      }

      if (q) {
        const haystack = [
          item.srNo,
          item.initiativeName,
          item.ownerOrProject,
          item.currentStage,
          item.status,
          item.blockerRaw,
          item.callNotes,
          item.remarksRaw,
          ...item.subRows.map((s) => `${s.phaseName} ${s.remarksRaw}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    if (sortColumn === 'default') return filtered;

    const sorted = [...filtered].sort((a, b) => {
      let cmp = 0;
      switch (sortColumn) {
        case 'srNo': {
          const na = Number(a.srNo);
          const nb = Number(b.srNo);
          cmp = !Number.isNaN(na) && !Number.isNaN(nb) ? na - nb : a.srNo.localeCompare(b.srNo);
          break;
        }
        case 'initiativeName':
          cmp = a.initiativeName.localeCompare(b.initiativeName);
          break;
        case 'ownerOrProject':
          cmp = a.ownerOrProject.localeCompare(b.ownerOrProject);
          break;
        case 'currentStage':
          cmp = STAGE_ORDER.indexOf(a.currentStage) - STAGE_ORDER.indexOf(b.currentStage);
          break;
        case 'status':
          cmp = STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status);
          break;
        case 'startDate':
          cmp = (a.startParsed.iso || '9999-99-99').localeCompare(
            b.startParsed.iso || '9999-99-99'
          );
          break;
        case 'plannedEndDate':
          cmp = (a.plannedInfo.latestIso || '9999-99-99').localeCompare(
            b.plannedInfo.latestIso || '9999-99-99'
          );
          break;
        case 'ageing':
          cmp = (a.ageingDays ?? -1) - (b.ageingDays ?? -1);
          break;
        case 'latestRemarkDate':
          cmp = (a.latestRemark?.parsedDateIso || '0000-00-00').localeCompare(
            b.latestRemark?.parsedDateIso || '0000-00-00'
          );
          break;
      }
      return sortDirection === 'asc' ? cmp : -cmp;
    });

    return sorted;
  }, [
    sheetScopedItems,
    hiddenIds,
    hideCompleted,
    hideNotStarted,
    showBlockersAndDelayedOnly,
    ownerFilter,
    stageFilter,
    statusFilter,
    hasBlockerFilter,
    dateFrom,
    dateTo,
    searchQuery,
    sortColumn,
    sortDirection,
  ]);

  const manuallyHiddenItems = useMemo(
    () => enrichedAll.filter((i) => hiddenIds.has(i.id)),
    [enrichedAll, hiddenIds]
  );

  const selectedInitiative = useMemo(
    () => enrichedAll.find((i) => i.id === selectedInitiativeId) || null,
    [enrichedAll, selectedInitiativeId]
  );

  const kpiItems = kpiUseVisibleOnly ? filteredVisibleItems : sheetScopedItems;
  const kpiScopeLabel = kpiUseVisibleOnly
    ? `${filteredVisibleItems.length} visible of ${sheetScopedItems.length}`
    : `All ${sheetScopedItems.length} in scope`;

  // Handlers
  const handleHideItem = (id: string) => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const handleBulkHideSelected = () => {
    if (selectedIds.size === 0) return;
    setHiddenIds((prev) => {
      const next = new Set(prev);
      selectedIds.forEach((id) => next.add(id));
      return next;
    });
    setSelectedIds(new Set());
  };

  const handleRestoreItem = (id: string) => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const handleRestoreAll = () => {
    setHiddenIds(new Set());
    setHiddenModalOpen(false);
  };

  const handleToggleSummaryElement = (key: SummaryElementKey) => {
    setHiddenSummaryElements((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleRestoreAllSummaryElements = () => {
    setHiddenSummaryElements(new Set());
  };

  const handleToggleColumn = (col: OptionalColumnKey) => {
    setVisibleColumns((prev) => {
      const next = new Set(prev);
      if (next.has(col)) next.delete(col);
      else next.add(col);
      return next;
    });
  };

  const handleSetAllGates = (enabled: boolean) => {
    setVisibleColumns((prev) => {
      const next = new Set(prev);
      SHEET2_GATES.forEach((g) => {
        const key = `gate_${g.key}` as OptionalColumnKey;
        if (enabled) next.add(key);
        else next.delete(key);
      });
      return next;
    });
  };

  const handleToggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    const allSelected =
      filteredVisibleItems.length > 0 && filteredVisibleItems.every((i) => selectedIds.has(i.id));
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredVisibleItems.map((i) => i.id)));
    }
  };

  const handleSort = (col: SortColumn) => {
    if (sortColumn === col) {
      setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(col);
      setSortDirection('asc');
    }
  };

  const handleUpdateAnnotations = (id: string, patch: InitiativeAnnotationPatch) => {
    setRawInitiatives((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const baseRemarks = patch.remarksRaw !== undefined ? patch.remarksRaw : row.remarksRaw;
        const updatedRemarks = patch.newRemarkLine
          ? [patch.newRemarkLine, baseRemarks].filter(Boolean).join('\n')
          : baseRemarks;
        return {
          ...row,
          initiativeName:
            patch.initiativeName !== undefined ? patch.initiativeName : row.initiativeName,
          ownerOrProject:
            patch.ownerOrProject !== undefined ? patch.ownerOrProject : row.ownerOrProject,
          currentStage: patch.currentStage !== undefined ? patch.currentStage : row.currentStage,
          status: patch.status !== undefined ? patch.status : row.status,
          startDateRaw: patch.startDateRaw !== undefined ? patch.startDateRaw : row.startDateRaw,
          plannedEndRaw: patch.plannedEndRaw !== undefined ? patch.plannedEndRaw : row.plannedEndRaw,
          actualEndRaw: patch.actualEndRaw !== undefined ? patch.actualEndRaw : row.actualEndRaw,
          devEffort: patch.devEffort !== undefined ? patch.devEffort : row.devEffort,
          lastUpdate: patch.lastUpdate !== undefined ? patch.lastUpdate : row.lastUpdate,
          nextMilestoneDateRaw:
            patch.nextMilestoneDateRaw !== undefined
              ? patch.nextMilestoneDateRaw
              : row.nextMilestoneDateRaw,
          blockerRaw: patch.blockerRaw !== undefined ? patch.blockerRaw : row.blockerRaw,
          callNotes: patch.callNotes !== undefined ? patch.callNotes : row.callNotes,
          remarksRaw: updatedRemarks,
        };
      })
    );
    setHasLocalEdits(true);
  };

  const handleDeleteInitiative = (id: string, label?: string) => {
    setRawInitiatives((prev) => prev.filter((r) => r.id !== id));
    setHiddenIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    setSelectedIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    setExpandedIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    if (selectedInitiativeId === id) {
      setSelectedInitiativeId(null);
    }
    setHasLocalEdits(true);
    if (label) {
      setImportNotice(`Deleted "${label}" from the dashboard.`);
    }
  };

  const requestDeleteItem = (item: ComputedInitiative) => {
    setPendingConfirm({
      title: 'Delete Initiative?',
      message: `Are you sure you want to permanently remove this initiative from the dashboard?`,
      detail: `Sr #${item.srNo} — ${item.initiativeName}`,
      confirmLabel: 'Delete Initiative',
      onConfirm: () => {
        setPendingConfirm(null);
        handleDeleteInitiative(item.id, item.initiativeName);
      },
    });
  };

  const requestBulkDeleteSelected = () => {
    if (selectedIds.size === 0) return;
    const idsToDelete = new Set(selectedIds);
    const count = idsToDelete.size;
    setPendingConfirm({
      title: 'Delete Selected Initiatives?',
      message: `Are you sure you want to permanently delete ${count} selected initiative${count === 1 ? '' : 's'} from the dashboard?`,
      confirmLabel: `Delete (${count})`,
      onConfirm: () => {
        setRawInitiatives((prev) => prev.filter((r) => !idsToDelete.has(r.id)));
        setHiddenIds((prev) => {
          const next = new Set(prev);
          idsToDelete.forEach((id) => next.delete(id));
          return next;
        });
        setExpandedIds((prev) => {
          const next = new Set(prev);
          idsToDelete.forEach((id) => next.delete(id));
          return next;
        });
        if (selectedInitiativeId && idsToDelete.has(selectedInitiativeId)) {
          setSelectedInitiativeId(null);
        }
        setSelectedIds(new Set());
        setHasLocalEdits(true);
        setPendingConfirm(null);
        setImportNotice(`Deleted ${count} selected initiative${count === 1 ? '' : 's'}.`);
      },
    });
  };

  const handleApplyImportedData = (
    rows: InitiativeRow[],
    detectedLabels: Partial<SheetNamesConfig>,
    notice: string
  ) => {
    setRawInitiatives(rows);
    setSheetNames((prev) => ({
      product: detectedLabels.product || prev.product,
      bsg: detectedLabels.bsg || prev.bsg,
    }));
    setHiddenIds(new Set());
    setSelectedIds(new Set());
    setHasLocalEdits(true);
    setImportNotice(notice);
  };

  const handleAddInitiative = (newRow: InitiativeRow) => {
    setRawInitiatives((prev) => [newRow, ...prev]);
    setHasLocalEdits(true);
    setImportNotice(`Added "${newRow.initiativeName}" to ${sheetNames[newRow.sheet]}.`);
  };

  const handlePromoteDependency = (id: string, blockerText: string) => {
    handleUpdateAnnotations(id, { blockerRaw: blockerText });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { initiatives, sheetNames: importedTabNames, detectedLabels } =
        await parseUploadedSpreadsheet(file);
      if (initiatives.length === 0) {
        setImportNotice('No valid initiative rows detected in the uploaded spreadsheet.');
      } else {
        handleApplyImportedData(
          initiatives,
          detectedLabels,
          `Loaded ${initiatives.length} initiatives locally from "${file.name}" (Sheets: ${importedTabNames.join(', ')}).`
        );
      }
    } catch (err) {
      setImportNotice(
        `Failed to parse file locally: ${err instanceof Error ? err.message : 'Invalid format'}`
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleResetToSeed = () => {
    setRawInitiatives(SEED_INITIATIVES);
    setSheetNames(DEFAULT_SHEET_NAMES);
    setHiddenIds(new Set());
    setSelectedIds(new Set());
    setHasLocalEdits(false);
    setImportNotice('Restored baseline Product & Engineering Tracker and Business Solutions / BSG Tracker dataset.');
  };

  const startRenameSheet = (sheet: SheetSource) => {
    setEditingSheet(sheet);
    setSheetNameDraft(sheetNames[sheet]);
  };

  const saveRenameSheet = () => {
    if (!editingSheet) return;
    const trimmed = sheetNameDraft.trim();
    if (trimmed) {
      setSheetNames((prev) => ({ ...prev, [editingSheet]: trimmed }));
    }
    setEditingSheet(null);
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    setOwnerFilter('ALL');
    setStageFilter('ALL');
    setStatusFilter('ALL');
    setHasBlockerFilter('ALL');
    setDateFrom('');
    setDateTo('');
    setHideCompleted(false);
    setHideNotStarted(false);
    setShowBlockersAndDelayedOnly(false);
  };

  const activeFilterCount =
    (ownerFilter !== 'ALL' ? 1 : 0) +
    (stageFilter !== 'ALL' ? 1 : 0) +
    (statusFilter !== 'ALL' ? 1 : 0) +
    (hasBlockerFilter !== 'ALL' ? 1 : 0) +
    (dateFrom ? 1 : 0) +
    (dateTo ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  const formatDdMmmYyyy = (isoOrDate: string | null) => {
    const dt = isoOrDate ? new Date(isoOrDate) : new Date('2026-11-28T00:00:00Z');
    const valid = Number.isNaN(dt.getTime()) ? new Date('2026-11-28T00:00:00Z') : dt;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${String(valid.getDate()).padStart(2, '0')}-${months[valid.getMonth()]}-${valid.getFullYear()}`;
  };

  const handleResetToAllInitiatives = () => {
    setSheetMode('unified');
    setViewMode('table');
    clearAllFilters();
  };

  const formattedLastUpdated = formatDdMmmYyyy(lastPublishedAt);
  const activeScopeLabel =
    sheetMode === 'unified'
      ? 'Unified View (All Initiatives)'
      : sheetMode === 'product'
      ? sheetNames.product
      : sheetNames.bsg;

  return (
    <div className="min-h-screen bg-slate-50 pb-16 text-slate-900 transition-colors duration-150 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Executive Navigation Bar */}
      <header
        className={`sticky top-0 z-30 border-b border-slate-200 bg-white no-print dark:border-slate-800 dark:bg-slate-900 ${
          presentationMode ? 'min-h-[52px]' : 'min-h-16'
        }`}
      >
        <div
          className={`mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 sm:px-6 ${
            presentationMode ? 'py-1.5' : 'py-2.5'
          }`}
        >
          <div className="flex items-center">
            <button
              type="button"
              onClick={handleResetToAllInitiatives}
              title="Reset filters and show All Initiatives"
              className="flex cursor-pointer items-center px-3 focus:outline-hidden dark:rounded-md dark:bg-white dark:px-2.5 dark:py-1"
            >
              <span
                className={`flex items-center justify-center overflow-hidden bg-white ${
                  presentationMode
                    ? 'h-8 w-[104px]'
                    : 'h-8 w-[104px] sm:h-10 sm:w-[132px]'
                }`}
              >
                <img
                  src={hdfcLogo}
                  alt="HDFC Pension Logo"
                  className={`max-w-none shrink-0 ${
                    presentationMode
                      ? 'h-[112px] w-[112px]'
                      : 'h-[112px] w-[112px] sm:h-[144px] sm:w-[144px]'
                  }`}
                />
              </span>
            </button>

            <div className="mx-2 h-7 w-px bg-slate-300 dark:bg-slate-700" aria-hidden="true" />

            <div className="pl-1">
              <div className="flex flex-wrap items-center gap-2">
                {editingTitle && !presentationMode ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={titleDraft}
                      onChange={(e) => setTitleDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          const trimmed = titleDraft.trim();
                          if (trimmed) setDashboardTitle(trimmed);
                          setEditingTitle(false);
                        }
                        if (e.key === 'Escape') setEditingTitle(false);
                      }}
                      autoFocus
                      aria-label="Dashboard Title"
                      className="min-w-[260px] rounded-md border border-indigo-300 bg-white px-2 py-0.5 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-hidden sm:text-base dark:border-indigo-700 dark:bg-slate-800 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const trimmed = titleDraft.trim();
                        if (trimmed) setDashboardTitle(trimmed);
                        setEditingTitle(false);
                      }}
                      title="Save title"
                      className="rounded p-1 text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingTitle(false)}
                      title="Cancel"
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="group flex items-center gap-1.5">
                    <h1
                      onClick={() => {
                        if (!presentationMode) {
                          setTitleDraft(dashboardTitle);
                          setEditingTitle(true);
                        }
                      }}
                      title={presentationMode ? undefined : 'Click to edit dashboard title'}
                      className={`font-semibold tracking-tight text-slate-900 dark:text-white ${
                        presentationMode
                          ? 'text-sm sm:text-base'
                          : 'cursor-pointer text-sm sm:text-base lg:text-[17px]'
                      }`}
                    >
                      {dashboardTitle}
                    </h1>
                    {!presentationMode && (
                      <button
                        type="button"
                        onClick={() => {
                          setTitleDraft(dashboardTitle);
                          setEditingTitle(true);
                        }}
                        title="Edit dashboard title"
                        className="rounded p-1 text-slate-400 opacity-60 transition-opacity group-hover:opacity-100 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
              {!presentationMode && (
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Data Last Updated: {formattedLastUpdated}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            {!presentationMode && (
              <>
                {/* Dark Mode Toggle Button */}
                <button
                  type="button"
                  onClick={() => setDarkMode((d) => !d)}
                  aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                  title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  {darkMode ? (
                    <>
                      <Sun className="h-3.5 w-3.5 text-amber-400" />
                      <span className="hidden sm:inline">Light</span>
                    </>
                  ) : (
                    <>
                      <Moon className="h-3.5 w-3.5 text-slate-600" />
                      <span className="hidden sm:inline">Dark</span>
                    </>
                  )}
                </button>

                {/* Local Workbook Import & Data Update Mode */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => setDataModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-900/60"
                >
                  <Database className="h-3.5 w-3.5" />
                  Update Data
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Upload className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  Import Excel / CSV
                </button>
                <button
                  type="button"
                  onClick={handleResetToSeed}
                  title="Reset to default two-sheet baseline"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>

                {/* Export Menu */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setExportMenuOpen((o) => !o)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <Download className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                    Export Visible
                  </button>
                  {exportMenuOpen && (
                    <div className="absolute right-0 z-40 mt-1.5 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                      <button
                        type="button"
                        onClick={() => {
                          setExportMenuOpen(false);
                          window.print();
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Printer className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                        PDF Executive Snapshot
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setExportMenuOpen(false);
                          exportVisibleInitiativesToXlsx(
                            filteredVisibleItems,
                            'portfolio-weekly-tracker.xlsx',
                            sheetNames
                          );
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        Filtered Excel (.xlsx)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setExportMenuOpen(false);
                          exportVisibleInitiativesToCsv(
                            filteredVisibleItems,
                            'portfolio-weekly-tracker.csv',
                            sheetNames
                          );
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Download className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                        Filtered CSV (.csv)
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Presentation / Executive Mode Toggle */}
            <button
              type="button"
              onClick={() => setPresentationMode((p) => !p)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                presentationMode
                  ? 'bg-slate-900 text-white shadow-xs hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white'
                  : 'bg-indigo-600 text-white shadow-xs hover:bg-indigo-700'
              }`}
            >
              <MonitorPlay className="h-3.5 w-3.5" />
              {presentationMode ? 'Exit Presentation Mode' : 'Presentation Mode'}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] space-y-4 px-4 py-4 sm:px-6">
        {/* PDF Executive Snapshot Print Header */}
        <div className="hidden print-only border-b border-slate-300 pb-3">
          <div className="flex items-center justify-between gap-4">
            <span className="flex h-9 w-[120px] items-center justify-center overflow-hidden bg-white">
              <img
                src={hdfcLogo}
                alt="HDFC Pension Logo"
                className="h-[126px] w-[126px] max-w-none shrink-0"
              />
            </span>
            <div className="text-right">
              <div className="text-sm font-bold text-slate-900">
                {dashboardTitle}
              </div>
              <div className="text-xs text-slate-600">
                Scope: {activeScopeLabel} · Generated: {formatDdMmmYyyy(new Date().toISOString())}
              </div>
            </div>
          </div>
        </div>
        {importNotice && (
          <div className="flex items-center justify-between rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-medium text-indigo-900 no-print dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
            <span>{importNotice}</span>
            <button
              type="button"
              onClick={() => setImportNotice(null)}
              className="rounded p-0.5 hover:bg-indigo-100 dark:hover:bg-indigo-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Collapsible Executive Portfolio Summary */}
        <AnalyticsHeader
          items={kpiItems}
          kpiScopeLabel={kpiScopeLabel}
          kpiUseVisibleOnly={kpiUseVisibleOnly}
          onToggleKpiScope={setKpiUseVisibleOnly}
          activeStatusFilter={statusFilter}
          onFilterByStatus={setStatusFilter}
          activeStageFilter={stageFilter}
          onFilterByStage={setStageFilter}
          activeHasBlockerFilter={hasBlockerFilter}
          onFilterByBlocker={setHasBlockerFilter}
          presentationMode={presentationMode}
          hiddenElements={hiddenSummaryElements}
          onToggleElement={handleToggleSummaryElement}
          onRestoreAllElements={handleRestoreAllSummaryElements}
        />

        {/* Sheet Switcher (with exact sheet names + inline rename) + View Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-xs no-print dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => {
                setSheetMode('unified');
                setOwnerFilter('ALL');
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                sheetMode === 'unified'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Unified View (All Initiatives)
            </button>

            {(['product', 'bsg'] as const).map((sheetKey) => (
              <div key={sheetKey} className="inline-flex items-center">
                {editingSheet === sheetKey ? (
                  <div className="flex items-center gap-1 rounded-md bg-white px-2 py-1 shadow-xs dark:bg-slate-900">
                    <input
                      type="text"
                      value={sheetNameDraft}
                      onChange={(e) => setSheetNameDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveRenameSheet();
                        if (e.key === 'Escape') setEditingSheet(null);
                      }}
                      autoFocus
                      className="w-48 bg-transparent text-xs font-semibold text-slate-900 focus:outline-hidden dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={saveRenameSheet}
                      className="rounded p-0.5 text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950"
                      title="Save sheet name"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingSheet(null)}
                      className="rounded p-0.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Cancel"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div
                    className={`inline-flex items-center gap-1 rounded-md transition-all ${
                      sheetMode === sheetKey
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSheetMode(sheetKey);
                        setOwnerFilter('ALL');
                      }}
                      className="py-1.5 pl-3 pr-1 text-xs font-semibold"
                    >
                      {sheetNames[sheetKey]}
                    </button>
                    {!presentationMode && (
                      <button
                        type="button"
                        onClick={() => startRenameSheet(sheetKey)}
                        title="Rename sheet to match Excel tab name"
                        className="mr-1.5 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${
                  viewMode === 'table'
                    ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <LayoutList className="h-3.5 w-3.5" /> Table View
              </button>
              <button
                type="button"
                onClick={() => setViewMode('timeline')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${
                  viewMode === 'timeline'
                    ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <GanttChart className="h-3.5 w-3.5" /> Timeline View
              </button>
              <button
                type="button"
                onClick={() => setViewMode('blockers')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${
                  viewMode === 'blockers'
                    ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <ShieldAlert className="h-3.5 w-3.5" /> Blocker Board
              </button>
            </div>

            {!presentationMode && viewMode === 'table' && (
              <>
                <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs dark:border-slate-700 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setDensity('compact')}
                    className={`rounded-md px-2 py-1 font-medium ${
                      density === 'compact'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Compact
                  </button>
                  <button
                    type="button"
                    onClick={() => setDensity('comfortable')}
                    className={`rounded-md px-2 py-1 font-medium ${
                      density === 'comfortable'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Comfortable
                  </button>
                </div>

                <ColumnCustomizer
                  visibleColumns={visibleColumns}
                  onToggleColumn={handleToggleColumn}
                  onSetAllGates={handleSetAllGates}
                />
              </>
            )}
          </div>
        </div>

        {/* Filter Bar & Bulk Visibility Presets */}
        {!presentationMode && (
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs no-print dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative min-w-[240px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder='Search initiatives, owners, or remark history (e.g., "Zoho", "UAT", "CBA", "Infobip")...'
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-1.5 pr-8 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-100 dark:focus:bg-slate-800"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Filter className="h-3.5 w-3.5 text-slate-400" />

                <select
                  value={ownerFilter}
                  onChange={(e) => setOwnerFilter(e.target.value)}
                  aria-label="Filter by Project or Task-Owner"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-400 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <option value="ALL">All Projects / Owners</option>
                  {ownerOptions.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>

                <select
                  value={stageFilter}
                  onChange={(e) => setStageFilter(e.target.value as StageType | 'ALL')}
                  aria-label="Filter by Current Stage"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-400 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <option value="ALL">All Stages</option>
                  {STAGE_ORDER.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as StatusType | 'ALL')}
                  aria-label="Filter by Status"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-400 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <option value="ALL">All Statuses</option>
                  {STATUS_ORDER.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>

                <select
                  value={hasBlockerFilter}
                  onChange={(e) => setHasBlockerFilter(e.target.value as 'ALL' | 'YES' | 'NO')}
                  aria-label="Filter by Blocker Presence"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-400 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <option value="ALL">Blocker: All</option>
                  <option value="YES">Has Blocker / Dep</option>
                  <option value="NO">No Blocker</option>
                </select>

                <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  <CalendarRange className="h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    title="Planned End Date From"
                    className="bg-transparent text-xs text-slate-700 focus:outline-hidden dark:text-slate-200"
                  />
                  <span className="text-slate-400">–</span>
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    title="Planned End Date To"
                    className="bg-transparent text-xs text-slate-700 focus:outline-hidden dark:text-slate-200"
                  />
                </div>

                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    Clear filters ({activeFilterCount})
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                  Meeting Presets:
                </span>

                <button
                  type="button"
                  onClick={() => setHideCompleted((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                    hideCompleted
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  <EyeOff className="h-3 w-3" />
                  Hide Completed / Done
                </button>

                <button
                  type="button"
                  onClick={() => setHideNotStarted((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                    hideNotStarted
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  <EyeOff className="h-3 w-3" />
                  Hide Not Started
                </button>

                <button
                  type="button"
                  onClick={() => setHideSubMilestones((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                    hideSubMilestones
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  Hide Sub-Milestones
                </button>

                <button
                  type="button"
                  onClick={() => setShowBlockersAndDelayedOnly((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                    showBlockersAndDelayedOnly
                      ? 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  <AlertTriangle className="h-3 w-3" />
                  Show Blockers &amp; Delayed Only
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                {selectedIds.size > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={handleBulkHideSelected}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                      Hide Selected ({selectedIds.size})
                    </button>
                    <button
                      type="button"
                      onClick={requestBulkDeleteSelected}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete Selected ({selectedIds.size})
                    </button>
                  </>
                )}
                <span>
                  Showing <strong className="text-slate-800 dark:text-slate-100">{filteredVisibleItems.length}</strong> of{' '}
                  {sheetScopedItems.length} initiatives
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Active View Content */}
        {viewMode === 'table' && (
          <TrackerTable
            items={filteredVisibleItems}
            allCountInSheet={(sheet) => rawInitiatives.filter((r) => r.sheet === sheet).length}
            activeSheetMode={sheetMode}
            density={density}
            visibleColumns={visibleColumns}
            expandedIds={expandedIds}
            onToggleExpand={handleToggleExpand}
            hideSubMilestones={hideSubMilestones}
            selectedIds={selectedIds}
            onToggleSelect={handleToggleSelect}
            onToggleSelectAll={handleToggleSelectAll}
            onHideItem={handleHideItem}
            onDeleteItem={requestDeleteItem}
            onRenameInitiative={(id, newName) =>
              handleUpdateAnnotations(id, { initiativeName: newName })
            }
            onAddInitiative={handleAddInitiative}
            onSelectInitiative={(item) => setSelectedInitiativeId(item.id)}
            sortColumn={sortColumn}
            sortDirection={sortDirection}
            onSort={handleSort}
            searchQuery={searchQuery}
            presentationMode={presentationMode}
            sheetNames={sheetNames}
          />
        )}

        {viewMode === 'timeline' && (
          <TimelineGanttView
            items={filteredVisibleItems}
            onSelectInitiative={(item) => setSelectedInitiativeId(item.id)}
            onHideItem={handleHideItem}
            onDeleteItem={requestDeleteItem}
            presentationMode={presentationMode}
            sheetNames={sheetNames}
          />
        )}

        {viewMode === 'blockers' && (
          <BlockerBoardView
            items={filteredVisibleItems}
            onSelectInitiative={(item) => setSelectedInitiativeId(item.id)}
            onPromoteDependencyToBlocker={handlePromoteDependency}
            onHideItem={handleHideItem}
            onDeleteItem={requestDeleteItem}
            presentationMode={presentationMode}
            sheetNames={sheetNames}
          />
        )}

        {/* PDF Executive Snapshot Print Footer */}
        <div className="hidden print-only border-t border-slate-300 pt-2 text-center text-[11px] text-slate-500">
          HDFC Pension — Internal &amp; Confidential | Generated Locally
        </div>
      </main>

      {/* Bottom Sticky Status & Hidden Items Counter Dock */}
      <footer className="fixed right-0 bottom-0 left-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-xs no-print dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Visible: <strong className="text-slate-800 dark:text-slate-100">{filteredVisibleItems.length}</strong> / {sheetScopedItems.length} initiatives
            </span>
            {hiddenSummaryElements.size > 0 && !presentationMode && (
              <button
                type="button"
                onClick={handleRestoreAllSummaryElements}
                className="hidden items-center gap-1 text-xs font-medium text-indigo-600 hover:underline sm:inline-flex dark:text-indigo-400"
              >
                Summary elements hidden ({hiddenSummaryElements.size}) · Restore
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHiddenModalOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                hiddenIds.size > 0
                  ? 'border-amber-300 bg-amber-50 text-amber-900 shadow-xs hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-200 dark:hover:bg-amber-900/70'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              <Eye className={`h-3.5 w-3.5 ${hiddenIds.size > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-slate-400'}`} />
              Hidden: {hiddenIds.size} {hiddenIds.size === 1 ? 'item' : 'items'}
            </button>

            {hiddenIds.size > 0 && (
              <button
                type="button"
                onClick={handleRestoreAll}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <RotateCcw className="h-3 w-3" />
                Restore All
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* Slide-Over Activity Timeline & Gate Detail Drawer */}
      <InitiativeDrawer
        item={selectedInitiative}
        onClose={() => setSelectedInitiativeId(null)}
        onUpdateAnnotations={handleUpdateAnnotations}
        onHideItem={handleHideItem}
        onDeleteItem={(id) => {
          const target = rawInitiatives.find((r) => r.id === id);
          handleDeleteInitiative(id, target?.initiativeName);
        }}
        presentationMode={presentationMode}
        sheetNames={sheetNames}
      />

      {/* Dashboard Delete Confirmation Dialog */}
      <ConfirmDialog
        open={pendingConfirm !== null}
        title={pendingConfirm?.title ?? ''}
        message={pendingConfirm?.message ?? ''}
        detail={pendingConfirm?.detail}
        confirmLabel={pendingConfirm?.confirmLabel}
        onConfirm={() => pendingConfirm?.onConfirm()}
        onCancel={() => setPendingConfirm(null)}
      />

      {/* Persistent Hidden Items Manager Modal */}
      <HiddenItemsModal
        open={hiddenModalOpen}
        onClose={() => setHiddenModalOpen(false)}
        hiddenItems={manuallyHiddenItems}
        onRestoreItem={handleRestoreItem}
        onRestoreAll={handleRestoreAll}
        sheetNames={sheetNames}
      />

      {/* Data Update & GitHub Pages Publish Modal */}
      <DataUpdateModal
        open={dataModalOpen}
        onClose={() => setDataModalOpen(false)}
        initiatives={rawInitiatives}
        sheetNames={sheetNames}
        lastPublishedAt={lastPublishedAt}
        hasLocalEdits={hasLocalEdits}
        onApplyImportedData={handleApplyImportedData}
        onAddInitiative={handleAddInitiative}
        onSyncFromPublished={() => syncFromPublishedJson(false)}
        onResetToBaseline={handleResetToSeed}
      />
    </div>
  );
}

export default App;
