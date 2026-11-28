import { SHEET2_GATES } from '../types/tracker.ts';
import type {
  BlockerInfo,
  ComputedInitiative,
  DeliveryDelta,
  InitiativeRow,
  ParsedDateItem,
  PlannedDateInfo,
  RemarkEntry,
  Sheet2GateKey,
  StageType,
} from '../types/tracker.ts';

const MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function toIsoDate(year: number, monthIndex: number, day: number): string | null {
  const dt = new Date(Date.UTC(year, monthIndex, day));
  if (
    Number.isNaN(dt.getTime()) ||
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== monthIndex ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

export function formatIsoToDdMmmYy(iso: string | null): string {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return `${String(d).padStart(2, '0')}-${MONTH_SHORT[m - 1]}-${String(y).slice(-2)}`;
}

export function formatIsoToShortDdMmm(iso: string | null): string {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return `${String(d).padStart(2, '0')} ${MONTH_SHORT[m - 1]}`;
}

export function diffCalendarDays(fromIso: string | null, toIso: string | null): number | null {
  if (!fromIso || !toIso) return null;
  const a = Date.parse(`${fromIso}T00:00:00Z`);
  const b = Date.parse(`${toIso}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.round((b - a) / 86_400_000);
}

export function parseFlexibleDate(rawValue: string, defaultYear = 2026): ParsedDateItem {
  const raw = (rawValue || '').trim();
  if (!raw) {
    return { raw: '', iso: null, formatted: '—' };
  }
  const lower = raw.toLowerCase();
  if (lower === 'tbd' || lower === 'awaited' || lower === 'n/a' || lower === '-') {
    return { raw, iso: null, formatted: raw };
  }

  // Format: M/D/YYYY or M/D/YY (e.g. 8/14/2026, 11/27/2026)
  const slashMatch = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (slashMatch) {
    const month = Number(slashMatch[1]) - 1;
    const day = Number(slashMatch[2]);
    const yRaw = Number(slashMatch[3]);
    const year = yRaw < 100 ? 2000 + yRaw : yRaw;
    const iso = toIsoDate(year, month, day);
    return { raw, iso, formatted: iso ? formatIsoToDdMmmYy(iso) : raw };
  }

  // Format: YYYY-MM-DD
  const isoMatch = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    const iso = toIsoDate(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
    return { raw, iso, formatted: iso ? formatIsoToDdMmmYy(iso) : raw };
  }

  // Format: DD-MMM-YY, DD MMM YY, DD-MMM-YYYY, DDth MMM, DD MMM
  const textMatch = raw.match(/^(\d{1,2})(?:st|nd|rd|th)?[\s\-]+([A-Za-z]+)(?:[\s\-]+(\d{2,4}))?$/);
  if (textMatch) {
    const day = Number(textMatch[1]);
    const monthKey = textMatch[2].toLowerCase();
    const month = MONTHS[monthKey];
    if (month !== undefined) {
      let year = defaultYear;
      if (textMatch[3]) {
        const yNum = Number(textMatch[3]);
        year = yNum < 100 ? 2000 + yNum : yNum;
      } else if (month <= 2) {
        // Milestones like "26-Mar" in late-2026 sheets typically point to next year (2027)
        year = defaultYear + 1;
      }
      const iso = toIsoDate(year, month, day);
      return { raw, iso, formatted: iso ? formatIsoToDdMmmYy(iso) : raw };
    }
  }

  return { raw, iso: null, formatted: raw };
}

export function parsePlannedEndDates(rawValue: string): PlannedDateInfo {
  const raw = (rawValue || '').trim();
  if (!raw) {
    return {
      raw: '',
      history: [],
      latestFormatted: '—',
      latestIso: null,
      baselineFormatted: null,
      baselineIso: null,
      revisionCount: 0,
      slippageDays: null,
      statusKind: 'blank',
    };
  }

  const lower = raw.toLowerCase();
  if (lower === 'tbd') {
    return {
      raw,
      history: [],
      latestFormatted: 'TBD',
      latestIso: null,
      baselineFormatted: null,
      baselineIso: null,
      revisionCount: 0,
      slippageDays: null,
      statusKind: 'tbd',
    };
  }
  if (lower === 'awaited') {
    return {
      raw,
      history: [],
      latestFormatted: 'Awaited',
      latestIso: null,
      baselineFormatted: null,
      baselineIso: null,
      revisionCount: 0,
      slippageDays: null,
      statusKind: 'awaited',
    };
  }

  const tokens = raw
    .split(/\r?\n|→|->/)
    .map((s) => s.trim())
    .filter(Boolean);

  const history = tokens.map((token) => parseFlexibleDate(token));
  const latest = history[history.length - 1];
  const baseline = history.length > 1 ? history[0] : null;
  const slippageDays = baseline && latest ? diffCalendarDays(baseline.iso, latest.iso) : null;

  return {
    raw,
    history,
    latestFormatted: latest ? latest.formatted : raw,
    latestIso: latest ? latest.iso : null,
    baselineFormatted: baseline ? baseline.formatted : null,
    baselineIso: baseline ? baseline.iso : null,
    revisionCount: history.length > 1 ? history.length : 0,
    slippageDays,
    statusKind: 'date',
  };
}

export function parseRemarks(rawValue: string): RemarkEntry[] {
  const raw = (rawValue || '').trim();
  if (!raw) return [];

  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const datePrefixRegex =
    /^(\d{1,2})(?:st|nd|rd|th)?\s*([A-Za-z]{3,9})(?:\s+(\d{2,4}))?\s*(?::-|:|-)\s*(.*)$/;

  const entries: RemarkEntry[] = [];

  lines.forEach((line, idx) => {
    const match = line.match(datePrefixRegex);
    if (match) {
      const day = Number(match[1]);
      const monthName = match[2];
      const monthIndex = MONTHS[monthName.toLowerCase()];
      if (monthIndex !== undefined) {
        const yearNum = match[3] ? (Number(match[3]) < 100 ? 2000 + Number(match[3]) : Number(match[3])) : 2026;
        const iso = toIsoDate(yearNum, monthIndex, day);
        const dateLabel = `${String(day).padStart(2, '0')} ${MONTH_SHORT[monthIndex]}`;
        const body = (match[4] || '').trim();
        entries.push({
          id: `rem-${idx}-${dateLabel}`,
          dateLabel,
          parsedDateIso: iso,
          text: body || 'No update details logged for this date.',
          isUndated: false,
        });
        return;
      }
    }

    entries.push({
      id: `rem-${idx}-note`,
      dateLabel: 'Note',
      parsedDateIso: null,
      text: line,
      isUndated: true,
    });
  });

  // Ensure dated entries remain newest-first when dates are present, keeping undated notes at end
  const dated = entries.filter((e) => !e.isUndated);
  const undated = entries.filter((e) => e.isUndated);
  dated.sort((a, b) => {
    if (!a.parsedDateIso && !b.parsedDateIso) return 0;
    if (!a.parsedDateIso) return 1;
    if (!b.parsedDateIso) return -1;
    return b.parsedDateIso.localeCompare(a.parsedDateIso);
  });

  return [...dated, ...undated];
}

export function parseBlocker(rawValue: string): BlockerInfo | null {
  const raw = (rawValue || '').trim();
  if (!raw) return null;

  // Support patterns like "Owner: Summary", "Summary (Owner)", "Owner - Summary", "[Owner] Summary"
  const bracketMatch = raw.match(/^\[([^\]]+)\]\s*(.+)$/);
  if (bracketMatch) {
    return {
      raw,
      owner: bracketMatch[1].trim(),
      summary: bracketMatch[2].trim(),
      isExplicit: true,
    };
  }

  const colonMatch = raw.match(/^([^:]{2,32}):\s*(.+)$/);
  if (colonMatch) {
    return {
      raw,
      owner: colonMatch[1].trim(),
      summary: colonMatch[2].trim(),
      isExplicit: true,
    };
  }

  const parenMatch = raw.match(/^(.+?)\s*\(([^)]{2,30})\)$/);
  if (parenMatch) {
    return {
      raw,
      summary: parenMatch[1].trim(),
      owner: parenMatch[2].trim(),
      isExplicit: true,
    };
  }

  const dashMatch = raw.match(/^([A-Za-z0-9 &/]{2,28})\s+[-–]\s+(.+)$/);
  if (dashMatch) {
    return {
      raw,
      owner: dashMatch[1].trim(),
      summary: dashMatch[2].trim(),
      isExplicit: true,
    };
  }

  return {
    raw,
    summary: raw,
    owner: null,
    isExplicit: true,
  };
}

export function inferDependencyFromRemarks(row: InitiativeRow, remarks: RemarkEntry[]): BlockerInfo | null {
  if (row.status === 'Done' || row.currentStage === 'Live') return null;
  const combined = remarks.map((r) => r.text).join(' | ');
  if (!combined) return null;

  const patterns: Array<{ regex: RegExp; owner: string }> = [
    { regex: /infobip/i, owner: 'Infobip (Vendor)' },
    { regex: /zoho/i, owner: 'Zoho / Network Team' },
    { regex: /network team/i, owner: 'Network Team' },
    { regex: /finance/i, owner: 'Finance (CBA)' },
    { regex: /cba pending from business/i, owner: 'Business Team (CBA)' },
    { regex: /other project priority/i, owner: 'Product / Tech Bandwidth' },
    { regex: /awaiting development timelines/i, owner: 'Engineering Team' },
    { regex: /pending sign off/i, owner: 'Operations Sign-off' },
    { regex: /hr tech and it team/i, owner: 'HR Tech & IT Team' },
    { regex: /zomato needs to comeback/i, owner: 'Zomato' },
    { regex: /test data dependency/i, owner: 'QA / Partner Test Data' },
  ];

  for (const p of patterns) {
    if (p.regex.test(combined)) {
      const matchingRemark = remarks.find((r) => p.regex.test(r.text)) || remarks[0];
      return {
        raw: matchingRemark.text,
        summary: matchingRemark.text,
        owner: p.owner,
        isExplicit: false,
      };
    }
  }
  return null;
}

export function computeAgeingDays(
  startParsed: ParsedDateItem,
  actualParsed: ParsedDateItem,
  ageingRaw: string,
  referenceIso: string
): { days: number | null; isComputed: boolean } {
  const trimmed = (ageingRaw || '').trim();
  if (trimmed !== '' && !Number.isNaN(Number(trimmed))) {
    return { days: Math.max(0, Math.round(Number(trimmed))), isComputed: false };
  }
  if (!startParsed.iso) {
    return { days: null, isComputed: false };
  }
  const endIso = actualParsed.iso || referenceIso;
  const diff = diffCalendarDays(startParsed.iso, endIso);
  if (diff === null) return { days: null, isComputed: false };
  return { days: Math.max(0, diff), isComputed: true };
}

export function computeDeliveryDelta(
  plannedInfo: PlannedDateInfo,
  actualParsed: ParsedDateItem
): DeliveryDelta | null {
  if (!plannedInfo.latestIso || !actualParsed.iso) return null;
  const diff = diffCalendarDays(plannedInfo.latestIso, actualParsed.iso);
  if (diff === null) return null;
  if (diff === 0) {
    return { diffDays: 0, label: 'On date', kind: 'on-time' };
  }
  if (diff < 0) {
    return { diffDays: diff, label: `${Math.abs(diff)}d early`, kind: 'early' };
  }
  return { diffDays: diff, label: `+${diff}d late`, kind: 'late' };
}

export function enrichInitiative(row: InitiativeRow, referenceIso: string): ComputedInitiative {
  const startParsed = parseFlexibleDate(row.startDateRaw);
  const plannedInfo = parsePlannedEndDates(row.plannedEndRaw);
  const actualParsed = parseFlexibleDate(row.actualEndRaw);
  const nextMilestoneParsed = parseFlexibleDate(row.nextMilestoneDateRaw);

  const { days: ageingDays, isComputed: ageingIsComputed } = computeAgeingDays(
    startParsed,
    actualParsed,
    row.ageingRaw,
    referenceIso
  );

  const deliveryDelta = computeDeliveryDelta(plannedInfo, actualParsed);
  const remarksList = parseRemarks(row.remarksRaw);
  const latestRemark = remarksList[0] || null;
  const olderRemarksCount = Math.max(0, remarksList.length - 1);

  let daysSinceLastRemark: number | null = null;
  if (latestRemark?.parsedDateIso) {
    daysSinceLastRemark = diffCalendarDays(latestRemark.parsedDateIso, referenceIso);
  }

  const isActive = row.status !== 'Done';
  const isStale =
    isActive &&
    (remarksList.length === 0 ||
      daysSinceLastRemark === null ||
      daysSinceLastRemark > 7);

  const blockerInfo = parseBlocker(row.blockerRaw);
  const inferredDependency = blockerInfo ? null : inferDependencyFromRemarks(row, remarksList);

  let daysUntilNextMilestone: number | null = null;
  let nextMilestoneUrgency: 'overdue' | 'due-soon' | 'normal' | null = null;
  if (nextMilestoneParsed.iso) {
    daysUntilNextMilestone = diffCalendarDays(referenceIso, nextMilestoneParsed.iso);
    if (daysUntilNextMilestone !== null) {
      if (daysUntilNextMilestone < 0 && row.status !== 'Done') {
        nextMilestoneUrgency = 'overdue';
      } else if (daysUntilNextMilestone >= 0 && daysUntilNextMilestone <= 7) {
        nextMilestoneUrgency = 'due-soon';
      } else {
        nextMilestoneUrgency = 'normal';
      }
    }
  }

  return {
    ...row,
    startParsed,
    plannedInfo,
    actualParsed,
    nextMilestoneParsed,
    ageingDays,
    ageingIsComputed,
    deliveryDelta,
    remarksList,
    latestRemark,
    olderRemarksCount,
    daysSinceLastRemark,
    isStale,
    blockerInfo,
    inferredDependency,
    nextMilestoneUrgency,
    daysUntilNextMilestone,
  };
}

export function getGateStatusForInitiative(
  item: InitiativeRow,
  gateKey: Sheet2GateKey
): { value: string; state: 'done' | 'active' | 'pending' | 'empty'; inferred: boolean } {
  const explicit = (item.gates?.[gateKey] || '').trim();
  if (explicit) {
    const lower = explicit.toLowerCase();
    if (lower.includes('done') || lower.includes('complete') || lower.includes('sign') || lower.includes('live') || /\d/.test(lower)) {
      return { value: explicit, state: 'done', inferred: false };
    }
    if (lower.includes('progress') || lower.includes('active') || lower.includes('wip')) {
      return { value: explicit, state: 'active', inferred: false };
    }
    return { value: explicit, state: 'pending', inferred: false };
  }

  // Fallback stage progression mapping for Sheet 2 when individual gate cells are blank
  const stageGateIndex: Record<StageType, number> = {
    'No Update': -1,
    'Req Gathering': 0,
    PRD: 1,
    Dev: 6,
    UAT: 7,
    'Live CUG': 8,
    Live: 8,
  };

  const gateIdx = SHEET2_GATES.findIndex((g) => g.key === gateKey);
  const currentIdx = stageGateIndex[item.currentStage] ?? -1;

  if (item.status === 'Done') {
    return { value: 'Completed', state: 'done', inferred: true };
  }
  if (currentIdx < 0) {
    return { value: '—', state: 'empty', inferred: true };
  }
  if (gateIdx < currentIdx) {
    return { value: 'Passed', state: 'done', inferred: true };
  }
  if (gateIdx === currentIdx) {
    return { value: 'Current Gate', state: 'active', inferred: true };
  }
  return { value: 'Pending', state: 'pending', inferred: true };
}
