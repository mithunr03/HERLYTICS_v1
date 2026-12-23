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
  SleepQuality,
  computeHabitSummary,
  createEmptyDayEntry,
  loadHabitStore,
  saveHabitStore,
} from '../utils/habitTracker';
import {
  ArrowLeft,
  ArrowRight,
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
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface HabitTrackerViewProps {
  setScreen: (screen: AppScreen) => void;
  activeTab?: HabitTabId;
  onSelectTab?: (tab: HabitTabId) => void;
  userProfile?: UserProfile;
  assessmentData?: AssessmentData;
  riskResult?: RiskPredictionResult;
  setProfile?: React.Dispatch<React.SetStateAction<UserProfile>>;
}

type HabitId = Exclude<HabitTabId, 'plan'>;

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

const HABIT_TITLES: Record<HabitId, { title: string; subtitle: string }> = {
  water: {
    title: 'Water',
    subtitle: 'Track daily hydration against your recommended intake.',
  },
  sleep: {
    title: 'Sleep',
    subtitle: 'Log sleep duration and rest quality.',
  },
  exercise: {
    title: 'Activity',
    subtitle: 'Record daily steps and movement sessions.',
  },
  weight: {
    title: 'Weight',
    subtitle: 'Log weight check-ins and view your recent trend.',
  },
  mood: {
    title: 'Mood',
    subtitle: 'Record how you feel today with an optional note.',
  },
};

export const HabitTrackerView: React.FC<HabitTrackerViewProps> = ({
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

  const [sleepInput, setSleepInput] = useState<number>(
    () => summary.today.sleepHours || 7.5,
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

  const selectTab = (tab: HabitTabId) => {
    setErrorMessage(null);
    if (tab !== 'plan') {
      setLastSelectedHabit(tab);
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
    }, 3000);
  };

  const updateToday = (
    updater: (todayEntry: HabitDayEntry) => HabitDayEntry,
    notice?: string,
  ) => {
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
  };

  const adjustWater = (deltaLiters: number) => {
    updateToday(
      (entry) => ({
        ...entry,
        waterLiters: Math.max(
          0,
          Math.min(6, parseFloat((entry.waterLiters + deltaLiters).toFixed(2))),
        ),
      }),
      deltaLiters > 0
        ? `Added ${Math.round(deltaLiters * 1000)} ml to today's water intake.`
        : `Removed ${Math.abs(Math.round(deltaLiters * 1000))} ml from today's water intake.`,
    );
  };

  const handleSaveSleep = (e: React.FormEvent) => {
    e.preventDefault();
    const clamped = Math.max(0, Math.min(16, sleepInput));
    updateToday(
      (entry) => ({
        ...entry,
        sleepHours: clamped,
        sleepQuality: sleepQualityInput,
      }),
      `Saved ${clamped}h (${sleepQualityInput}) sleep for today.`,
    );
  };

  const handleAddSteps = (delta: number) => {
    updateToday((entry) => {
      const nextSteps = Math.max(0, Math.min(50000, entry.steps + delta));
      setStepsInput(String(nextSteps));
      return { ...entry, steps: nextSteps };
    }, `Added ${delta.toLocaleString()} steps.`);
  };

  const handleSaveSteps = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(stepsInput, 10);
    if (Number.isNaN(parsed) || parsed < 0 || parsed > 50000) {
      setErrorMessage('Enter a step count between 0 and 50,000.');
      return;
    }
    updateToday(
      (entry) => ({ ...entry, steps: parsed }),
      `Saved ${parsed.toLocaleString()} steps for today.`,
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
    });
  };

  const handleAddCustomActivity = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customActivityInput.trim();
    if (!cleaned) return;
    updateToday((entry) => ({
      ...entry,
      activities: entry.activities.includes(cleaned)
        ? entry.activities
        : [...entry.activities, cleaned],
    }));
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
      `Saved ${rounded} kg for today.`,
    );
  };

  const handleSelectMood = (moodLabel: string) => {
    updateToday(
      (entry) => ({
        ...entry,
        mood: moodLabel,
        moodNote: moodNoteInput.trim(),
      }),
      `Saved "${moodLabel}" mood for today.`,
    );
  };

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

  const waterRawPct = Math.round((summary.today.waterLiters / waterGoal) * 100);
  const waterBarPct = Math.min(100, waterRawPct);
  const waterAboveGoal = parseFloat(
    Math.max(0, summary.today.waterLiters - waterGoal).toFixed(2),
  );

  const stepsBarPct = Math.min(
    100,
    Math.round((summary.today.steps / stepGoal) * 100),
  );

  const habitRows: {
    id: HabitId;
    name: string;
    icon: React.ReactNode;
    goal: string;
    value: string;
    isDone: boolean;
  }[] = [
      {
        id: 'water',
        name: 'Water',
        icon: <Droplets className="w-4 h-4" />,
        goal: `Goal ${waterGoal} L`,
        value: `${summary.today.waterLiters} L`,
        isDone: summary.todayTargets.water,
      },
      {
        id: 'sleep',
        name: 'Sleep',
        icon: <Moon className="w-4 h-4" />,
        goal: 'Goal 7+ hrs',
        value:
          summary.today.sleepHours > 0
            ? `${summary.today.sleepHours} hrs · ${summary.today.sleepQuality}`
            : 'Not logged',
        isDone: summary.todayTargets.sleep,
      },
      {
        id: 'exercise',
        name: 'Activity',
        icon: <Footprints className="w-4 h-4" />,
        goal: `Goal ${stepGoal.toLocaleString()} steps`,
        value:
          summary.today.steps > 0
            ? `${summary.today.steps.toLocaleString()} steps`
            : 'Not logged',
        isDone: summary.todayTargets.activity,
      },
      {
        id: 'weight',
        name: 'Weight',
        icon: <Scale className="w-4 h-4" />,
        goal: summary.latestWeightKg
          ? `Latest ${summary.latestWeightKg} kg`
          : 'Daily check-in',
        value: summary.today.weightKg
          ? `${summary.today.weightKg} kg`
          : 'Not logged',
        isDone: summary.todayTargets.weight,
      },
      {
        id: 'mood',
        name: 'Mood',
        icon: <Smile className="w-4 h-4" />,
        goal: summary.today.moodNote || 'Daily check-in',
        value: summary.today.mood || 'Not logged',
        isDone: summary.todayTargets.mood,
      },
    ];

  const renderHabitIcon = (id: HabitId) => {
    switch (id) {
      case 'water':
        return <Droplets className="w-4 h-4" />;
      case 'sleep':
        return <Moon className="w-4 h-4" />;
      case 'exercise':
        return <Footprints className="w-4 h-4" />;
      case 'weight':
        return <Scale className="w-4 h-4" />;
      case 'mood':
        return <Smile className="w-4 h-4" />;
    }
  };

  return (
    <div className="w-full space-y-5">
      {activeTab === 'plan' && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h1 className="text-[26px] font-semibold leading-[1.2] text-[#30243D]">
                Habit Tracker
              </h1>
              <p className="text-sm text-[#675A72] mt-1">
                Log daily water, sleep, activity, weight, and mood.
              </p>
            </div>
            <div className="text-xs font-medium text-[#503080] bg-[#F5F0FA] border border-[#D8BBFF] px-3 py-1.5 rounded-lg tabular-nums self-start sm:self-auto">
              +{summary.wellnessBonus} Wellness Boost
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8 bg-white rounded-[10px] border border-[#E4DCEB] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E4DCEB] flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#30243D]">
                  Today&apos;s Habits
                </h2>
                <span className="text-xs font-medium text-[#675A72] tabular-nums">
                  {summary.planCompletedCount} of 5 completed
                </span>
              </div>

              <div className="divide-y divide-[#E4DCEB]">
                {habitRows.map((row) => {
                  const isHighlighted = lastSelectedHabit === row.id;
                  return (
                    <div
                      key={row.id}
                      className={`px-5 py-4 flex items-center justify-between gap-4 transition-colors ${isHighlighted
                        ? 'bg-[#F5F0FA]/60'
                        : 'bg-white hover:bg-[#FAF8F5]'
                        }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${row.isDone
                            ? 'bg-[#7654B5] border-[#7654B5] text-white'
                            : 'bg-[#F5F0FA] border-[#E4DCEB] text-[#7654B5]'
                            }`}
                        >
                          {row.isDone ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            row.icon
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#30243D]">
                            {row.name}
                          </div>
                          <div className="text-xs text-[#675A72] truncate">
                            {row.goal}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        <div className="text-right hidden sm:block">
                          <div className="text-sm font-semibold text-[#30243D] tabular-nums">
                            {row.value}
                          </div>
                          <div className="text-[11px] text-[#675A72]">
                            {row.isDone ? 'Completed' : 'Pending'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => selectTab(row.id)}
                          className={`h-9 px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors focus:outline-none focus:ring-2 focus:ring-[#7654B5] cursor-pointer ${row.isDone
                            ? 'border border-[#E4DCEB] bg-white text-[#30243D] hover:bg-[#FAF8F5]'
                            : 'bg-[#7654B5] text-white hover:bg-[#65449F]'
                            }`}
                        >
                          <span>{row.isDone ? 'Update' : 'Log'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-4 bg-white rounded-[10px] border border-[#E4DCEB] p-5 space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#30243D]">
                    Daily Progress
                  </span>
                  <span className="font-semibold text-[#65449F] tabular-nums">
                    {summary.planCompletedCount} / 5
                  </span>
                </div>
                <div
                  className="w-full h-2 rounded-full bg-[#F5F0FA] overflow-hidden"
                  role="progressbar"
                  aria-valuenow={summary.planCompletedCount}
                  aria-valuemin={0}
                  aria-valuemax={5}
                  aria-label="Daily habits completed"
                >
                  <div
                    className="h-full rounded-full bg-[#7654B5] transition-all duration-300"
                    style={{
                      width: `${Math.round((summary.planCompletedCount / 5) * 100)}%`,
                    }}
                  />
                </div>
                <p className="text-xs text-[#675A72]">
                  {summary.isTodayComplete
                    ? 'Streak target met for today.'
                    : `Complete ${Math.max(0, summary.planRequiredCount - summary.planCompletedCount)} more habit${summary.planRequiredCount - summary.planCompletedCount === 1 ? '' : 's'} for today’s streak.`}
                </p>
              </div>

              <div className="pt-4 border-t border-[#E4DCEB] flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#F5F0FA] border border-[#D8BBFF] flex items-center justify-center shrink-0">
                  <Flame className="w-4 h-4 text-[#7654B5]" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#30243D] tabular-nums">
                    {summary.currentStreak} Day{summary.currentStreak === 1 ? '' : 's'} Streak
                  </div>
                  <div className="text-xs text-[#675A72]">
                    {summary.rewardTier.label} · Best {summary.longestStreak}d
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E4DCEB] space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#30243D]">Last 7 Days</span>
                  <span className="text-[#675A72]">3+ habits / day</span>
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {summary.last7Days.map((day) => (
                    <div
                      key={day.dateKey}
                      className="flex flex-col items-center gap-1"
                    >
                      <div
                        title={`${day.dateKey}: ${day.isComplete
                          ? 'Streak day'
                          : day.hasAnyLog
                            ? 'Partial log'
                            : 'No entry'
                          }`}
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center text-xs font-medium ${day.isComplete
                          ? 'bg-[#7654B5] border-[#7654B5] text-white'
                          : day.hasAnyLog
                            ? 'bg-[#EDE4FA] border-[#D8BBFF] text-[#503080]'
                            : 'bg-[#FAF8F5] border-[#E4DCEB] text-[#675A72]'
                          }`}
                      >
                        {day.isComplete ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : day.hasAnyLog ? (
                          '·'
                        ) : (
                          '–'
                        )}
                      </div>
                      <span
                        className={`text-[10px] ${day.isToday
                          ? 'font-semibold text-[#30243D]'
                          : 'text-[#675A72]'
                          }`}
                      >
                        {day.dayLabel}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab !== 'plan' && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E4DCEB]">
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => selectTab('plan')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#65449F] hover:text-[#30243D] focus:outline-none focus:ring-2 focus:ring-[#7654B5] rounded cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Habit Tracker</span>
              </button>
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#F5F0FA] border border-[#D8BBFF] text-[#7654B5] flex items-center justify-center shrink-0">
                  {renderHabitIcon(activeTab)}
                </div>
                <div>
                  <h1 className="text-xl font-semibold text-[#30243D] leading-tight">
                    {HABIT_TITLES[activeTab].title}
                  </h1>
                  <p className="text-xs text-[#675A72]">
                    {HABIT_TITLES[activeTab].subtitle}
                  </p>
                </div>
              </div>
            </div>

            <div
              className="flex flex-wrap gap-1 bg-white p-1 rounded-lg border border-[#E4DCEB] self-start sm:self-center"
              role="navigation"
              aria-label="Switch habit"
            >
              {(['water', 'sleep', 'exercise', 'weight', 'mood'] as HabitId[]).map(
                (id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => selectTab(id)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${activeTab === id
                      ? 'bg-[#7654B5] text-white'
                      : 'text-[#675A72] hover:bg-[#FAF8F5] hover:text-[#30243D]'
                      }`}
                  >
                    {HABIT_TITLES[id].title}
                  </button>
                ),
              )}
            </div>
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
              role="alert"
              className="px-4 py-2.5 rounded-lg bg-[#FBF0F4] border border-[#ECC8D4] text-xs font-medium text-[#8B3A56] flex items-center justify-between gap-2"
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

      {activeTab === 'water' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 bg-white rounded-[10px] border border-[#E4DCEB] p-5 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-medium text-[#675A72]">
                  Today&apos;s Intake
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-[28px] font-semibold text-[#30243D] tabular-nums leading-none">
                    {summary.today.waterLiters} L
                  </span>
                  <span className="text-sm text-[#675A72] tabular-nums">
                    / {waterGoal} L goal
                  </span>
                </div>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-[#F5F0FA] border border-[#D8BBFF] text-[#503080] tabular-nums">
                {waterRawPct}%
              </span>
            </div>

            <div className="space-y-2">
              <div
                className="w-full h-2.5 rounded-full bg-[#F5F0FA] overflow-hidden"
                role="progressbar"
                aria-valuenow={summary.today.waterLiters}
                aria-valuemin={0}
                aria-valuemax={waterGoal}
                aria-label="Daily water intake progress"
              >
                <div
                  className="h-full rounded-full bg-[#7654B5] transition-all duration-300"
                  style={{ width: `${waterBarPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-[#675A72]">
                <span>
                  {waterAboveGoal > 0
                    ? `Goal reached (+${waterAboveGoal} L above goal)`
                    : summary.today.waterLiters >= waterGoal * 0.8
                      ? 'Daily target met'
                      : `${parseFloat(Math.max(0, waterGoal - summary.today.waterLiters).toFixed(2))} L remaining`}
                </span>
                <span className="tabular-nums">
                  7d avg: {summary.averageWater7d} L
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => adjustWater(0.25)}
                className="h-10 rounded-lg border border-[#D8BBFF] bg-[#F5F0FA] text-[#503080] font-semibold text-sm hover:bg-[#EDE4FA] transition-colors cursor-pointer"
              >
                +250 ml
              </button>
              <button
                type="button"
                onClick={() => adjustWater(0.5)}
                className="h-10 rounded-lg bg-[#7654B5] text-white font-semibold text-sm hover:bg-[#65449F] transition-colors cursor-pointer"
              >
                +500 ml
              </button>
            </div>

            <div className="pt-3 border-t border-[#E4DCEB] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => adjustWater(-0.25)}
                disabled={summary.today.waterLiters <= 0}
                className="h-8 px-3 rounded-lg border border-[#E4DCEB] bg-[#FAF8F5] text-xs font-medium text-[#675A72] hover:text-[#30243D] disabled:opacity-40 cursor-pointer"
              >
                -250 ml
              </button>
              <button
                type="button"
                onClick={() =>
                  updateToday(
                    (e) => ({ ...e, waterLiters: 0 }),
                    'Reset today’s water intake to 0 L.',
                  )
                }
                disabled={summary.today.waterLiters <= 0}
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium text-[#675A72] hover:text-[#30243D] disabled:opacity-40 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset today</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-[10px] border border-[#E4DCEB] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#30243D]">
                Weekly Hydration (L)
              </h2>
              <span className="text-xs text-[#675A72]">
                Goal: {waterGoal} L/day
              </span>
            </div>
            {!hasWaterHistory ? (
              <div className="h-56 flex items-center justify-center text-sm text-[#675A72] border border-dashed border-[#E4DCEB] rounded-lg px-4 text-center">
                No hydration entries in the last 7 days. Use +250 ml or +500 ml to log today.
              </div>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={waterChartData}
                    margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#E4DCEB"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="day"
                      stroke="#675A72"
                      fontSize={12}
                      tickLine={false}
                    />
                    <YAxis
                      stroke="#675A72"
                      fontSize={12}
                      tickLine={false}
                      domain={[0, waterYMax]}
                      unit=" L"
                    />
                    <Tooltip
                      formatter={(val: unknown) =>
                        typeof val === 'number'
                          ? [`${val} L`, 'Water']
                          : ['No entry', 'Water']
                      }
                    />
                    <ReferenceLine
                      y={waterGoal}
                      stroke="#C8B8D8"
                      strokeDasharray="4 4"
                    />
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

      {activeTab === 'sleep' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleSaveSleep}
            className="lg:col-span-5 bg-white rounded-[10px] border border-[#E4DCEB] p-5 space-y-5"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-medium text-[#675A72]">
                  Today&apos;s Sleep
                </span>
                <div className="text-[26px] font-semibold text-[#30243D] tabular-nums mt-0.5">
                  {summary.today.sleepHours > 0
                    ? `${summary.today.sleepHours} hrs`
                    : 'Not logged'}
                </div>
                <p className="text-xs text-[#675A72] mt-0.5">
                  7-day avg:{' '}
                  {summary.averageSleep7d > 0
                    ? `${summary.averageSleep7d} hrs`
                    : 'No history yet'}
                </p>
              </div>
              <span className="text-xs font-medium px-2.5 py-1 rounded-md bg-[#F5F0FA] border border-[#D8BBFF] text-[#503080]">
                Goal: 7+ hrs
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-medium text-[#30243D]">
                <label htmlFor="sleep-hours-range">Hours Slept</label>
                <span className="text-[#65449F] font-semibold tabular-nums">
                  {sleepInput} hrs
                </span>
              </div>
              <input
                id="sleep-hours-range"
                type="range"
                min={3}
                max={12}
                step={0.5}
                value={sleepInput}
                onChange={(e) => setSleepInput(parseFloat(e.target.value))}
                className="w-full accent-[#7654B5]"
              />
              <div className="grid grid-cols-4 gap-2 pt-1">
                {[6, 7, 8, 9].map((hrs) => (
                  <button
                    key={hrs}
                    type="button"
                    onClick={() => setSleepInput(hrs)}
                    className={`h-9 rounded-lg border text-xs font-medium cursor-pointer ${sleepInput === hrs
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
              <span className="block text-xs font-medium text-[#30243D]">
                Sleep Quality
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(['Restful', 'Fair', 'Disrupted'] as const).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setSleepQualityInput(q)}
                    className={`h-9 rounded-lg border text-xs font-medium cursor-pointer ${sleepQualityInput === q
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
              className="w-full h-10 rounded-lg bg-[#7654B5] hover:bg-[#65449F] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Save Sleep Log
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-[10px] border border-[#E4DCEB] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#30243D]">
                Weekly Sleep (hrs)
              </h2>
              <span className="text-xs text-[#675A72]">Target: 7 hrs/night</span>
            </div>
            {!hasSleepHistory ? (
              <div className="h-56 flex items-center justify-center text-sm text-[#675A72] border border-dashed border-[#E4DCEB] rounded-lg px-4 text-center">
                No sleep entries logged in the last 7 days.
              </div>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={sleepChartData}
                    margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#E4DCEB"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="day"
                      stroke="#675A72"
                      fontSize={12}
                      tickLine={false}
                    />
                    <YAxis
                      stroke="#675A72"
                      fontSize={12}
                      tickLine={false}
                      domain={[0, 12]}
                      unit="h"
                    />
                    <Tooltip
                      formatter={(val: unknown) =>
                        typeof val === 'number'
                          ? [`${val} hrs`, 'Sleep']
                          : ['No entry', 'Sleep']
                      }
                    />
                    <ReferenceLine
                      y={7}
                      stroke="#C8B8D8"
                      strokeDasharray="4 4"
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

      {activeTab === 'exercise' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 bg-white rounded-[10px] border border-[#E4DCEB] p-5 space-y-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-medium text-[#675A72]">
                  Today&apos;s Activity
                </span>
                <div className="text-[26px] font-semibold text-[#30243D] tabular-nums mt-0.5">
                  {summary.today.steps.toLocaleString()} steps
                </div>
                <p className="text-xs text-[#675A72] mt-0.5">
                  Goal: {stepGoal.toLocaleString()} steps
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-[#F5F0FA] border border-[#D8BBFF] text-[#503080] tabular-nums">
                {stepsBarPct}%
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleAddSteps(1000)}
                className="h-10 rounded-lg border border-[#D8BBFF] bg-[#F5F0FA] text-xs font-semibold text-[#503080] hover:bg-[#EDE4FA] transition-colors cursor-pointer"
              >
                +1,000 steps
              </button>
              <button
                type="button"
                onClick={() => handleAddSteps(2500)}
                className="h-10 rounded-lg bg-[#7654B5] text-white text-xs font-semibold hover:bg-[#65449F] transition-colors cursor-pointer"
              >
                +2,500 steps
              </button>
            </div>

            <form onSubmit={handleSaveSteps} className="space-y-1.5">
              <label
                htmlFor="steps-total-input"
                className="block text-xs font-medium text-[#30243D]"
              >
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
                  className="flex-1 h-10 px-3 rounded-lg border border-[#E4DCEB] bg-white text-sm text-[#30243D] focus:outline-none focus:border-[#7654B5]"
                />
                <button
                  type="submit"
                  className="h-10 px-4 rounded-lg bg-[#7654B5] hover:bg-[#65449F] text-white text-xs font-semibold cursor-pointer"
                >
                  Save
                </button>
              </div>
            </form>

            <div className="space-y-2 pt-3 border-t border-[#E4DCEB]">
              <div className="text-xs font-medium text-[#30243D]">
                Movement Sessions
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_ACTIVITIES.map((act) => {
                  const active = summary.today.activities.includes(act);
                  return (
                    <button
                      key={act}
                      type="button"
                      onClick={() => toggleActivity(act)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${active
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

          <div className="lg:col-span-7 bg-white rounded-[10px] border border-[#E4DCEB] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#30243D]">
                Weekly Steps
              </h2>
              <span className="text-xs text-[#675A72]">
                Goal: {stepGoal.toLocaleString()} steps/day
              </span>
            </div>
            {!hasActivityHistory ? (
              <div className="h-56 flex items-center justify-center text-sm text-[#675A72] border border-dashed border-[#E4DCEB] rounded-lg px-4 text-center">
                No activity logged in the last 7 days.
              </div>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={activityChartData}
                    margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#E4DCEB"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="day"
                      stroke="#675A72"
                      fontSize={12}
                      tickLine={false}
                    />
                    <YAxis stroke="#675A72" fontSize={12} tickLine={false} />
                    <Tooltip
                      formatter={(val: unknown) =>
                        typeof val === 'number'
                          ? [`${val.toLocaleString()} steps`, 'Activity']
                          : ['No entry', 'Activity']
                      }
                    />
                    <ReferenceLine
                      y={stepGoal}
                      stroke="#C8B8D8"
                      strokeDasharray="4 4"
                    />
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

      {activeTab === 'weight' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleSaveWeight}
            className="lg:col-span-5 bg-white rounded-[10px] border border-[#E4DCEB] p-5 space-y-4"
          >
            <div>
              <span className="text-xs font-medium text-[#675A72]">
                Current Weight
              </span>
              <div className="text-[28px] font-semibold text-[#30243D] tabular-nums mt-0.5">
                {summary.latestWeightKg
                  ? `${summary.latestWeightKg} kg`
                  : 'Not logged'}
              </div>
              <p className="text-xs text-[#675A72] mt-0.5">
                {summary.weightDeltaKg !== null
                  ? `Change vs previous: ${summary.weightDeltaKg > 0 ? '+' : ''}${summary.weightDeltaKg} kg`
                  : 'Save your weight in kg to track changes.'}
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="weight-kg-input"
                className="block text-xs font-medium text-[#30243D]"
              >
                Today&apos;s Weight (kg)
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
                  className="flex-1 h-10 px-3 rounded-lg border border-[#E4DCEB] bg-white text-sm text-[#30243D] focus:outline-none focus:border-[#7654B5]"
                />
                <button
                  type="submit"
                  className="h-10 px-4 rounded-lg bg-[#7654B5] hover:bg-[#65449F] text-white text-sm font-semibold cursor-pointer"
                >
                  Save
                </button>
              </div>
            </div>
          </form>

          <div className="lg:col-span-7 bg-white rounded-[10px] border border-[#E4DCEB] p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#30243D]">
              Weight Trend (kg)
            </h2>
            {!hasWeightHistory ? (
              <div className="h-56 flex items-center justify-center text-sm text-[#675A72] border border-dashed border-[#E4DCEB] rounded-lg px-4 text-center">
                No weight entries recorded in the last 7 days.
              </div>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={weightChartData}
                    margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#E4DCEB"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="day"
                      stroke="#675A72"
                      fontSize={12}
                      tickLine={false}
                    />
                    <YAxis
                      stroke="#675A72"
                      fontSize={12}
                      tickLine={false}
                      domain={['auto', 'auto']}
                      unit=" kg"
                    />
                    <Tooltip
                      formatter={(val: unknown) =>
                        typeof val === 'number'
                          ? [`${val} kg`, 'Weight']
                          : ['No entry', 'Weight']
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

      {activeTab === 'mood' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 bg-white rounded-[10px] border border-[#E4DCEB] p-5 space-y-4">
            <div>
              <span className="text-xs font-medium text-[#675A72]">
                Today&apos;s Mood
              </span>
              <div className="text-[22px] font-semibold text-[#30243D] mt-0.5">
                {summary.today.mood || 'How are you feeling today?'}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="mood-note-input"
                className="block text-xs font-medium text-[#30243D]"
              >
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
                    onClick={() => handleSelectMood(mood)}
                    className={`h-10 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${selected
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

          <div className="lg:col-span-7 bg-white rounded-[10px] border border-[#E4DCEB] p-5 space-y-4">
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
