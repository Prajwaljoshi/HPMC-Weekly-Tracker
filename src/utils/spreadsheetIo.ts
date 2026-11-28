import * as XLSX from 'xlsx';
import {
  ComputedInitiative,
  DEFAULT_SHEET_NAMES,
  InitiativeRow,
  SHEET2_GATES,
  SheetNamesConfig,
  SheetSource,
  StageType,
  StatusType,
  SubMilestoneRow,
} from '../types/tracker';

function normalizeStage(val: string): StageType {
  const s = val.trim().toLowerCase();
  if (!s || s === 'no update') return 'No Update';
  if (s.includes('req')) return 'Req Gathering';
  if (s === 'prd') return 'PRD';
  if (s === 'dev' || s === 'development') return 'Dev';
  if (s === 'uat') return 'UAT';
  if (s.includes('cug')) return 'Live CUG';
  if (s === 'live') return 'Live';
  return 'No Update';
}

function normalizeStatus(val: string): StatusType {
  const s = val.trim().toLowerCase();
  if (s === 'done' || s === 'completed') return 'Done';
  if (s.includes('track')) return 'On Track';
  if (s.includes('delay') || s.includes('risk')) return 'Delayed';
  return 'Not Started';
}

function cellStr(row: Record<string, unknown>, ...candidates: string[]): string {
  const keys = Object.keys(row);
  for (const cand of candidates) {
    const normCand = cand.toLowerCase().replace(/[^a-z0-9]/g, '');
    const matchedKey = keys.find(
      (k) => k.toLowerCase().replace(/[^a-z0-9]/g, '') === normCand
    );
    if (matchedKey !== undefined && row[matchedKey] !== undefined && row[matchedKey] !== null) {
      return String(row[matchedKey]).trim();
    }
  }
  return '';
}

function parseWorksheetRows(
  records: Record<string, unknown>[],
  sheetType: SheetSource
): InitiativeRow[] {
  const results: InitiativeRow[] = [];
  let lastParent: InitiativeRow | null = null;

  records.forEach((rec, idx) => {
    const srNo = cellStr(rec, 'Sr No.', 'Sr No', 'SrNo', 'Sr');
    const name = cellStr(rec, 'Initiative name', 'Initiative Name', 'Initiative');
    if (!name && !srNo) return;

    const lowerName = name.toLowerCase();
    const isSubPhase =
      !srNo &&
      lastParent &&
      sheetType === 'product' &&
      (lowerName === 'development' || lowerName === 'uat' || lowerName === 'go live');

    if (isSubPhase && lastParent) {
      const phaseName: SubMilestoneRow['phaseName'] =
        lowerName === 'development' ? 'Development' : lowerName === 'uat' ? 'UAT' : 'Go Live';
      const stageRaw = cellStr(rec, 'Current Stage', 'Stage');
      const statusRaw = cellStr(rec, 'Status');
      lastParent.subRows.push({
        id: `${lastParent.id}-sub-${lastParent.subRows.length + 1}`,
        parentId: lastParent.id,
        phaseName,
        currentStage: stageRaw ? normalizeStage(stageRaw) : '',
        status: statusRaw ? normalizeStatus(statusRaw) : '',
        startDateRaw: cellStr(rec, 'Start Date'),
        plannedEndRaw: cellStr(rec, 'Planned End Date'),
        actualEndRaw: cellStr(rec, 'Actual End Date'),
        ageingRaw: cellStr(rec, 'Ageing (days)', 'Ageing'),
        devEffort: cellStr(rec, 'Dev Effort'),
        remarksRaw: cellStr(rec, 'Remarks'),
        blockerRaw: cellStr(rec, 'Blocker (with Owner)', 'Blocker'),
        lastUpdate: cellStr(rec, 'Last Update'),
        nextMilestoneDateRaw: cellStr(rec, 'Next Milestone Date'),
        callNotes: cellStr(rec, 'Call Notes'),
      });
      return;
    }

    const gates: InitiativeRow['gates'] = {};
    if (sheetType === 'bsg') {
      SHEET2_GATES.forEach((g) => {
        const val = cellStr(rec, g.columnHeader, g.label);
        if (val) gates[g.key] = val;
      });
    }

    const row: InitiativeRow = {
      id: `${sheetType}-${srNo || idx + 1}-${idx}`,
      srNo: srNo || String(idx + 1),
      sheet: sheetType,
      initiativeName: name,
      ownerOrProject:
        cellStr(rec, 'Project', 'Task- Owner', 'Task-Owner', 'Project / Task-Owner') ||
        (sheetType === 'bsg' ? 'BSG' : 'Unassigned'),
      currentStage: normalizeStage(cellStr(rec, 'Current Stage', 'Stage')),
      status: normalizeStatus(cellStr(rec, 'Status')),
      startDateRaw: cellStr(rec, 'Start Date'),
      plannedEndRaw: cellStr(rec, 'Planned End Date'),
      actualEndRaw: cellStr(rec, 'Actual End Date'),
      ageingRaw: cellStr(rec, 'Ageing (days)', 'Ageing'),
      devEffort: cellStr(rec, 'Dev Effort'),
      remarksRaw: cellStr(rec, 'Remarks'),
      blockerRaw: cellStr(rec, 'Blocker (with Owner)', 'Blocker'),
      lastUpdate: cellStr(rec, 'Last Update'),
      nextMilestoneDateRaw: cellStr(rec, 'Next Milestone Date'),
      callNotes: cellStr(rec, 'Call Notes'),
      subRows: [],
      gates,
    };

    results.push(row);
    lastParent = row;
  });

  return results;
}

