export type CyclePhaseId = 'menstrual' | 'follicular' | 'ovulatory' | 'luteal';
export type PeriodDurationSource = 'logged' | 'history_average' | 'baseline_estimate';

export interface CycleDayTile {
  dayNumber: number;
  dateKey: string;
  shortDate: string;
  fullDate: string;
  phase: CyclePhaseId;
  phaseLabel: string;
  phaseName: string;
  status: 'logged' | 'estimated';
  isToday: boolean;
  isFuture: boolean;
}

export interface CycleMapResult {
  anchorStartKey: string;
  periodEndKey: string | null;
  cycleLength: number;
  periodDurationDays: number;
  periodDurationSource: PeriodDurationSource;
  ovulationDayInCycle: number;
  fertileStartDay: number;
  fertileEndDay: number;
  predictedNextPeriodStartKey: string;
  predictedOvulationDateKey: string;
  fertileWindowStartKey: string;
  fertileWindowEndKey: string;
  currentCycleDay: number | null;
  currentPhase: CyclePhaseId | null;
  days: CycleDayTile[];
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Extracts a calendar-safe YYYY-MM-DD key.
 * - For ISO strings ("2026-12-20" or "2026-12-20T00:00:00.000Z"), preserves the YYYY-MM-DD date without local timezone shift.
 * - For Date objects (e.g. "today"), uses local calendar year/month/day.
 */
export function toDateKey(input: string | Date): string {
  if (typeof input === 'string') {
    const match = /^(\d{4}-\d{2}-\d{2})/.exec(input.trim());
    if (match) return match[1];
    const parsed = new Date(input);
    if (!Number.isNaN(parsed.getTime())) {
      return toDateKey(parsed);
    }
    return toDateKey(new Date());
  }
  const y = input.getFullYear();
  const m = String(input.getMonth() + 1).padStart(2, '0');
  const d = String(input.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateKeyToUtcMs(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
}

/**
 * Adds a whole number of calendar days using UTC calendar math, avoiding DST / timezone off-by-one bugs.
 */
export function addDaysToKey(dateKey: string, days: number): string {
  const dt = new Date(parseDateKeyToUtcMs(dateKey) + days * MS_PER_DAY);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Exact integer calendar-day difference (laterKey - earlierKey).
 */
export function diffDaysKeys(earlierKey: string, laterKey: string): number {
  return Math.round((parseDateKeyToUtcMs(laterKey) - parseDateKeyToUtcMs(earlierKey)) / MS_PER_DAY);
}

export function formatShortCalendarDate(dateKey: string): string {
  const [, m, d] = dateKey.split('-').map(Number);
  return `${MONTH_NAMES[(m || 1) - 1]} ${d}`;
}

export function formatFullCalendarDate(dateKey: string | null | undefined): string {
  if (!dateKey) return 'Not yet predicted';
  const key = toDateKey(dateKey);
  const [y, m, d] = key.split('-').map(Number);
  return `${MONTH_NAMES[(m || 1) - 1]} ${d}, ${y}`;
}

export function computePeriodDuration(
  periodStart: string,
  periodEnd: string | null | undefined,
  historicalDurations: number[],
  baselineDuration: number = 5
): { days: number; source: PeriodDurationSource } {
  const startKey = toDateKey(periodStart);
  if (periodEnd) {
    const endKey = toDateKey(periodEnd);
    const diff = diffDaysKeys(startKey, endKey);
    if (diff >= 0) {
      return {
        days: Math.min(15, Math.max(1, diff + 1)),
        source: 'logged',
      };
    }
  }

  if (historicalDurations.length > 0) {
    const sum = historicalDurations.reduce((acc, v) => acc + v, 0);
    return {
      days: Math.min(15, Math.max(1, Math.round(sum / historicalDurations.length))),
      source: 'history_average',
    };
  }

  return {
    days: Math.min(15, Math.max(1, baselineDuration || 5)),
    source: 'baseline_estimate',
  };
}

export function getCyclePhaseForDay(
  dayNumber: number,
  periodDurationDays: number,
  ovulationDayInCycle: number
): {
  phase: CyclePhaseId;
  phaseLabel: string;
  phaseName: string;
} {
  const fertileStartDay = Math.max(periodDurationDays + 1, ovulationDayInCycle - 4);
  const fertileEndDay = ovulationDayInCycle + 1;

  if (dayNumber <= periodDurationDays) {
    return {
      phase: 'menstrual',
      phaseLabel: 'Flow',
      phaseName: 'Menstrual Phase',
    };
  }
  if (dayNumber === ovulationDayInCycle) {
    return {
      phase: 'ovulatory',
      phaseLabel: 'Ovulation',
      phaseName: 'Ovulatory Phase (Est.)',
    };
  }
  if (dayNumber >= fertileStartDay && dayNumber <= fertileEndDay) {
    return {
      phase: 'ovulatory',
      phaseLabel: 'Fertile',
      phaseName: 'Fertile Window (Est.)',
    };
  }
  if (dayNumber < fertileStartDay) {
    return {
      phase: 'follicular',
      phaseLabel: 'Follicular',
      phaseName: 'Follicular Phase',
    };
  }
  return {
    phase: 'luteal',
    phaseLabel: 'Luteal',
    phaseName: 'Luteal Phase',
  };
}

export function buildCycleMap(params: {
  anchorStart: string;
  periodEnd?: string | null;
  cycleLength: number;
  periodDurationDays: number;
  periodDurationSource: PeriodDurationSource;
  todayKey?: string;
}): CycleMapResult {
  const anchorStartKey = toDateKey(params.anchorStart);
  const periodEndKey = params.periodEnd ? toDateKey(params.periodEnd) : null;
  const cycleLength = Math.min(90, Math.max(21, Math.round(params.cycleLength || 29)));
  const periodDurationDays = Math.min(
    cycleLength - 5,
    Math.max(1, Math.round(params.periodDurationDays || 5))
  );
  const todayKey = params.todayKey ? toDateKey(params.todayKey) : toDateKey(new Date());

  // Standard 14-day luteal estimate, ensured to stay after menstrual flow
  const ovulationDayInCycle = Math.max(periodDurationDays + 2, cycleLength - 14);
  const fertileStartDay = Math.max(periodDurationDays + 1, ovulationDayInCycle - 4);
  const fertileEndDay = ovulationDayInCycle + 1;

  const predictedNextPeriodStartKey = addDaysToKey(anchorStartKey, cycleLength);
  const predictedOvulationDateKey = addDaysToKey(anchorStartKey, ovulationDayInCycle - 1);
  const fertileWindowStartKey = addDaysToKey(anchorStartKey, fertileStartDay - 1);
  const fertileWindowEndKey = addDaysToKey(anchorStartKey, fertileEndDay - 1);

  const rawDay = diffDaysKeys(anchorStartKey, todayKey) + 1;
  const currentCycleDay = rawDay >= 1 ? rawDay : null;

  let currentPhase: CyclePhaseId | null = null;
  if (currentCycleDay !== null) {
    currentPhase = getCyclePhaseForDay(
      Math.min(currentCycleDay, cycleLength),
      periodDurationDays,
      ovulationDayInCycle
    ).phase;
  }

  const days: CycleDayTile[] = Array.from({ length: cycleLength }, (_, idx) => {
    const dayNumber = idx + 1;
    const dateKey = addDaysToKey(anchorStartKey, idx);
    const isFuture = dateKey > todayKey;
    const isToday = dateKey === todayKey;
    const phaseInfo = getCyclePhaseForDay(dayNumber, periodDurationDays, ovulationDayInCycle);

    const isLoggedFlowDay =
      phaseInfo.phase === 'menstrual' &&
      params.periodDurationSource === 'logged' &&
      !isFuture;

    return {
      dayNumber,
      dateKey,
      shortDate: formatShortCalendarDate(dateKey),
      fullDate: formatFullCalendarDate(dateKey),
      phase: phaseInfo.phase,
      phaseLabel: phaseInfo.phaseLabel,
      phaseName: phaseInfo.phaseName,
      status: isLoggedFlowDay ? 'logged' : 'estimated',
      isToday,
      isFuture,
    };
  });

  return {
    anchorStartKey,
    periodEndKey,
    cycleLength,
    periodDurationDays,
    periodDurationSource: params.periodDurationSource,
    ovulationDayInCycle,
    fertileStartDay,
    fertileEndDay,
    predictedNextPeriodStartKey,
    predictedOvulationDateKey,
    fertileWindowStartKey,
    fertileWindowEndKey,
    currentCycleDay,
    currentPhase,
    days,
  };
}
