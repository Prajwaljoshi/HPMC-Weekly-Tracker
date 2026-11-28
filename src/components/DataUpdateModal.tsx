import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  GitBranch,
  Plus,
  RefreshCw,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import {
  InitiativeRow,
  SheetNamesConfig,
  SheetSource,
  StageType,
  StatusType,
} from '../types/tracker';
import { exportTrackerDataJson, parseUploadedSpreadsheet } from '../utils/spreadsheetIo';
import { STAGE_ORDER, STATUS_ORDER } from '../utils/styles';

interface DataUpdateModalProps {
  open: boolean;
  onClose: () => void;
  initiatives: InitiativeRow[];
  sheetNames: SheetNamesConfig;
  lastPublishedAt: string | null;
  hasLocalEdits: boolean;
  onApplyImportedData: (
    rows: InitiativeRow[],
    detectedLabels: Partial<SheetNamesConfig>,
    notice: string
  ) => void;
  onAddInitiative: (newRow: InitiativeRow) => void;
  onSyncFromPublished: () => Promise<void>;
  onResetToBaseline: () => void;
}

export const DataUpdateModal: React.FC<DataUpdateModalProps> = ({
  open,
  onClose,
  initiatives,
  sheetNames,
  lastPublishedAt,
  hasLocalEdits,
  onApplyImportedData,
  onAddInitiative,
  onSyncFromPublished,
  onResetToBaseline,
}) => {
  const [activeTab, setActiveTab] = useState<'import' | 'add' | 'publish'>('import');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Add Initiative form state
  const [sheet, setSheet] = useState<SheetSource>('product');
  const [srNo, setSrNo] = useState('');
  const [initiativeName, setInitiativeName] = useState('');
  const [ownerOrProject, setOwnerOrProject] = useState('NPS PRO');
  const [currentStage, setCurrentStage] = useState<StageType>('Req Gathering');
  const [status, setStatus] = useState<StatusType>('On Track');
  const [startDateRaw, setStartDateRaw] = useState('');
  const [plannedEndRaw, setPlannedEndRaw] = useState('');
  const [blockerRaw, setBlockerRaw] = useState('');
  const [initialRemark, setInitialRemark] = useState('');

  if (!open) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      if (file.name.toLowerCase().endsWith('.json')) {
        const text = await file.text();
        const parsed = JSON.parse(text);
        const rows: InitiativeRow[] = Array.isArray(parsed) ? parsed : parsed.initiatives;
        if (!Array.isArray(rows) || rows.length === 0) {
          setStatusMsg('JSON file does not contain any valid initiatives.');
          return;
        }
        onApplyImportedData(
          rows,
          parsed.sheetNames || {},
          `Loaded ${rows.length} initiatives from "${file.name}".`
        );
        setStatusMsg(`Loaded ${rows.length} initiatives from "${file.name}".`);
      } else {
        const { initiatives: rows, sheetNames: tabs, detectedLabels } =
          await parseUploadedSpreadsheet(file);
        if (rows.length === 0) {
          setStatusMsg('No valid initiative rows detected in the uploaded spreadsheet.');
          return;
        }
        onApplyImportedData(
          rows,
          detectedLabels,
          `Loaded ${rows.length} initiatives from "${file.name}" (Sheets: ${tabs.join(', ')}).`
        );
        setStatusMsg(`Loaded ${rows.length} initiatives from "${file.name}".`);
      }
    } catch (err) {
      setStatusMsg(
        `Error reading file: ${err instanceof Error ? err.message : 'Unsupported format'}`
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleCreateInitiative = (e: React.FormEvent) => {
    e.preventDefault();
    if (!initiativeName.trim()) {
      setStatusMsg('Please enter an Initiative Name.');
      return;
    }
    const nextSr =
      srNo.trim() ||
      String(initiatives.filter((i) => i.sheet === sheet).length + 1);
    const newRow: InitiativeRow = {
      id: `${sheet}-${Date.now()}`,
      srNo: nextSr,
      sheet,
      initiativeName: initiativeName.trim(),
      ownerOrProject: ownerOrProject.trim() || (sheet === 'bsg' ? 'BSG' : 'NPS PRO'),
      currentStage,
      status,
      startDateRaw: startDateRaw.trim(),
      plannedEndRaw: plannedEndRaw.trim() || 'TBD',
      actualEndRaw: '',
      ageingRaw: '',
      devEffort: '',
      remarksRaw: initialRemark.trim(),
      blockerRaw: blockerRaw.trim(),
      lastUpdate: '',
      nextMilestoneDateRaw: '',
      callNotes: '',
      subRows: [],
      gates: {},
    };
    onAddInitiative(newRow);
    setInitiativeName('');
    setSrNo('');
    setStartDateRaw('');
    setPlannedEndRaw('');
    setBlockerRaw('');
    setInitialRemark('');
    setStatusMsg(`Added "${newRow.initiativeName}" to ${sheetNames[sheet]}.`);
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      await onSyncFromPublished();
      setStatusMsg('Synced with the latest published repository data (tracker-data.json).');
    } catch {
      setStatusMsg('Could not fetch ./data/tracker-data.json; using local baseline.');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
              <Database className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Dashboard Data Update Mode
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Upload new Excel/CSV sheets, add/edit items live, or publish updates to GitHub Pages.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50/80 px-5 pt-2 dark:border-slate-800 dark:bg-slate-900">
          {(
            [
              { id: 'import', label: '1. Import Excel / CSV / JSON' },
              { id: 'add', label: '2. Add New Initiative' },
              { id: 'publish', label: '3. Publish to GitHub Pages' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveTab(t.id);
                setStatusMsg(null);
              }}
              className={`border-b-2 px-3 py-2 text-xs font-semibold transition-colors ${
                activeTab === t.id
                  ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {statusMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          {activeTab === 'import' && (
            <div className="space-y-4">
              <input
                ref={fileRef}
                type="file"
                accept=".xlsx,.xls,.csv,.json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-8 text-center transition-colors hover:border-indigo-400 hover:bg-indigo-50/30 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:border-indigo-600 dark:hover:bg-indigo-950/20"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                  <Upload className="h-5 w-5" />
                </div>
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Click to choose your weekly Excel (.xlsx / .xls), CSV, or tracker-data.json
                </div>
                <p className="max-w-md text-xs text-slate-500 dark:text-slate-400">
                  All parsing happens 100% locally in your browser. Sheet tab names from your Excel
                  workbook are captured automatically.
                </p>
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-800/40">
                <div className="text-slate-600 dark:text-slate-300">
                  Need to revert local edits? Restore published or baseline data.
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSync}
                    disabled={syncing}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
                    Sync Published
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetToBaseline();
                      setStatusMsg('Restored built-in baseline dataset.');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Baseline
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'add' && (
            <form onSubmit={handleCreateInitiative} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 uppercase dark:text-slate-400">
                    Sheet
                  </label>
                  <select
                    value={sheet}
                    onChange={(e) => {
                      const val = e.target.value as SheetSource;
                      setSheet(val);
                      setOwnerOrProject(val === 'bsg' ? 'BSG' : 'NPS PRO');
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="product">{sheetNames.product}</option>
                    <option value="bsg">{sheetNames.bsg}</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 uppercase dark:text-slate-400">
                    Sr No.
                  </label>
                  <input
                    type="text"
                    value={srNo}
                    onChange={(e) => setSrNo(e.target.value)}
                    placeholder="Auto if blank"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 uppercase dark:text-slate-400">
                    Project / Task-Owner
                  </label>
                  <input
                    type="text"
                    value={ownerOrProject}
                    onChange={(e) => setOwnerOrProject(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 uppercase dark:text-slate-400">
                  Initiative Name *
                </label>
                <input
                  type="text"
                  required
                  value={initiativeName}
                  onChange={(e) => setInitiativeName(e.target.value)}
                  placeholder="e.g., Unified API Gateway v2"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 uppercase dark:text-slate-400">
                    Stage
                  </label>
                  <select
                    value={currentStage}
                    onChange={(e) => setCurrentStage(e.target.value as StageType)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {STAGE_ORDER.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 uppercase dark:text-slate-400">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as StatusType)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {STATUS_ORDER.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 uppercase dark:text-slate-400">
                    Start Date
                  </label>
                  <input
                    type="text"
                    value={startDateRaw}
                    onChange={(e) => setStartDateRaw(e.target.value)}
                    placeholder="28-Nov-26"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 uppercase dark:text-slate-400">
                    Planned End
                  </label>
                  <input
                    type="text"
                    value={plannedEndRaw}
                    onChange={(e) => setPlannedEndRaw(e.target.value)}
                    placeholder="TBD or 15-Dec-26"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 uppercase dark:text-slate-400">
                  Initial Remark (Optional)
                </label>
                <input
                  type="text"
                  value={initialRemark}
                  onChange={(e) => setInitialRemark(e.target.value)}
                  placeholder="28 Nov: Kickoff completed with stakeholders"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 uppercase dark:text-slate-400">
                  Blocker (with Owner) (Optional)
                </label>
                <input
                  type="text"
                  value={blockerRaw}
                  onChange={(e) => setBlockerRaw(e.target.value)}
                  placeholder="Owner: Summary"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Initiative
                </button>
              </div>
            </form>
          )}

          {activeTab === 'publish' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 dark:border-indigo-900 dark:bg-indigo-950/30">
                <h4 className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-indigo-900 uppercase dark:text-indigo-300">
                  <GitBranch className="h-4 w-4" />
                  How Everyone on GitHub Pages Gets Weekly Updates
                </h4>
                <ol className="mt-2.5 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  <li>
                    Update data in this dashboard via <strong>Tab 1 (Import Excel/CSV)</strong>,{' '}
                    <strong>Tab 2 (Add Initiative)</strong>, or by editing any row in its{' '}
                    <strong>Detail Drawer</strong>.
                  </li>
                  <li>
                    Click <strong>Download tracker-data.json</strong> below to export your full
                    consolidated dataset ({initiatives.length} initiatives + sheet names).
                  </li>
                  <li>
                    Replace <code className="rounded bg-white px-1 py-0.5 font-mono text-[11px] dark:bg-slate-800">public/data/tracker-data.json</code> in your GitHub repository (via git push or GitHub&rsquo;s web Upload button).
                  </li>
                  <li>
                    GitHub Actions automatically rebuilds &amp; deploys in ~30 seconds—and every
                    stakeholder opening your GitHub Pages URL automatically loads the new snapshot!
                  </li>
                </ol>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/50">
                <div className="space-y-0.5">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                    <FileJson className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    Current Snapshot: {initiatives.length} initiatives
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {hasLocalEdits
                      ? 'You have local changes ready to export for GitHub Pages.'
                      : lastPublishedAt
                      ? `Synced with published snapshot (${new Date(lastPublishedAt).toLocaleString()}).`
                      : 'Running on local baseline data.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    exportTrackerDataJson(initiatives, sheetNames);
                    setStatusMsg(
                      'Downloaded tracker-data.json. Commit it to public/data/tracker-data.json to update GitHub Pages.'
                    );
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download tracker-data.json
                </button>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-2.5 text-xs dark:border-slate-800">
                <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Or pull the latest committed data from the hosted repo:
                </span>
                <button
                  type="button"
                  onClick={handleSync}
                  disabled={syncing}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin' : ''}`} />
                  Reload Published JSON
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
