function formatLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export type SleepQuality = 'Restful' | 'Fair' | 'Disrupted';
export type HabitTabId = 'plan' | 'water' | 'sleep' | 'exercise' | 'weight' | 'mood';
export type BmiBand = 'underweight' | 'healthy' | 'overweight' | 'obese';

export interface HabitDayEntry {
  dateKey: string;
  waterLiters: number;
  sleepHours: number;
  sleepQuality: SleepQuality;
  steps: number;
  activities: string[];
  completedPlanIds: string[];
  weightKg: number | null;
  mood: string;
  moodNote: string;
}

export interface HabitTrackerStore {
  waterGoalLiters: number;
  stepGoal: number;
  entries: Record<string, HabitDayEntry>;
}

export interface BmiDailyActivity {
  id: string;
  title: string;
  detail: string;
  category: 'Water' | 'Sleep' | 'Activity' | 'Weight' | 'Mood';
  linkedTab?: Exclude<HabitTabId, 'plan'>;
  autoCompleted: boolean;
  completed: boolean;
}

export interface BmiGuidanceContext {
  bmi: number;
  band: BmiBand;
  label: string;
  focusSummary: string;
  recommendedWaterLiters: number;
  recommendedSteps: number;
}

export interface RewardTier {
  label: string;
  minDays: number;
  bonusPoints: number;
  nextLabel: string | null;
  nextTargetDays: number | null;
}

export interface HabitSummary {
  bmiContext: BmiGuidanceContext;
  dailyPlan: BmiDailyActivity[];
  planCompletedCount: number;
  planRequiredCount: number;
  today: HabitDayEntry;
  todayLoggedCount: number;
  todayGoalsDoneCount: number;
  weeklyTotalCheckIns: number;
  weeklyActiveDays: number;
  weeklyStreakDays: number;
  mostConsistentHabit: { name: string; days: number } | null;
  last7Days: (HabitDayEntry & {
    dayLabel: string;
    isToday: boolean;
    isComplete: boolean;
    hasAnyLog: boolean;
    hasEntry: boolean;
    loggedCount: number;
  })[];
  todayTargets: {
    water: boolean;
    sleep: boolean;
    activity: boolean;
    weight: boolean;
    mood: boolean;
  };
  todayTargetsMet: number;
  isTodayComplete: boolean;
  currentStreak: number;
  longestStreak: number;
  rewardTier: RewardTier;
  wellnessBonus: number;
  averageSleep7d: number;
  averageWater7d: number;
  latestWeightKg: number | null;
  latestWeightDateKey: string | null;
  weightDeltaKg: number | null;
}

export const STREAK_TARGET_HABITS = 3;

export function countDistinctLoggedHabits(entry: HabitDayEntry): number {
  let count = 0;
  if (entry.waterLiters > 0) count++;
  if (entry.sleepHours > 0) count++;
  if (entry.steps > 0 || entry.activities.length > 0) count++;
  if (typeof entry.weightKg === 'number' && entry.weightKg > 0) count++;
  if (entry.mood.trim().length > 0) count++;
  return count;
}

const REWARD_TIERS: RewardTier[] = [
  {
    label: '14-Day Momentum',
    minDays: 14,
    bonusPoints: 12,
    nextLabel: null,
    nextTargetDays: null,
  },
  {
    label: '7-Day Rhythm',
    minDays: 7,
    bonusPoints: 8,
    nextLabel: '14-Day Momentum',
    nextTargetDays: 14,
  },
  {
    label: '3-Day Consistency',
    minDays: 3,
    bonusPoints: 5,
    nextLabel: '7-Day Rhythm',
    nextTargetDays: 7,
  },
  {
    label: 'Starter Streak',
    minDays: 1,
    bonusPoints: 3,
    nextLabel: '3-Day Consistency',
    nextTargetDays: 3,
  },
  {
    label: 'No Active Streak',
    minDays: 0,
    bonusPoints: 0,
    nextLabel: 'Starter Streak',
    nextTargetDays: 1,
  },
];

function getStorageKey(email?: string): string {
  const scope = email?.trim().toLowerCase() || 'guest';
  return `herlytics_habit_tracker_${scope}`;
}

export function shiftDateKey(dateKey: string, offsetDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + offsetDays);
  return formatLocalDateKey(dt);
}

export function getShortDayLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', { weekday: 'short' });
}

