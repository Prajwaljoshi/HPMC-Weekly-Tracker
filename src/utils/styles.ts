import { DEFAULT_SHEET_NAMES, SheetNamesConfig, SheetSource, StageType, StatusType } from '../types/tracker';

export function getStatusStyles(status: StatusType | ''): {
  badge: string;
  dot: string;
  bar: string;
  label: string;
} {
  switch (status) {
    case 'Done':
      return {
        badge:
          'bg-emerald-50 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/80',
        dot: 'bg-emerald-500',
        bar: 'bg-emerald-500',
        label: 'Done',
      };
    case 'On Track':
      return {
        badge:
          'bg-sky-50 text-sky-800 border-sky-200/80 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/80',
        dot: 'bg-sky-500',
        bar: 'bg-sky-500',
        label: 'On Track',
      };
    case 'Delayed':
      return {
        badge:
          'bg-rose-50 text-rose-800 border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/80',
        dot: 'bg-rose-500',
        bar: 'bg-rose-500',
        label: 'Delayed',
      };
    case 'Not Started':
    default:
      return {
        badge:
          'bg-slate-100 text-slate-700 border-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
        dot: 'bg-slate-400',
        bar: 'bg-slate-400',
        label: status || 'Not Set',
      };
  }
}

export function getStageStyles(stage: StageType | ''): string {
  switch (stage) {
    case 'Live':
      return 'bg-emerald-50/90 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800';
    case 'Live CUG':
      return 'bg-teal-50/90 text-teal-800 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800';
    case 'UAT':
      return 'bg-violet-50/90 text-violet-800 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800';
    case 'Dev':
      return 'bg-amber-50/90 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800';
    case 'PRD':
      return 'bg-sky-50/90 text-sky-800 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800';
    case 'Req Gathering':
      return 'bg-indigo-50/90 text-indigo-800 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800';
    case 'No Update':
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700';
  }
}

export function getSheetTagStyles(
  sheet: SheetSource,
  sheetNames: SheetNamesConfig = DEFAULT_SHEET_NAMES
): {
  label: string;
  shortLabel: string;
  className: string;
} {
  if (sheet === 'product') {
    const label = sheetNames.product || DEFAULT_SHEET_NAMES.product;
    return {
      label,
      shortLabel: label.length > 16 ? 'Product' : label,
      className:
        'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/80',
    };
  }
  const label = sheetNames.bsg || DEFAULT_SHEET_NAMES.bsg;
  return {
    label,
    shortLabel: label.length > 16 ? 'BSG' : label,
    className:
      'bg-cyan-50 text-cyan-800 border-cyan-200/80 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800/80',
  };
}

export const STAGE_ORDER: StageType[] = [
  'Req Gathering',
  'PRD',
  'Dev',
  'UAT',
  'Live CUG',
  'Live',
  'No Update',
];

export const STATUS_ORDER: StatusType[] = ['Delayed', 'On Track', 'Not Started', 'Done'];
