export type SheetSource = 'product' | 'bsg';

export type StageType =
  | 'Req Gathering'
  | 'PRD'
  | 'Dev'
  | 'UAT'
  | 'Live CUG'
  | 'Live'
  | 'No Update';

export type StatusType = 'Done' | 'On Track' | 'Delayed' | 'Not Started';

export type Sheet2GateKey =
  | 'reqGathering'
  | 'prdCreation'
  | 'prdSignedOff'
  | 'devEffort'
  | 'budgetApproval'
  | 'vendorOnb'
  | 'development'
  | 'uat'
  | 'goLive';

export interface Sheet2GateMeta {
  key: Sheet2GateKey;
  label: string;
  shortLabel: string;
  columnHeader: string;
}

export const SHEET2_GATES: Sheet2GateMeta[] = [
  { key: 'reqGathering', label: 'Req Gathering', shortLabel: 'Req', columnHeader: 'Req Gathering' },
  { key: 'prdCreation', label: 'PRD Creation', shortLabel: 'PRD', columnHeader: 'PRD creation' },
  { key: 'prdSignedOff', label: 'PRD Signed Off', shortLabel: 'Sign-off', columnHeader: 'PRD signed off' },
  { key: 'devEffort', label: 'Dev Effort', shortLabel: 'Effort', columnHeader: 'Dev Effort' },
  { key: 'budgetApproval', label: 'Budget Approval', shortLabel: 'Budget', columnHeader: 'Budget approval' },
  { key: 'vendorOnb', label: 'Vendor Onboarding', shortLabel: 'Vendor', columnHeader: 'Vendor Onb' },
  { key: 'development', label: 'Development', shortLabel: 'Dev', columnHeader: 'Development' },
  { key: 'uat', label: 'UAT', shortLabel: 'UAT', columnHeader: 'UAT' },
  { key: 'goLive', label: 'Go Live', shortLabel: 'Live', columnHeader: 'Go Live' },
];

export interface SubMilestoneRow {
  id: string;
  parentId: string;
  phaseName: 'Development' | 'UAT' | 'Go Live';
  currentStage: StageType | '';
  status: StatusType | '';
  startDateRaw: string;
  plannedEndRaw: string;
  actualEndRaw: string;
  ageingRaw: string;
  devEffort: string;
  remarksRaw: string;
  blockerRaw: string;
  lastUpdate: string;
  nextMilestoneDateRaw: string;
  callNotes: string;
}

export interface InitiativeRow {
  id: string;
  srNo: string;
  sheet: SheetSource;
  initiativeName: string;
  ownerOrProject: string;
  currentStage: StageType;
  status: StatusType;
  startDateRaw: string;
  plannedEndRaw: string;
  actualEndRaw: string;
  ageingRaw: string;
  devEffort: string;
  remarksRaw: string;
  blockerRaw: string;
  lastUpdate: string;
  nextMilestoneDateRaw: string;
  callNotes: string;
  subRows: SubMilestoneRow[];
  gates: Partial<Record<Sheet2GateKey, string>>;
}

export interface RemarkEntry {
  id: string;
  dateLabel: string;
  parsedDateIso: string | null;
  text: string;
  isUndated: boolean;
}

export interface ParsedDateItem {
  raw: string;
  iso: string | null;
  formatted: string;
}

export interface PlannedDateInfo {
  raw: string;
  history: ParsedDateItem[];
  latestFormatted: string;
  latestIso: string | null;
  baselineFormatted: string | null;
  baselineIso: string | null;
  revisionCount: number;
  slippageDays: number | null;
  statusKind: 'tbd' | 'awaited' | 'date' | 'blank';
}

export interface BlockerInfo {
  raw: string;
  summary: string;
  owner: string | null;
  isExplicit: boolean;
}

export interface DeliveryDelta {
  diffDays: number;
  label: string;
  kind: 'early' | 'late' | 'on-time';
}

export interface ComputedInitiative extends InitiativeRow {
  startParsed: ParsedDateItem;
  plannedInfo: PlannedDateInfo;
  actualParsed: ParsedDateItem;
  nextMilestoneParsed: ParsedDateItem;
  ageingDays: number | null;
  ageingIsComputed: boolean;
  deliveryDelta: DeliveryDelta | null;
  remarksList: RemarkEntry[];
  latestRemark: RemarkEntry | null;
  olderRemarksCount: number;
  daysSinceLastRemark: number | null;
  isStale: boolean;
  blockerInfo: BlockerInfo | null;
  inferredDependency: BlockerInfo | null;
  nextMilestoneUrgency: 'overdue' | 'due-soon' | 'normal' | null;
  daysUntilNextMilestone: number | null;
}

export type SheetFilterMode = 'unified' | 'product' | 'bsg';
export type ViewMode = 'table' | 'timeline' | 'blockers';
export type DensityMode = 'compact' | 'comfortable';

export type SortColumn =
  | 'default'
  | 'srNo'
  | 'initiativeName'
  | 'ownerOrProject'
  | 'currentStage'
  | 'status'
  | 'startDate'
  | 'plannedEndDate'
  | 'ageing'
  | 'latestRemarkDate';

export type SortDirection = 'asc' | 'desc';

export type OptionalColumnKey =
  | 'source'
  | 'startDate'
  | 'actualEndDate'
  | 'ageing'
  | 'devEffort'
  | 'blocker'
  | 'lastUpdate'
  | 'nextMilestone'
  | 'callNotes'
  | 'gate_reqGathering'
  | 'gate_prdCreation'
  | 'gate_prdSignedOff'
  | 'gate_devEffort'
  | 'gate_budgetApproval'
  | 'gate_vendorOnb'
  | 'gate_development'
  | 'gate_uat'
  | 'gate_goLive';

export type SummaryElementKey =
  | 'kpiTotal'
  | 'kpiOnTrack'
  | 'kpiDelayed'
  | 'kpiBlockers'
  | 'kpiUpcoming'
  | 'chartStage'
  | 'chartOwner';

export interface SheetNamesConfig {
  product: string;
  bsg: string;
}

export const DEFAULT_SHEET_NAMES: SheetNamesConfig = {
  product: 'Product & Engineering Tracker',
  bsg: 'Business Solutions / BSG Tracker',
};

export type InitiativeAnnotationPatch = Partial<
  Pick<
    InitiativeRow,
    | 'initiativeName'
    | 'ownerOrProject'
    | 'currentStage'
    | 'status'
    | 'startDateRaw'
    | 'plannedEndRaw'
    | 'actualEndRaw'
    | 'devEffort'
    | 'lastUpdate'
    | 'nextMilestoneDateRaw'
    | 'blockerRaw'
    | 'callNotes'
    | 'remarksRaw'
  >
> & { newRemarkLine?: string };