export function resolveUserBmi(params: {
  assessmentBmi?: number;
  heightCm?: number;
  weightKg?: number;
  latestLoggedWeightKg?: number | null;
}): number {
  const h = params.heightCm && params.heightCm > 0 ? params.heightCm : 165;
  const w =
    params.latestLoggedWeightKg && params.latestLoggedWeightKg > 0
      ? params.latestLoggedWeightKg
      : params.weightKg && params.weightKg > 0
        ? params.weightKg
        : 0;

  if (h > 0 && w > 0) {
    const m = h / 100;
    return parseFloat((w / (m * m)).toFixed(1));
  }
  if (params.assessmentBmi && params.assessmentBmi > 0) {
    return parseFloat(params.assessmentBmi.toFixed(1));
  }
  return 22.0;
}

export function getBmiGuidanceContext(bmi: number): BmiGuidanceContext {
  const safeBmi = Number.isFinite(bmi) && bmi > 0 ? parseFloat(bmi.toFixed(1)) : 22.0;

  if (safeBmi < 18.5) {
    return {
      bmi: safeBmi,
      band: 'underweight',
      label: 'Underweight',
      focusSummary:
        'Focus on gentle strength building, steady hydration, and restorative sleep without excessive cardio.',
      recommendedWaterLiters: 2.0,
      recommendedSteps: 4500,
    };
  }

  if (safeBmi < 25) {
    return {
      bmi: safeBmi,
      band: 'healthy',
      label: 'Healthy Range',
      focusSummary:
        'Maintain hormonal rhythm with consistent hydration, steady movement, and restorative sleep.',
      recommendedWaterLiters: 2.5,
      recommendedSteps: 6000,
    };
  }

  if (safeBmi < 30) {
    return {
      bmi: safeBmi,
      band: 'overweight',
      label: 'Overweight',
      focusSummary:
        'Prioritize post-meal walks, joint-friendly movement, and consistent daily hydration.',
      recommendedWaterLiters: 2.5,
      recommendedSteps: 7000,
    };
  }

  return {
    bmi: safeBmi,
    band: 'obese',
    label: 'Elevated BMI',
    focusSummary:
      'Support daily energy and joint comfort with short post-meal walks, gentle mobility, and steady hydration.',
    recommendedWaterLiters: 2.75,
    recommendedSteps: 6000,
  };
}

const SUPPORTED_INTERACTIVE_PLAN_IDS = new Set<string>();

export function buildBmiDailyPlan(
  bmiContext: BmiGuidanceContext,
  entry: HabitDayEntry,
): BmiDailyActivity[] {
  const waterDone = entry.waterLiters >= bmiContext.recommendedWaterLiters * 0.8;
  const sleepDone = entry.sleepHours >= 7;
  const stepsDone =
    entry.steps >= bmiContext.recommendedSteps * 0.8 ||
    (entry.activities.length > 0 && entry.steps >= 2500);
  const weightDone = typeof entry.weightKg === 'number' && entry.weightKg > 0;
  const moodDone = entry.mood.trim().length > 0;

  return [
    {
      id: 'track-water',
      title: `Drink ${bmiContext.recommendedWaterLiters} L of water`,
      detail: `Logged ${entry.waterLiters} L so far today.`,
      category: 'Water',
      linkedTab: 'water',
      autoCompleted: true,
      completed: waterDone,
    },
    {
      id: 'track-sleep',
      title: 'Get 7+ hours of sleep',
      detail:
        entry.sleepHours > 0
          ? `Logged ${entry.sleepHours}h (${entry.sleepQuality}) today.`
          : 'Log your sleep hours in Sleep.',
      category: 'Sleep',
      linkedTab: 'sleep',
      autoCompleted: true,
      completed: sleepDone,
    },
    {
      id: 'track-steps',
      title: `Reach ${bmiContext.recommendedSteps.toLocaleString()} daily steps`,
      detail: `Logged ${entry.steps.toLocaleString()} steps today.`,
      category: 'Activity',
      linkedTab: 'exercise',
      autoCompleted: true,
      completed: stepsDone,
    },
    {
      id: 'track-weight',
      title: 'Log today’s weight check-in',
      detail: weightDone
        ? `Logged ${entry.weightKg} kg today.`
        : 'Record your weight in Weight.',
      category: 'Weight',
      linkedTab: 'weight',
      autoCompleted: true,
      completed: weightDone,
    },
    {
      id: 'track-mood',
      title: 'Complete today’s mood check-in',
      detail: entry.mood
        ? `Logged "${entry.mood}" today.`
        : 'Record how you feel in Mood.',
      category: 'Mood',
      linkedTab: 'mood',
      autoCompleted: true,
      completed: moodDone,
    },
  ];
}

export function createEmptyDayEntry(dateKey: string): HabitDayEntry {
  return {
    dateKey,
    waterLiters: 0,
    sleepHours: 0,
    sleepQuality: 'Fair',
    steps: 0,
    activities: [],
    completedPlanIds: [],
    weightKg: null,
    mood: '',
    moodNote: '',
  };
}

