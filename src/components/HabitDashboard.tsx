import React, { useState, useMemo, useEffect } from 'react';
import {
  AppScreen,
  AssessmentData,
  RiskPredictionResult,
  UserProfile,
} from '../types';
import { getLocalDateKey } from '../utils/dailyRituals';
import {
  HabitDayEntry,
  HabitTabId,
  HabitTrackerStore,
  STREAK_TARGET_HABITS,
  SleepQuality,
  computeHabitSummary,
  createEmptyDayEntry,
  loadHabitStore,
  saveHabitStore,
} from '../utils/habitTracker';
import {
  ArrowLeft,
  Check,
  Droplets,
  Flame,
  Footprints,
  Moon,
  Plus,
  RotateCcw,
  Scale,
  Smile,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface HabitDashboardProps {
  setScreen: (screen: AppScreen) => void;
  activeTab?: HabitTabId;
  onSelectTab?: (tab: HabitTabId) => void;
  userProfile?: UserProfile;
  assessmentData?: AssessmentData;
  riskResult?: RiskPredictionResult;
  setProfile?: React.Dispatch<React.SetStateAction<UserProfile>>;
}

type HabitId = Exclude<HabitTabId, 'plan'>;
type TaskStatus = 'not_logged' | 'in_progress' | 'done' | 'updated' | 'optional';

const MOOD_OPTIONS = [
  'Calm',
  'Energized',
  'Balanced',
  'Tired',
  'Stressed',
  'Reflective',
] as const;

const SUGGESTED_ACTIVITIES = [
  '20m Walk',
  'Pilates or Yoga',
  'Strength or Mobility',
  'Evening Stretch',
];

const HABIT_INFO: Record<HabitId, { title: string; subtitle: string }> = {
  water: {
    title: 'Water',
    subtitle: 'Track today’s water intake against your configured goal.',
  },
  sleep: {
    title: 'Sleep',
    subtitle: 'Log last night’s sleep duration and quality.',
  },
  exercise: {
    title: 'Activity',
    subtitle: 'Record daily steps and supported movement sessions.',
  },
  weight: {
    title: 'Weight',
    subtitle: 'Optional check-in to record weight entries over time.',
  },
  mood: {
    title: 'Mood',
    subtitle: 'Record how you feel today with an optional note.',
  },
};

function formatDateHeading(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatShortEntryDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatShortRangeDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function formatRemainingWater(liters: number): string {
  const rem = parseFloat(Math.max(0, liters).toFixed(2));
  if (rem <= 0) return '';
  if (rem < 1) return `${Math.round(rem * 1000)} ml remaining`;
  return `${rem.toFixed(2)} L remaining`;
}

function renderHabitIcon(id: HabitId, className = 'w-4 h-4') {
  switch (id) {
    case 'water':
      return <Droplets className={className} strokeWidth={1.75} />;
    case 'sleep':
      return <Moon className={className} strokeWidth={1.75} />;
    case 'exercise':
      return <Footprints className={className} strokeWidth={1.75} />;
    case 'weight':
      return <Scale className={className} strokeWidth={1.75} />;
    case 'mood':
      return <Smile className={className} strokeWidth={1.75} />;
  }
}

const StatusBadge: React.FC<{ status: TaskStatus }> = ({ status }) => {
  switch (status) {
    case 'done':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EDE4FA] text-[#503080] border border-[#7654B5]/40 text-[11px] font-semibold shrink-0">
          <Check className="w-3 h-3" strokeWidth={2.5} />
          <span>Done</span>
        </span>
      );
    case 'updated':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F5F0FA] text-[#503080] border border-[#D8BBFF] text-[11px] font-semibold shrink-0">
          <Check className="w-3 h-3" strokeWidth={2.5} />
          <span>Updated</span>
        </span>
      );
    case 'in_progress':
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F5F0FA] text-[#65449F] border border-[#E4DCEB] text-[11px] font-semibold shrink-0">
          In progress
        </span>
      );
    case 'optional':
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FAF8F5] text-[#675A72] border border-[#E4DCEB] text-[11px] font-medium shrink-0">
          Optional
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FAF8F5] text-[#675A72] border border-[#E4DCEB] text-[11px] font-medium shrink-0">
          Not logged
        </span>
      );
  }
};