/**
 * Strictly in-browser parsing of uploaded .xlsx, .xls, or .csv files.
 * Zero network calls; all file reading happens inside browser memory.
 */
export async function parseUploadedSpreadsheet(file: File): Promise<{
  initiatives: InitiativeRow[];
  sheetNames: string[];
  detectedLabels: Partial<SheetNamesConfig>;
}> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', raw: false });
  const allRows: InitiativeRow[] = [];
  const detectedLabels: Partial<SheetNamesConfig> = {};

  workbook.SheetNames.forEach((sheetName, index) => {
    const ws = workbook.Sheets[sheetName];
    const records = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });
    if (records.length === 0) return;

    const sampleKeys = Object.keys(records[0]).map((k) => k.toLowerCase());
    const looksLikeBsg =
      sheetName.toLowerCase().includes('bsg') ||
      sampleKeys.some((k) => k.includes('task') || k.includes('prd creation') || k.includes('vendor onb'));

    const inferredSheet: SheetSource = looksLikeBsg ? 'bsg' : index === 1 && workbook.SheetNames.length > 1 ? 'bsg' : 'product';
    if (!detectedLabels[inferredSheet]) {
      detectedLabels[inferredSheet] = sheetName;
    }
    allRows.push(...parseWorksheetRows(records, inferredSheet));
  });

  return {
    initiatives: allRows,
    sheetNames: workbook.SheetNames,
    detectedLabels,
  };
}

export function exportVisibleInitiativesToCsv(
  items: ComputedInitiative[],
  filename = 'portfolio-weekly-tracker.csv',
  sheetNames: SheetNamesConfig = DEFAULT_SHEET_NAMES
) {
  const headers = [
    'Source Sheet',
    'Sr No.',
    'Initiative Name',
    'Project / Task-Owner',
    'Current Stage',
    'Status',
    'Start Date',
    'Latest Planned End Date',
    'Planned Revisions',
    'Slippage (days)',
    'Actual End Date',
    'Delivery Delta',
    'Ageing (days)',
    'Dev Effort',
    'Blocker (with Owner)',
    'Latest Remark Date',
    'Latest Remark',
    'Last Update',
    'Next Milestone Date',
    'Call Notes',
  ];

  const escapeCsv = (val: string | number | null | undefined) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = items.map((item) => [
    item.sheet === 'product' ? sheetNames.product : sheetNames.bsg,
    item.srNo,
    item.initiativeName,
    item.ownerOrProject,
    item.currentStage,
    item.status,
    item.startParsed.formatted,
    item.plannedInfo.latestFormatted,
    item.plannedInfo.revisionCount || 0,
    item.plannedInfo.slippageDays ?? '',
    item.actualParsed.formatted,
    item.deliveryDelta?.label ?? '',
    item.ageingDays ?? '',
    item.devEffort,
    item.blockerInfo?.raw ?? '',
    item.latestRemark?.dateLabel ?? '',
    item.latestRemark?.text ?? '',
    item.lastUpdate,
    item.nextMilestoneParsed.formatted,
    item.callNotes,
  ]);

  const csvContent =
    '\uFEFF' + [headers, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportVisibleInitiativesToXlsx(
  items: ComputedInitiative[],
  filename = 'portfolio-weekly-tracker.xlsx',
  sheetNames: SheetNamesConfig = DEFAULT_SHEET_NAMES
) {
  const sheetData = items.map((item) => ({
    'Source Sheet': item.sheet === 'product' ? sheetNames.product : sheetNames.bsg,
    'Sr No.': item.srNo,
    'Initiative Name': item.initiativeName,
    'Project / Task-Owner': item.ownerOrProject,
    'Current Stage': item.currentStage,
    Status: item.status,
    'Start Date': item.startParsed.formatted,
    'Latest Planned End Date': item.plannedInfo.latestFormatted,
    'Baseline Planned Date': item.plannedInfo.baselineFormatted ?? '',
    'Revisions Count': item.plannedInfo.revisionCount,
    'Slippage (days)': item.plannedInfo.slippageDays ?? '',
    'Actual End Date': item.actualParsed.formatted,
    'Delivery Delta': item.deliveryDelta?.label ?? '',
    'Ageing (days)': item.ageingDays ?? '',
    'Dev Effort': item.devEffort,
    'Blocker (with Owner)': item.blockerInfo?.raw ?? '',
    'Latest Remark': item.latestRemark ? `${item.latestRemark.dateLabel}: ${item.latestRemark.text}` : '',
    'All Remarks': item.remarksRaw,
    'Last Update': item.lastUpdate,
    'Next Milestone Date': item.nextMilestoneParsed.formatted,
    'Call Notes': item.callNotes,
  }));

  const ws = XLSX.utils.json_to_sheet(sheetData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Visible Portfolio');
  XLSX.writeFile(wb, filename);
}

export interface PublishedTrackerPayload {
  version: number;
  updatedAt: string;
  sheetNames: SheetNamesConfig;
  initiatives: InitiativeRow[];
}

export function exportTrackerDataJson(
  initiatives: InitiativeRow[],
  sheetNames: SheetNamesConfig
) {
  const payload: PublishedTrackerPayload = {
    version: 1,
    updatedAt: new Date().toISOString(),
    sheetNames,
    initiatives,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'tracker-data.json';
  link.click();
  URL.revokeObjectURL(url);
}