export function loadHabitStore(email?: string): HabitTrackerStore {
  try {
    const raw = localStorage.getItem(getStorageKey(email));
    if (!raw) {
      return {
        waterGoalLiters: 2.5,
        stepGoal: 6000,
        entries: {},
      };
    }
    const parsed = JSON.parse(raw) as Partial<HabitTrackerStore>;
    const normalizedEntries: Record<string, HabitDayEntry> = {};
    if (parsed.entries && typeof parsed.entries === 'object') {
      for (const [k, v] of Object.entries(parsed.entries)) {
        if (v && typeof v === 'object') {
          normalizedEntries[k] = {
            ...createEmptyDayEntry(k),
            ...v,
            completedPlanIds: Array.isArray(v.completedPlanIds)
              ? v.completedPlanIds.filter((id) =>
                SUPPORTED_INTERACTIVE_PLAN_IDS.has(id),
              )
              : [],
            activities: Array.isArray(v.activities) ? v.activities : [],
          };
        }
      }
    }

    return {
      waterGoalLiters:
        typeof parsed.waterGoalLiters === 'number' && parsed.waterGoalLiters > 0
          ? parsed.waterGoalLiters
          : 2.5,
      stepGoal:
        typeof parsed.stepGoal === 'number' && parsed.stepGoal >= 1000
          ? parsed.stepGoal
          : 6000,
      entries: normalizedEntries,
    };
  } catch {
    return {
      waterGoalLiters: 2.5,
      stepGoal: 6000,
      entries: {},
    };
  }
}