export const HabitDashboard: React.FC<HabitDashboardProps> = ({
  activeTab: controlledTab,
  onSelectTab,
  userProfile,
  assessmentData,
  riskResult,
  setProfile,
}) => {
  const [internalTab, setInternalTab] = useState<HabitTabId>('plan');
  const activeTab = controlledTab ?? internalTab;
  const [lastSelectedHabit, setLastSelectedHabit] = useState<HabitId | null>(
    null,
  );

  const todayKey = useMemo(() => getLocalDateKey(), []);
  const [store, setStore] = useState<HabitTrackerStore>(() =>
    loadHabitStore(userProfile?.email),
  );

  useEffect(() => {
    setStore(loadHabitStore(userProfile?.email));
  }, [userProfile?.email]);

  const summary = useMemo(
    () =>
      computeHabitSummary(store, todayKey, {
        assessmentBmi: assessmentData?.bmi,
        heightCm: userProfile?.heightCm,
        weightKg: userProfile?.weightKg,
      }),
    [
      store,
      todayKey,
      assessmentData?.bmi,
      userProfile?.heightCm,
      userProfile?.weightKg,
    ],
  );

  const waterGoal = summary.bmiContext.recommendedWaterLiters;
  const stepGoal = summary.bmiContext.recommendedSteps;

  const [waterEditInput, setWaterEditInput] = useState<string>(() =>
    summary.today.waterLiters > 0 ? String(summary.today.waterLiters) : '',
  );
  const [sleepInput, setSleepInput] = useState<string>(() =>
    summary.today.sleepHours > 0 ? String(summary.today.sleepHours) : '7.5',
  );
  const [sleepQualityInput, setSleepQualityInput] = useState<SleepQuality>(
    () => summary.today.sleepQuality || 'Fair',
  );
  const [stepsInput, setStepsInput] = useState<string>(() =>
    summary.today.steps > 0 ? String(summary.today.steps) : '',
  );
  const [customActivityInput, setCustomActivityInput] = useState('');
  const [weightInput, setWeightInput] = useState<string>(() =>
    summary.today.weightKg
      ? String(summary.today.weightKg)
      : summary.latestWeightKg
        ? String(summary.latestWeightKg)
        : userProfile?.weightKg
          ? String(userProfile.weightKg)
          : '',
  );
  const [moodNoteInput, setMoodNoteInput] = useState<string>(
    () => summary.today.moodNote || '',
  );
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const selectTab = (tab: HabitTabId) => {
    setErrorMessage(null);
    if (tab !== 'plan') {
      setLastSelectedHabit(tab);
      if (tab === 'water') {
        setWaterEditInput(
          summary.today.waterLiters > 0 ? String(summary.today.waterLiters) : '',
        );
      } else if (tab === 'sleep') {
        setSleepInput(
          summary.today.sleepHours > 0 ? String(summary.today.sleepHours) : '7.5',
        );
        setSleepQualityInput(summary.today.sleepQuality || 'Fair');
      } else if (tab === 'exercise') {
        setStepsInput(summary.today.steps > 0 ? String(summary.today.steps) : '');
      } else if (tab === 'weight') {
        setWeightInput(
          summary.today.weightKg
            ? String(summary.today.weightKg)
            : summary.latestWeightKg
              ? String(summary.latestWeightKg)
              : '',
        );
      } else if (tab === 'mood') {
        setMoodNoteInput(summary.today.moodNote || '');
      }
    }
    if (onSelectTab) {
      onSelectTab(tab);
    } else {
      setInternalTab(tab);
    }
  };

  useEffect(() => {
    if (!setProfile || !userProfile?.hasCompletedAssessment) return;
    const baseScore =
      typeof riskResult?.scorePercentage === 'number'
        ? Math.max(0, Math.min(100, Math.round(100 - riskResult.scorePercentage)))
        : userProfile.wellnessScore;
    const boosted = Math.min(100, baseScore + summary.wellnessBonus);
    if (userProfile.wellnessScore !== boosted) {
      setProfile((prev) => ({
        ...prev,
        wellnessScore: boosted,
      }));
    }
  }, [
    summary.wellnessBonus,
    userProfile?.hasCompletedAssessment,
    userProfile?.wellnessScore,
    riskResult?.scorePercentage,
    setProfile,
  ]);

  const showSavedNotice = (msg: string) => {
    setErrorMessage(null);
    setFeedbackMessage(msg);
    setTimeout(() => {
      setFeedbackMessage((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const updateToday = (
    updater: (todayEntry: HabitDayEntry) => HabitDayEntry,
    notice?: string,
  ) => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      setStore((prev) => {
        const currentToday =
          prev.entries[todayKey] ?? createEmptyDayEntry(todayKey);
        const updatedToday = updater(currentToday);
        const nextStore: HabitTrackerStore = {
          ...prev,
          entries: {
            ...prev.entries,
            [todayKey]: updatedToday,
          },
        };
        saveHabitStore(userProfile?.email, nextStore);
        return nextStore;
      });
      if (notice) showSavedNotice(notice);
    } catch {
      setErrorMessage('Unable to save your entry right now. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const adjustWater = (deltaLiters: number) => {
    updateToday(
      (entry) => {
        const next = Math.max(
          0,
          Math.min(8, parseFloat((entry.waterLiters + deltaLiters).toFixed(2))),
        );
        setWaterEditInput(next > 0 ? String(next) : '');
        return { ...entry, waterLiters: next };
      },
      deltaLiters > 0
        ? `Water updated: added ${Math.round(deltaLiters * 1000)} ml.`
        : `Water updated: removed ${Math.abs(Math.round(deltaLiters * 1000))} ml.`,
    );
  };

  const handleSaveWaterTotal = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(waterEditInput);
    if (Number.isNaN(parsed) || parsed < 0 || parsed > 8) {
      setErrorMessage('Enter a valid water total between 0 and 8 L.');
      return;
    }
    const rounded = parseFloat(parsed.toFixed(2));
    updateToday(
      (entry) => ({ ...entry, waterLiters: rounded }),
      `Water saved: ${rounded.toFixed(2)} L.`,
    );
  };

  const handleSaveSleep = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(sleepInput);
    if (Number.isNaN(parsed) || parsed <= 0 || parsed > 16) {
      setErrorMessage('Enter sleep duration between 0.5 and 16 hours.');
      return;
    }
    const rounded = parseFloat(parsed.toFixed(1));
    updateToday(
      (entry) => ({
        ...entry,
        sleepHours: rounded,
        sleepQuality: sleepQualityInput,
      }),
      `Sleep saved: ${rounded} hours (${sleepQualityInput}).`,
    );
  };

  const handleAddSteps = (delta: number) => {
    updateToday((entry) => {
      const nextSteps = Math.max(0, Math.min(50000, entry.steps + delta));
      setStepsInput(String(nextSteps));
      return { ...entry, steps: nextSteps };
    }, `Activity updated: +${delta.toLocaleString()} steps.`);
  };

  const handleSaveSteps = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(stepsInput, 10);
    if (Number.isNaN(parsed) || parsed < 0 || parsed > 50000) {
      setErrorMessage('Enter a valid step count between 0 and 50,000.');
      return;
    }
    updateToday(
      (entry) => ({ ...entry, steps: parsed }),
      `Activity saved: ${parsed.toLocaleString()} steps.`,
    );
  };

  const toggleActivity = (label: string) => {
    updateToday((entry) => {
      const exists = entry.activities.includes(label);
      return {
        ...entry,
        activities: exists
          ? entry.activities.filter((a) => a !== label)
          : [...entry.activities, label],
      };
    }, 'Activity sessions updated.');
  };

  const handleAddCustomActivity = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customActivityInput.trim();
    if (!cleaned) return;
    updateToday(
      (entry) => ({
        ...entry,
        activities: entry.activities.includes(cleaned)
          ? entry.activities
          : [...entry.activities, cleaned],
      }),
      `Added "${cleaned}" to today’s activity.`,
    );
    setCustomActivityInput('');
  };

  const handleSaveWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(weightInput);
    if (Number.isNaN(parsed) || parsed < 25 || parsed > 300) {
      setErrorMessage('Enter a valid weight between 25 and 300 kg.');
      return;
    }
    const rounded = parseFloat(parsed.toFixed(1));
    updateToday(
      (entry) => ({ ...entry, weightKg: rounded }),
      `Weight saved: ${rounded} kg.`,
    );
  };

  const handleSelectMood = (moodLabel: string) => {
    updateToday(
      (entry) => ({
        ...entry,
        mood: moodLabel,
        moodNote: moodNoteInput.trim(),
      }),
      `Mood saved: ${moodLabel}.`,
    );
  };

  // Dynamic status calculation (strictly from saved records & configured goals)
  const waterStatus: TaskStatus =
    summary.today.waterLiters <= 0
      ? 'not_logged'
      : summary.today.waterLiters >= waterGoal
        ? 'done'
        : 'in_progress';

  const sleepStatus: TaskStatus =
    summary.today.sleepHours > 0 ? 'updated' : 'not_logged';

  const activityStatus: TaskStatus =
    summary.today.steps <= 0 && summary.today.activities.length === 0
      ? 'not_logged'
      : summary.today.steps >= stepGoal
        ? 'done'
        : 'in_progress';

  const isWeightLoggedToday =
    typeof summary.today.weightKg === 'number' && summary.today.weightKg > 0;
  const weightStatus: TaskStatus = isWeightLoggedToday ? 'updated' : 'optional';

  const moodStatus: TaskStatus =
    summary.today.mood.trim().length > 0 ? 'updated' : 'not_logged';

  const waterBarPct = Math.min(
    100,
    Math.round((summary.today.waterLiters / waterGoal) * 100),
  );
  const waterRemaining = Math.max(0, waterGoal - summary.today.waterLiters);

  const stepsBarPct = Math.min(
    100,
    Math.round((summary.today.steps / stepGoal) * 100),
  );
  const stepsRemaining = Math.max(0, stepGoal - summary.today.steps);

  const dailyLoggedPct = Math.round((summary.todayLoggedCount / 5) * 100);

  const weekStartKey = summary.last7Days[0]?.dateKey ?? todayKey;
  const weekEndKey =
    summary.last7Days[summary.last7Days.length - 1]?.dateKey ?? todayKey;
  const weekRangeLabel = `${formatShortRangeDate(weekStartKey)} – ${formatShortEntryDate(weekEndKey)}`;

  const weeklyBarData = summary.last7Days.map((d) => ({
    day: d.dayLabel,
    dateKey: d.dateKey,
    count: d.loggedCount,
    isToday: d.isToday,
  }));

  const waterChartData = summary.last7Days.map((d) => ({
    day: d.dayLabel,
    waterLiters: d.hasEntry ? d.waterLiters : null,
  }));
  const hasWaterHistory = waterChartData.some((d) => d.waterLiters !== null);
  const waterYMax = Math.max(
    3.5,
    Math.ceil(
      Math.max(
        waterGoal,
        ...summary.last7Days.map((d) => (d.hasEntry ? d.waterLiters : 0)),
      ),
    ),
  );

  const sleepChartData = summary.last7Days.map((d) => ({
    day: d.dayLabel,
    sleepHours: d.hasEntry && d.sleepHours > 0 ? d.sleepHours : null,
  }));
  const hasSleepHistory = sleepChartData.some((d) => d.sleepHours !== null);

  const activityChartData = summary.last7Days.map((d) => ({
    day: d.dayLabel,
    steps: d.hasEntry ? d.steps : null,
  }));
  const hasActivityHistory = activityChartData.some((d) => d.steps !== null);

  const weightChartData = summary.last7Days.map((d) => ({
    day: d.dayLabel,
    weightKg:
      typeof d.weightKg === 'number' && d.weightKg > 0 ? d.weightKg : null,
  }));
  const hasWeightHistory = weightChartData.some((d) => d.weightKg !== null);

  const loggedMoodDays = summary.last7Days.filter(
    (d) => d.mood.trim().length > 0,
  );

  const cardClass = (id: HabitId) =>
    `bg-white rounded-xl border p-5 h-full flex flex-col justify-between gap-4 transition-colors shadow-[0_1px_2px_rgba(48,36,61,0.04)] ${
      lastSelectedHabit === id
        ? 'border-[#7654B5] ring-1 ring-[#7654B5]/20'
        : 'border-[#E4DCEB] hover:border-[#C8B8D8]'
    }`;

  return (
    <div className="w-full space-y-5">
      {activeTab === 'plan' && (
        <>
          {/* 1. COMPACT PAGE HEADER */}
          <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-1">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-[#30243D]">
                Habit Tracker
              </h1>
              <p className="text-sm text-[#675A72] mt-0.5">
                Track your daily wellness activities
              </p>
            </div>
            <p className="text-xs sm:text-sm font-medium text-[#675A72]">
              {formatDateHeading(todayKey)}
            </p>
          </header>

          {feedbackMessage && (
            <div
              role="status"
              className="px-4 py-2.5 rounded-lg bg-[#F5F0FA] border border-[#D8BBFF] text-xs font-medium text-[#503080] flex items-center justify-between gap-2"
            >
              <span>{feedbackMessage}</span>
              <button
                type="button"
                onClick={() => setFeedbackMessage(null)}
                aria-label="Dismiss notification"
                className="cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* 2. WEEKLY REPORT (FIRST MAJOR SECTION BELOW HEADER) */}
          <section
            aria-labelledby="weekly-report-heading"
            className="bg-white rounded-xl border border-[#E4DCEB] p-5 space-y-4 shadow-[0_1px_2px_rgba(48,36,61,0.04)]"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div>
                <h2
                  id="weekly-report-heading"
                  className="text-base font-semibold text-[#30243D]"
                >
                  Weekly Report
                </h2>
                <p className="text-xs text-[#675A72]">
                  Distinct habits logged per day · Last 7 days
                </p>
              </div>
              <span className="text-xs font-medium text-[#675A72]">
                {weekRangeLabel}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              {/* Chart (~2/3 width) */}
              <div className="lg:col-span-8">
                {summary.weeklyTotalCheckIns === 0 ? (
                  <div className="h-44 flex items-center justify-center rounded-lg border border-dashed border-[#E4DCEB] bg-[#FAF8F5] px-4 text-center text-sm text-[#675A72]">
                    No check-ins recorded in the last 7 days yet. Log any activity below to populate your weekly report.
                  </div>
                ) : (
                  <>
                    <div
                      className="h-48 w-full"
                      role="img"
                      aria-label={`Daily check-ins for the last 7 days. Total check-ins: ${summary.weeklyTotalCheckIns}. Active days: ${summary.weeklyActiveDays} of 7.`}
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={weeklyBarData}
                          margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#F0EAF5"
                            vertical={false}
                          />
                          <XAxis
                            dataKey="day"
                            stroke="#675A72"
                            fontSize={12}
                            tickLine={false}
                            axisLine={{ stroke: '#E4DCEB' }}
                          />
                          <YAxis
                            stroke="#675A72"
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                            domain={[0, 5]}
                            ticks={[0, 1, 2, 3, 4, 5]}
                          />
                          <Tooltip
                            cursor={{ fill: '#F5F0FA', opacity: 0.6 }}
                            formatter={(val: unknown) => [
                              `${typeof val === 'number' ? val : 0} of 5 habits`,
                              'Check-ins',
                            ]}
                          />
                          <ReferenceLine
                            y={STREAK_TARGET_HABITS}
                            stroke="#7654B5"
                            strokeDasharray="4 4"
                            strokeOpacity={0.5}
                          />
                          <Bar
                            dataKey="count"
                            radius={[6, 6, 0, 0]}
                            maxBarSize={42}
                          >
                            {weeklyBarData.map((entry) => (
                              <Cell
                                key={entry.dateKey}
                                fill={
                                  entry.isToday
                                    ? '#7654B5'
                                    : entry.count >= STREAK_TARGET_HABITS
                                      ? '#B49ADD'
                                      : entry.count > 0
                                        ? '#D8BBFF'
                                        : '#EDE4FA'
                                }
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    <table className="sr-only">
                      <caption>Daily distinct habits logged over the last 7 days</caption>
                      <thead>
                        <tr>
                          <th>Day</th>
                          <th>Distinct habits logged</th>
                        </tr>
                      </thead>
                      <tbody>
                        {weeklyBarData.map((entry) => (
                          <tr key={entry.dateKey}>
                            <td>
                              {entry.day} ({entry.dateKey})
                            </td>
                            <td>{entry.count} of 5</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <div className="flex flex-wrap items-center gap-4 pt-2 text-[11px] text-[#675A72]">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-[#7654B5]" />
                        <span>Today</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-[#B49ADD]" />
                        <span>{STREAK_TARGET_HABITS}+ habits (streak day)</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-[#D8BBFF]" />
                        <span>1–2 habits</span>
                      </span>
                    </div>
                  </>
                )}
              </div>

              {/* Weekly Insights (~1/3 width) */}
              <div className="lg:col-span-4 lg:border-l lg:border-[#E4DCEB] lg:pl-6 space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#675A72]">
                  Weekly Insights
                </h3>
                <div className="grid grid-cols-2 lg:grid-cols-1 gap-2.5">
                  <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E4DCEB] flex items-center justify-between gap-2">
                    <span className="text-xs text-[#675A72]">Total check-ins</span>
                    <span className="text-sm font-semibold text-[#30243D] tabular-nums">
                      {summary.weeklyTotalCheckIns}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E4DCEB] flex items-center justify-between gap-2">
                    <span className="text-xs text-[#675A72]">Active days</span>
                    <span className="text-sm font-semibold text-[#30243D] tabular-nums">
                      {summary.weeklyActiveDays} of 7
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E4DCEB] flex items-center justify-between gap-2">
                    <span className="text-xs text-[#675A72]">Current streak</span>
                    <span className="text-sm font-semibold text-[#30243D] tabular-nums">
                      {summary.currentStreak} day{summary.currentStreak === 1 ? '' : 's'}
                    </span>
                  </div>
                  {summary.mostConsistentHabit && (
                    <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E4DCEB] flex items-center justify-between gap-2">
                      <span className="text-xs text-[#675A72]">Most consistent</span>
                      <span className="text-sm font-semibold text-[#30243D]">
                        {summary.mostConsistentHabit.name}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* 3. TODAY'S ACTIVITIES (3x2 grid with Daily Progress in 6th slot) */}
          <section aria-labelledby="todays-activities-heading" className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
              <h2
                id="todays-activities-heading"
                className="text-base font-semibold text-[#30243D]"
              >
                Today&apos;s Activities
              </h2>
              <span className="text-xs font-medium text-[#675A72] tabular-nums">
                {summary.todayLoggedCount} of 5 activities logged
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
              {/* 1. WATER */}
              <article className={cardClass('water')}>
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#F5F0FA] border border-[#E4DCEB] text-[#7654B5] flex items-center justify-center shrink-0">
                        {renderHabitIcon('water')}
                      </div>
                      <h3 className="text-sm font-semibold text-[#30243D]">
                        Water
                      </h3>
                    </div>
                    <StatusBadge status={waterStatus} />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <span className="text-2xl font-semibold text-[#30243D] tabular-nums">
                        {summary.today.waterLiters.toFixed(2)}
                      </span>
                      <span className="text-xs text-[#675A72] tabular-nums">
                        / {waterGoal} L
                      </span>
                    </div>
                    <div
                      className="w-full h-1.5 rounded-full bg-[#F5F0FA] overflow-hidden"
                      role="progressbar"
                      aria-valuenow={Math.min(summary.today.waterLiters, waterGoal)}
                      aria-valuemin={0}
                      aria-valuemax={waterGoal}
                      aria-label="Water goal progress"
                    >
                      <div
                        className="h-full rounded-full bg-[#7654B5] transition-all duration-300"
                        style={{ width: `${waterBarPct}%` }}
                      />
                    </div>
                    <p className="text-xs text-[#675A72] tabular-nums">
                      {waterStatus === 'done'
                        ? 'Daily hydration goal reached'
                        : waterStatus === 'in_progress'
                          ? formatRemainingWater(waterRemaining)
                          : `Goal: ${waterGoal} L`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => adjustWater(0.25)}
                    className="flex-1 h-9 px-2.5 rounded-lg bg-[#7654B5] hover:bg-[#65449F] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    +250 ml
                  </button>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => adjustWater(0.5)}
                    className="flex-1 h-9 px-2.5 rounded-lg border border-[#D8BBFF] bg-[#F5F0FA] hover:bg-[#EDE4FA] text-[#503080] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    +500 ml
                  </button>
                  <button
                    type="button"
                    onClick={() => selectTab('water')}
                    className="h-9 px-3 rounded-lg border border-[#E4DCEB] bg-white hover:bg-[#FAF8F5] text-xs font-medium text-[#30243D] transition-colors cursor-pointer"
                  >
                    Edit
                  </button>
                </div>
              </article>

              {/* 2. SLEEP */}
              <article className={cardClass('sleep')}>
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#F5F0FA] border border-[#E4DCEB] text-[#7654B5] flex items-center justify-center shrink-0">
                        {renderHabitIcon('sleep')}
                      </div>
                      <h3 className="text-sm font-semibold text-[#30243D]">
                        Sleep
                      </h3>
                    </div>
                    <StatusBadge status={sleepStatus} />
                  </div>

                  <div className="space-y-1">
                    <div className="text-2xl font-semibold text-[#30243D] tabular-nums">
                      {sleepStatus === 'updated'
                        ? `${summary.today.sleepHours} hours`
                        : '—'}
                    </div>
                    <p className="text-xs text-[#675A72]">
                      {sleepStatus === 'updated'
                        ? summary.today.sleepQuality
                        : 'Log last night’s rest'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => selectTab('sleep')}
                  className={`w-full h-9 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    sleepStatus === 'updated'
                      ? 'border border-[#E4DCEB] bg-white hover:bg-[#FAF8F5] text-[#30243D]'
                      : 'bg-[#7654B5] hover:bg-[#65449F] text-white'
                  }`}
                >
                  {sleepStatus === 'updated' ? 'Update Sleep' : 'Log Sleep'}
                </button>
              </article>

              {/* 3. ACTIVITY */}
              <article className={cardClass('exercise')}>
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#F5F0FA] border border-[#E4DCEB] text-[#7654B5] flex items-center justify-center shrink-0">
                        {renderHabitIcon('exercise')}
                      </div>
                      <h3 className="text-sm font-semibold text-[#30243D]">
                        Activity
                      </h3>
                    </div>
                    <StatusBadge status={activityStatus} />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <span className="text-2xl font-semibold text-[#30243D] tabular-nums">
                        {summary.today.steps.toLocaleString()}
                      </span>
                      <span className="text-xs text-[#675A72] tabular-nums">
                        / {stepGoal.toLocaleString()} steps
                      </span>
                    </div>
                    <div
                      className="w-full h-1.5 rounded-full bg-[#F5F0FA] overflow-hidden"
                      role="progressbar"
                      aria-valuenow={Math.min(summary.today.steps, stepGoal)}
                      aria-valuemin={0}
                      aria-valuemax={stepGoal}
                      aria-label="Activity step goal progress"
                    >
                      <div
                        className="h-full rounded-full bg-[#7654B5] transition-all duration-300"
                        style={{ width: `${stepsBarPct}%` }}
                      />
                    </div>
                    <p className="text-xs text-[#675A72] tabular-nums truncate">
                      {activityStatus === 'done'
                        ? 'Daily step goal reached'
                        : activityStatus === 'in_progress'
                          ? `${stepsRemaining.toLocaleString()} steps remaining`
                          : `Goal: ${stepGoal.toLocaleString()} steps`}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => selectTab('exercise')}
                  className={`w-full h-9 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    activityStatus === 'done'
                      ? 'border border-[#E4DCEB] bg-white hover:bg-[#FAF8F5] text-[#30243D]'
                      : 'bg-[#7654B5] hover:bg-[#65449F] text-white'
                  }`}
                >
                  {activityStatus === 'not_logged'
                    ? 'Log Activity'
                    : 'Update Activity'}
                </button>
              </article>

              {/* 4. WEIGHT */}
              <article className={cardClass('weight')}>
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#F5F0FA] border border-[#E4DCEB] text-[#7654B5] flex items-center justify-center shrink-0">
                        {renderHabitIcon('weight')}
                      </div>
                      <h3 className="text-sm font-semibold text-[#30243D]">
                        Weight
                      </h3>
                    </div>
                    <StatusBadge status={weightStatus} />
                  </div>

                  <div className="space-y-1">
                    <div className="text-2xl font-semibold text-[#30243D] tabular-nums">
                      {summary.latestWeightKg !== null
                        ? `${summary.latestWeightKg} kg`
                        : '—'}
                    </div>
                    <p className="text-xs text-[#675A72]">
                      {isWeightLoggedToday
                        ? 'Logged today'
                        : summary.latestWeightDateKey
                          ? `Last logged ${formatShortEntryDate(summary.latestWeightDateKey)}`
                          : 'No entries yet · Optional'}
                    </p>
                    {summary.weightDeltaKg !== null && (
                      <p className="text-[11px] text-[#675A72] tabular-nums">
                        Change vs prior entry:{' '}
                        {summary.weightDeltaKg > 0 ? '+' : ''}
                        {summary.weightDeltaKg} kg
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => selectTab('weight')}
                  className={`w-full h-9 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    isWeightLoggedToday
                      ? 'border border-[#E4DCEB] bg-white hover:bg-[#FAF8F5] text-[#30243D]'
                      : 'bg-[#7654B5] hover:bg-[#65449F] text-white'
                  }`}
                >
                  {isWeightLoggedToday ? 'Update Weight' : 'Log Weight'}
                </button>
              </article>

              {/* 5. MOOD */}
              <article className={cardClass('mood')}>
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#F5F0FA] border border-[#E4DCEB] text-[#7654B5] flex items-center justify-center shrink-0">
                        {renderHabitIcon('mood')}
                      </div>
                      <h3 className="text-sm font-semibold text-[#30243D]">
                        Mood
                      </h3>
                    </div>
                    <StatusBadge status={moodStatus} />
                  </div>

                  <div className="space-y-1">
                    <div className="text-2xl font-semibold text-[#30243D]">
                      {moodStatus === 'updated' ? summary.today.mood : '—'}
                    </div>
                    <p className="text-xs text-[#675A72] truncate">
                      {moodStatus === 'updated'
                        ? summary.today.moodNote || 'Checked in today'
                        : 'Select how you feel today'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => selectTab('mood')}
                  className={`w-full h-9 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    moodStatus === 'updated'
                      ? 'border border-[#E4DCEB] bg-white hover:bg-[#FAF8F5] text-[#30243D]'
                      : 'bg-[#7654B5] hover:bg-[#65449F] text-white'
                  }`}
                >
                  {moodStatus === 'updated' ? 'Update Mood' : 'Select Mood'}
                </button>
              </article>

              {/* 6. DAILY PROGRESS SUMMARY */}
              <article className="bg-[#F5F0FA] rounded-xl border border-[#D8BBFF] p-5 h-full flex flex-col justify-between gap-4 shadow-[0_1px_2px_rgba(48,36,61,0.04)]">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#30243D]">
                      Daily Progress
                    </h3>
                    <span className="text-xs font-semibold text-[#503080] tabular-nums">
                      {dailyLoggedPct}%
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="text-2xl font-semibold text-[#30243D] tabular-nums">
                      {summary.todayLoggedCount} of 5 habits logged
                    </div>
                    <div
                      className="w-full h-2 rounded-full bg-white border border-[#D8BBFF] overflow-hidden"
                      role="progressbar"
                      aria-valuenow={summary.todayLoggedCount}
                      aria-valuemin={0}
                      aria-valuemax={5}
                      aria-label="Distinct habits logged today"
                    >
                      <div
                        className="h-full rounded-full bg-[#7654B5] transition-all duration-300"
                        style={{ width: `${dailyLoggedPct}%` }}
                      />
                    </div>
                    <p className="text-xs text-[#503080] tabular-nums">
                      {summary.todayGoalsDoneCount} of 2 quantitative goals done (Water, Activity)
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#D8BBFF] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Flame className="w-4 h-4 text-[#7654B5] shrink-0" />
                    <span className="text-xs text-[#503080]">
                      Current streak ({STREAK_TARGET_HABITS}+ logged/day)
                    </span>
                  </div>
                  <span className="text-sm font-semibold text-[#30243D] tabular-nums shrink-0">
                    {summary.currentStreak} day{summary.currentStreak === 1 ? '' : 's'}
                  </span>
                </div>
              </article>
            </div>
          </section>
        </>
      )}

      {/* INDIVIDUAL HABIT LOGGING HEADER */}
      {activeTab !== 'plan' && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E4DCEB]">
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => selectTab('plan')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#65449F] hover:text-[#30243D] rounded cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Habit Tracker</span>
              </button>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#F5F0FA] border border-[#D8BBFF] text-[#7654B5] flex items-center justify-center shrink-0">
                  {renderHabitIcon(activeTab)}
                </div>
                <div>
                  <h1 className="text-xl font-semibold text-[#30243D] leading-tight">
                    {HABIT_INFO[activeTab].title}
                  </h1>
                  <p className="text-xs text-[#675A72]">
                    {HABIT_INFO[activeTab].subtitle}
                  </p>
                </div>
              </div>
            </div>

            <nav
              aria-label="Switch habit"
              className="flex flex-wrap gap-1 bg-white p-1 rounded-lg border border-[#E4DCEB] self-start sm:self-center"
            >
              {(['water', 'sleep', 'exercise', 'weight', 'mood'] as HabitId[]).map(
                (id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => selectTab(id)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      activeTab === id
                        ? 'bg-[#7654B5] text-white'
                        : 'text-[#675A72] hover:bg-[#FAF8F5] hover:text-[#30243D]'
                    }`}
                  >
                    {HABIT_INFO[id].title}
                  </button>
                ),
              )}
            </nav>
          </div>

          {feedbackMessage && (
            <div
              role="status"
              className="px-4 py-2.5 rounded-lg bg-[#F5F0FA] border border-[#D8BBFF] text-xs font-medium text-[#503080] flex items-center justify-between gap-2"
            >
              <span>{feedbackMessage}</span>
              <button
                type="button"
                onClick={() => setFeedbackMessage(null)}
                aria-label="Dismiss notification"
                className="cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {errorMessage && (
            <div
              id="habit-form-error"
              role="alert"
              className="px-4 py-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#991B1B] flex items-center justify-between gap-2"
            >
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                aria-label="Dismiss error"
                className="cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </>
      )}

      {/* WATER LOGGING SCREEN */}
      {activeTab === 'water' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 bg-white rounded-xl border border-[#E4DCEB] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-medium text-[#675A72]">
                  Today&apos;s Water Intake
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-semibold text-[#30243D] tabular-nums leading-none">
                    {summary.today.waterLiters.toFixed(2)} L
                  </span>
                  <span className="text-sm text-[#675A72] tabular-nums">
                    / {waterGoal} L goal
                  </span>
                </div>
              </div>
              <StatusBadge status={waterStatus} />
            </div>

            <div className="space-y-1.5">
              <div
                className="w-full h-2.5 rounded-full bg-[#F5F0FA] overflow-hidden"
                role="progressbar"
                aria-valuenow={Math.min(summary.today.waterLiters, waterGoal)}
                aria-valuemin={0}
                aria-valuemax={waterGoal}
                aria-label="Water intake progress"
              >
                <div
                  className="h-full rounded-full bg-[#7654B5] transition-all duration-300"
                  style={{ width: `${waterBarPct}%` }}
                />
              </div>
              <p className="text-xs text-[#675A72]">
                {waterStatus === 'done'
                  ? 'Daily hydration goal reached.'
                  : formatRemainingWater(waterRemaining)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => adjustWater(0.25)}
                className="h-10 rounded-lg border border-[#D8BBFF] bg-[#F5F0FA] text-[#503080] font-semibold text-sm hover:bg-[#EDE4FA] cursor-pointer"
              >
                +250 ml
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => adjustWater(0.5)}
                className="h-10 rounded-lg bg-[#7654B5] text-white font-semibold text-sm hover:bg-[#65449F] cursor-pointer"
              >
                +500 ml
              </button>
            </div>

            <form onSubmit={handleSaveWaterTotal} className="space-y-1.5 pt-2 border-t border-[#E4DCEB]">
              <label htmlFor="water-total-input" className="block text-xs font-medium text-[#30243D]">
                Set or correct total (L)
              </label>
              <div className="flex gap-2">
                <input
                  id="water-total-input"
                  type="number"
                  step="0.05"
                  min={0}
                  max={8}
                  value={waterEditInput}
                  onChange={(e) => setWaterEditInput(e.target.value)}
                  placeholder="e.g. 2.0"
                  aria-describedby={errorMessage ? 'habit-form-error' : undefined}
                  className="flex-1 h-10 px-3 rounded-lg border border-[#E4DCEB] bg-white text-sm text-[#30243D] focus:outline-none focus:border-[#7654B5]"
                />
                <button
                  type="submit"
                  disabled={isSaving}
                  className="h-10 px-4 rounded-lg bg-[#7654B5] hover:bg-[#65449F] text-white text-xs font-semibold cursor-pointer"
                >
                  Save
                </button>
              </div>
            </form>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => adjustWater(-0.25)}
                disabled={summary.today.waterLiters <= 0 || isSaving}
                className="h-8 px-3 rounded-lg border border-[#E4DCEB] bg-[#FAF8F5] text-xs font-medium text-[#675A72] hover:text-[#30243D] disabled:opacity-40 cursor-pointer"
              >
                -250 ml
              </button>
              <button
                type="button"
                onClick={() =>
                  updateToday(
                    (e) => {
                      setWaterEditInput('');
                      return { ...e, waterLiters: 0 };
                    },
                    'Water reset to 0 L.',
                  )
                }
                disabled={summary.today.waterLiters <= 0 || isSaving}
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium text-[#675A72] hover:text-[#30243D] disabled:opacity-40 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset today</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-xl border border-[#E4DCEB] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#30243D]">Weekly Hydration (L)</h2>
              <span className="text-xs text-[#675A72]">Goal: {waterGoal} L/day</span>
            </div>
            {!hasWaterHistory ? (
              <div className="h-52 flex items-center justify-center text-sm text-[#675A72] border border-dashed border-[#E4DCEB] rounded-lg px-4 text-center">
                No hydration entries in the last 7 days.
              </div>
            ) : (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={waterChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F0EAF5" vertical={false} />
                    <XAxis dataKey="day" stroke="#675A72" fontSize={12} tickLine={false} />
                    <YAxis stroke="#675A72" fontSize={12} tickLine={false} domain={[0, waterYMax]} unit=" L" />
                    <Tooltip
                      formatter={(val: unknown) =>
                        typeof val === 'number' ? [`${val} L`, 'Water'] : ['No entry', 'Water']
                      }
                    />
                    <ReferenceLine y={waterGoal} stroke="#C8B8D8" strokeDasharray="4 4" />
                    <Area
                      type="linear"
                      dataKey="waterLiters"
                      stroke="#7654B5"
                      strokeWidth={2}
                      fill="#F5F0FA"
                      connectNulls={false}
                      dot={{ r: 4, fill: '#7654B5' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SLEEP LOGGING SCREEN */}
      {activeTab === 'sleep' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleSaveSleep}
            className="lg:col-span-5 bg-white rounded-xl border border-[#E4DCEB] p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-medium text-[#675A72]">
                  Last Night&apos;s Sleep
                </span>
                <div className="text-3xl font-semibold text-[#30243D] tabular-nums mt-0.5">
                  {sleepStatus === 'updated'
                    ? `${summary.today.sleepHours} hrs`
                    : '—'}
                </div>
                <p className="text-xs text-[#675A72] mt-0.5">
                  7-day avg: {summary.averageSleep7d > 0 ? `${summary.averageSleep7d} hrs` : 'No history yet'}
                </p>
              </div>
              <StatusBadge status={sleepStatus} />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="sleep-hours-input" className="block text-xs font-medium text-[#30243D]">
                Duration (hours)
              </label>
              <input
                id="sleep-hours-input"
                type="number"
                step="0.5"
                min={0.5}
                max={16}
                value={sleepInput}
                onChange={(e) => setSleepInput(e.target.value)}
                aria-describedby={errorMessage ? 'habit-form-error' : undefined}
                className="w-full h-10 px-3 rounded-lg border border-[#E4DCEB] bg-white text-sm text-[#30243D] focus:outline-none focus:border-[#7654B5]"
              />
              <div className="grid grid-cols-4 gap-2 pt-1">
                {[6, 7, 8, 9].map((hrs) => (
                  <button
                    key={hrs}
                    type="button"
                    onClick={() => setSleepInput(String(hrs))}
                    className={`h-8 rounded-lg border text-xs font-medium cursor-pointer ${
                      Number(sleepInput) === hrs
                        ? 'border-[#7654B5] bg-[#EDE4FA] text-[#503080]'
                        : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#C8B8D8]'
                    }`}
                  >
                    {hrs}h
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[#30243D]">Sleep Quality</span>
              <div className="grid grid-cols-3 gap-2">
                {(['Restful', 'Fair', 'Disrupted'] as const).map((q) => (
                  <button
                    key={q}
                    type="button"
                    aria-pressed={sleepQualityInput === q}
                    onClick={() => setSleepQualityInput(q)}
                    className={`h-9 rounded-lg border text-xs font-medium cursor-pointer ${
                      sleepQualityInput === q
                        ? 'border-[#7654B5] bg-[#EDE4FA] text-[#503080]'
                        : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#C8B8D8]'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="w-full h-10 rounded-lg bg-[#7654B5] hover:bg-[#65449F] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {sleepStatus === 'updated' ? 'Update Sleep' : 'Save Sleep'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-xl border border-[#E4DCEB] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#30243D]">Weekly Sleep (hrs)</h2>
            {!hasSleepHistory ? (
              <div className="h-52 flex items-center justify-center text-sm text-[#675A72] border border-dashed border-[#E4DCEB] rounded-lg px-4 text-center">
                No sleep entries logged in the last 7 days.
              </div>
            ) : (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={sleepChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F0EAF5" vertical={false} />
                    <XAxis dataKey="day" stroke="#675A72" fontSize={12} tickLine={false} />
                    <YAxis stroke="#675A72" fontSize={12} tickLine={false} domain={[0, 12]} unit="h" />
                    <Tooltip
                      formatter={(val: unknown) =>
                        typeof val === 'number' ? [`${val} hrs`, 'Sleep'] : ['No entry', 'Sleep']
                      }
                    />
                    <Line
                      type="linear"
                      dataKey="sleepHours"
                      stroke="#7654B5"
                      strokeWidth={2}
                      connectNulls={false}
                      dot={{ r: 4, fill: '#7654B5' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ACTIVITY LOGGING SCREEN */}
      {activeTab === 'exercise' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 bg-white rounded-xl border border-[#E4DCEB] p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-medium text-[#675A72]">
                  Today&apos;s Activity
                </span>
                <div className="text-3xl font-semibold text-[#30243D] tabular-nums mt-0.5">
                  {summary.today.steps.toLocaleString()} steps
                </div>
                <p className="text-xs text-[#675A72] mt-0.5">
                  {activityStatus === 'done'
                    ? 'Daily step goal reached.'
                    : `${stepsRemaining.toLocaleString()} steps remaining`}
                </p>
              </div>
              <StatusBadge status={activityStatus} />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleAddSteps(1000)}
                className="h-10 rounded-lg border border-[#D8BBFF] bg-[#F5F0FA] text-xs font-semibold text-[#503080] hover:bg-[#EDE4FA] cursor-pointer"
              >
                +1,000 steps
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleAddSteps(2500)}
                className="h-10 rounded-lg bg-[#7654B5] text-white text-xs font-semibold hover:bg-[#65449F] cursor-pointer"
              >
                +2,500 steps
              </button>
            </div>

            <form onSubmit={handleSaveSteps} className="space-y-1.5">
              <label htmlFor="steps-total-input" className="block text-xs font-medium text-[#30243D]">
                Total steps today
              </label>
              <div className="flex gap-2">
                <input
                  id="steps-total-input"
                  type="number"
                  min={0}
                  max={50000}
                  value={stepsInput}
                  onChange={(e) => setStepsInput(e.target.value)}
                  placeholder="e.g. 6000"
                  aria-describedby={errorMessage ? 'habit-form-error' : undefined}
                  className="flex-1 h-10 px-3 rounded-lg border border-[#E4DCEB] bg-white text-sm text-[#30243D] focus:outline-none focus:border-[#7654B5]"
                />
                <button
                  type="submit"
                  disabled={isSaving}
                  className="h-10 px-4 rounded-lg bg-[#7654B5] hover:bg-[#65449F] text-white text-xs font-semibold cursor-pointer"
                >
                  Save
                </button>
              </div>
            </form>

            <div className="space-y-2 pt-3 border-t border-[#E4DCEB]">
              <div className="text-xs font-medium text-[#30243D]">Movement Sessions</div>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_ACTIVITIES.map((act) => {
                  const active = summary.today.activities.includes(act);
                  return (
                    <button
                      key={act}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleActivity(act)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                        active
                          ? 'bg-[#EDE4FA] border-[#7654B5] text-[#503080]'
                          : 'bg-[#FAF8F5] border-[#E4DCEB] text-[#675A72] hover:border-[#C8B8D8]'
                      }`}
                    >
                      {active ? `Done: ${act}` : act}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleAddCustomActivity} className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={customActivityInput}
                  onChange={(e) => setCustomActivityInput(e.target.value)}
                  placeholder="Add custom workout..."
                  aria-label="Custom workout"
                  className="flex-1 h-9 px-3 rounded-lg border border-[#E4DCEB] bg-white text-xs text-[#30243D] focus:outline-none focus:border-[#7654B5]"
                />
                <button
                  type="submit"
                  className="h-9 px-3 rounded-lg border border-[#E4DCEB] bg-white hover:bg-[#FAF8F5] text-xs font-medium text-[#30243D] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </form>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-xl border border-[#E4DCEB] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#30243D]">Weekly Steps</h2>
              <span className="text-xs text-[#675A72]">Goal: {stepGoal.toLocaleString()} steps/day</span>
            </div>
            {!hasActivityHistory ? (
              <div className="h-52 flex items-center justify-center text-sm text-[#675A72] border border-dashed border-[#E4DCEB] rounded-lg px-4 text-center">
                No activity logged in the last 7 days.
              </div>
            ) : (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={activityChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F0EAF5" vertical={false} />
                    <XAxis dataKey="day" stroke="#675A72" fontSize={12} tickLine={false} />
                    <YAxis stroke="#675A72" fontSize={12} tickLine={false} />
                    <Tooltip
                      formatter={(val: unknown) =>
                        typeof val === 'number'
                          ? [`${val.toLocaleString()} steps`, 'Activity']
                          : ['No entry', 'Activity']
                      }
                    />
                    <ReferenceLine y={stepGoal} stroke="#C8B8D8" strokeDasharray="4 4" />
                    <Area
                      type="linear"
                      dataKey="steps"
                      stroke="#7654B5"
                      strokeWidth={2}
                      fill="#F5F0FA"
                      connectNulls={false}
                      dot={{ r: 4, fill: '#7654B5' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {/* WEIGHT LOGGING SCREEN */}
      {activeTab === 'weight' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleSaveWeight}
            className="lg:col-span-5 bg-white rounded-xl border border-[#E4DCEB] p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-medium text-[#675A72]">
                  Latest Recorded Weight
                </span>
                <div className="text-3xl font-semibold text-[#30243D] tabular-nums mt-0.5">
                  {summary.latestWeightKg !== null
                    ? `${summary.latestWeightKg} kg`
                    : '—'}
                </div>
                <p className="text-xs text-[#675A72] mt-0.5">
                  {isWeightLoggedToday
                    ? 'Logged today'
                    : summary.latestWeightDateKey
                      ? `Last logged ${formatShortEntryDate(summary.latestWeightDateKey)}`
                      : 'Optional check-in'}
                </p>
              </div>
              <StatusBadge status={weightStatus} />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="weight-kg-input" className="block text-xs font-medium text-[#30243D]">
                Weight (kg)
              </label>
              <div className="flex gap-2">
                <input
                  id="weight-kg-input"
                  type="number"
                  step="0.1"
                  min={25}
                  max={300}
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  placeholder="e.g. 58.5"
                  required
                  aria-describedby={errorMessage ? 'habit-form-error' : undefined}
                  className="flex-1 h-10 px-3 rounded-lg border border-[#E4DCEB] bg-white text-sm text-[#30243D] focus:outline-none focus:border-[#7654B5]"
                />
                <button
                  type="submit"
                  disabled={isSaving}
                  className="h-10 px-4 rounded-lg bg-[#7654B5] hover:bg-[#65449F] text-white text-sm font-semibold cursor-pointer"
                >
                  {isWeightLoggedToday ? 'Update' : 'Save'}
                </button>
              </div>
            </div>
          </form>

          <div className="lg:col-span-7 bg-white rounded-xl border border-[#E4DCEB] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#30243D]">Weight Trend (kg)</h2>
            {!hasWeightHistory ? (
              <div className="h-52 flex items-center justify-center text-sm text-[#675A72] border border-dashed border-[#E4DCEB] rounded-lg px-4 text-center">
                No weight entries recorded in the last 7 days.
              </div>
            ) : (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weightChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F0EAF5" vertical={false} />
                    <XAxis dataKey="day" stroke="#675A72" fontSize={12} tickLine={false} />
                    <YAxis stroke="#675A72" fontSize={12} tickLine={false} domain={['auto', 'auto']} unit=" kg" />
                    <Tooltip
                      formatter={(val: unknown) =>
                        typeof val === 'number' ? [`${val} kg`, 'Weight'] : ['No entry', 'Weight']
                      }
                    />
                    <Line
                      type="linear"
                      dataKey="weightKg"
                      stroke="#7654B5"
                      strokeWidth={2}
                      connectNulls={true}
                      dot={{ r: 4, fill: '#7654B5' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MOOD LOGGING SCREEN */}
      {activeTab === 'mood' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 bg-white rounded-xl border border-[#E4DCEB] p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-medium text-[#675A72]">
                  Today&apos;s Mood
                </span>
                <div className="text-2xl font-semibold text-[#30243D] mt-0.5">
                  {moodStatus === 'updated' ? summary.today.mood : 'Select your mood'}
                </div>
              </div>
              <StatusBadge status={moodStatus} />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="mood-note-input" className="block text-xs font-medium text-[#30243D]">
                Optional Note
              </label>
              <input
                id="mood-note-input"
                type="text"
                maxLength={120}
                value={moodNoteInput}
                onChange={(e) => setMoodNoteInput(e.target.value)}
                placeholder="e.g. Steady energy after morning walk"
                className="w-full h-10 px-3 rounded-lg border border-[#E4DCEB] bg-white text-sm text-[#30243D] focus:outline-none focus:border-[#7654B5]"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {MOOD_OPTIONS.map((mood) => {
                const selected = summary.today.mood === mood;
                return (
                  <button
                    key={mood}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleSelectMood(mood)}
                    className={`h-10 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#7654B5] bg-[#EDE4FA] text-[#503080]'
                        : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#C8B8D8] hover:text-[#30243D]'
                    }`}
                  >
                    {mood}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-xl border border-[#E4DCEB] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#30243D]">
              Recent Mood Check-Ins (Last 7 Days)
            </h2>
            {loggedMoodDays.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-sm text-[#675A72] border border-dashed border-[#E4DCEB] rounded-lg px-4 text-center">
                No mood check-ins in the last 7 days.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {loggedMoodDays.map((log) => (
                  <div
                    key={log.dateKey}
                    className="p-3.5 rounded-lg bg-[#FAF8F5] border border-[#E4DCEB] space-y-1"
                  >
                    <div className="flex items-center justify-between text-[#675A72] font-medium">
                      <span>{log.dayLabel}</span>
                      <span>{log.dateKey}</span>
                    </div>
                    <div className="text-sm font-semibold text-[#30243D]">
                      {log.mood}
                    </div>
                    {log.moodNote && (
                      <p className="text-xs text-[#675A72]">{log.moodNote}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