export function saveHabitStore(
  email: string | undefined,
  store: HabitTrackerStore,
): void {
  try {
    localStorage.setItem(getStorageKey(email), JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

export function evaluateDayTargets(
  entry: HabitDayEntry,
  bmiContext: BmiGuidanceContext,
) {
  const plan = buildBmiDailyPlan(bmiContext, entry);
  const completedCount = plan.filter((item) => item.completed).length;
  const loggedCount = countDistinctLoggedHabits(entry);
  const requiredCount = STREAK_TARGET_HABITS;

  // Quantitative goals use exact configured targets
  const water = entry.waterLiters >= bmiContext.recommendedWaterLiters;
  const sleep = entry.sleepHours > 0;
  const activity = entry.steps >= bmiContext.recommendedSteps;
  const weight = typeof entry.weightKg === 'number' && entry.weightKg > 0;
  const mood = entry.mood.trim().length > 0;

  const metCount = [water, sleep, activity, weight, mood].filter(Boolean).length;
  return {
    plan,
    completedCount,
    loggedCount,
    requiredCount,
    targets: { water, sleep, activity, weight, mood },
    metCount,
    isComplete: loggedCount >= requiredCount,
  };
}

export function computeHabitSummary(
  store: HabitTrackerStore,
  todayKey: string = formatLocalDateKey(),
  bmiParams?: {
    assessmentBmi?: number;
    heightCm?: number;
    weightKg?: number;
  },
): HabitSummary {
  const weightEntries = Object.keys(store.entries)
    .sort()
    .map((k) => store.entries[k])
    .filter((e): e is HabitDayEntry & { weightKg: number } =>
      typeof e.weightKg === 'number' && e.weightKg > 0,
    );

  const latestWeightEntry =
    weightEntries.length > 0 ? weightEntries[weightEntries.length - 1] : null;
  const latestWeightKg = latestWeightEntry ? latestWeightEntry.weightKg : null;
  const latestWeightDateKey = latestWeightEntry
    ? latestWeightEntry.dateKey
    : null;

  const bmi = resolveUserBmi({
    assessmentBmi: bmiParams?.assessmentBmi,
    heightCm: bmiParams?.heightCm,
    weightKg: bmiParams?.weightKg,
    latestLoggedWeightKg: latestWeightKg,
  });
  const bmiContext = getBmiGuidanceContext(bmi);

  const today = store.entries[todayKey] ?? createEmptyDayEntry(todayKey);
  const todayEval = evaluateDayTargets(today, bmiContext);

  const last7Days = Array.from({ length: 7 }, (_, idx) => {
    const offset = idx - 6;
    const key = shiftDateKey(todayKey, offset);
    const hasEntry = Boolean(store.entries[key]);
    const entry = store.entries[key] ?? createEmptyDayEntry(key);
    const dayEval = evaluateDayTargets(entry, bmiContext);
    const hasAnyLog = dayEval.loggedCount > 0;
    return {
      ...entry,
      dayLabel: offset === 0 ? 'Today' : getShortDayLabel(key),
      isToday: offset === 0,
      isComplete: dayEval.isComplete,
      hasAnyLog,
      hasEntry,
      loggedCount: dayEval.loggedCount,
    };
  });

  const weeklyTotalCheckIns = last7Days.reduce(
    (sum, d) => sum + d.loggedCount,
    0,
  );
  const weeklyActiveDays = last7Days.filter((d) => d.loggedCount > 0).length;
  const weeklyStreakDays = last7Days.filter((d) => d.isComplete).length;

  const habitDayCounts = [
    { name: 'Water', days: last7Days.filter((d) => d.waterLiters > 0).length },
    { name: 'Sleep', days: last7Days.filter((d) => d.sleepHours > 0).length },
    {
      name: 'Activity',
      days: last7Days.filter((d) => d.steps > 0 || d.activities.length > 0)
        .length,
    },
    {
      name: 'Weight',
      days: last7Days.filter(
        (d) => typeof d.weightKg === 'number' && d.weightKg > 0,
      ).length,
    },
    {
      name: 'Mood',
      days: last7Days.filter((d) => d.mood.trim().length > 0).length,
    },
  ].sort((a, b) => b.days - a.days);

  const mostConsistentHabit =
    weeklyTotalCheckIns >= 2 && habitDayCounts[0].days > 0
      ? habitDayCounts[0]
      : null;

  // Real consecutive streak ending today (or yesterday if today isn't completed yet)
  let currentStreak = 0;
  let cursorKey = todayEval.isComplete ? todayKey : shiftDateKey(todayKey, -1);
  for (let i = 0; i < 365; i++) {
    const entry = store.entries[cursorKey];
    if (!entry || !evaluateDayTargets(entry, bmiContext).isComplete) break;
    currentStreak++;
    cursorKey = shiftDateKey(cursorKey, -1);
  }

  // Real longest streak across all recorded dates
  const sortedKeys = Object.keys(store.entries).sort();
  let longestStreak = 0;
  let run = 0;
  let prevKey: string | null = null;
  for (const key of sortedKeys) {
    const entry = store.entries[key];
    if (!entry || !evaluateDayTargets(entry, bmiContext).isComplete) {
      run = 0;
      prevKey = key;
      continue;
    }
    if (prevKey && shiftDateKey(prevKey, 1) === key) {
      run++;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prevKey = key;
  }

  const rewardTier =
    REWARD_TIERS.find((t) => currentStreak >= t.minDays) ??
    REWARD_TIERS[REWARD_TIERS.length - 1];

  // Wellness boost: streak tier bonus + today's logged habits progress (max +15)
  const progressBonus = Math.min(3, Math.floor(todayEval.loggedCount / 2));
  const wellnessBonus = Math.min(
    15,
    rewardTier.bonusPoints + progressBonus,
  );

  const sleepDays = last7Days.filter((d) => d.sleepHours > 0);
  const averageSleep7d =
    sleepDays.length > 0
      ? parseFloat(
        (
          sleepDays.reduce((sum, d) => sum + d.sleepHours, 0) /
          sleepDays.length
        ).toFixed(1),
      )
      : 0;

  const waterDays = last7Days.filter((d) => d.waterLiters > 0);
  const averageWater7d =
    waterDays.length > 0
      ? parseFloat(
        (
          waterDays.reduce((sum, d) => sum + d.waterLiters, 0) /
          waterDays.length
        ).toFixed(2),
      )
      : 0;

  const weightDeltaKg =
    weightEntries.length >= 2
      ? parseFloat(
        (
          weightEntries[weightEntries.length - 1].weightKg -
          weightEntries[weightEntries.length - 2].weightKg
        ).toFixed(1),
      )
      : null;

  return {
    bmiContext,
    dailyPlan: todayEval.plan,
    planCompletedCount: todayEval.completedCount,
    planRequiredCount: todayEval.requiredCount,
    today,
    todayLoggedCount: todayEval.loggedCount,
    todayGoalsDoneCount:
      (todayEval.targets.water ? 1 : 0) + (todayEval.targets.activity ? 1 : 0),
    weeklyTotalCheckIns,
    weeklyActiveDays,
    weeklyStreakDays,
    mostConsistentHabit,
    last7Days,
    todayTargets: todayEval.targets,
    todayTargetsMet: todayEval.metCount,
    isTodayComplete: todayEval.isComplete,
    currentStreak,
    longestStreak,
    rewardTier,
    wellnessBonus,
    averageSleep7d,
    averageWater7d,
    latestWeightKg,
    latestWeightDateKey,
    weightDeltaKg,
  };
}
