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

interface HabitsPageProps {
  setScreen: (screen: AppScreen) => void;
  activeTab?: HabitTabId;
  onSelectTab?: (tab: HabitTabId) => void;
  userProfile?: UserProfile;
  assessmentData?: AssessmentData;
  riskResult?: RiskPredictionResult;
  setProfile?: React.Dispatch<React.SetStateAction<UserProfile>>;
}

type HabitId = Exclude<HabitTabId, 'plan'>;

interface HabitTheme {
  title: string;
  subtitle: string;
  iconBg: string;
  iconText: string;
  progressFill: string;
  progressTrack: string;
  buttonBg: string;
  buttonHover: string;
  badgeBg: string;
  badgeText: string;
  borderHover: string;
  chartStroke: string;
  chartFill: string;
}

const HABIT_THEMES: Record<HabitId, HabitTheme> = {
  water: {
    title: 'Water',
    subtitle: 'Track daily hydration at your own pace.',
    iconBg: 'bg-[#EFF6FF]',
    iconText: 'text-[#2563EB]',
    progressFill: 'bg-[#3B82F6]',
    progressTrack: 'bg-[#EFF6FF]',
    buttonBg: 'bg-[#2563EB]',
    buttonHover: 'hover:bg-[#1D4ED8]',
    badgeBg: 'bg-[#EFF6FF]',
    badgeText: 'text-[#1E40AF]',
    borderHover: 'hover:border-[#93C5FD]',
    chartStroke: '#2563EB',
    chartFill: '#EFF6FF',
  },
  sleep: {
    title: 'Sleep',
    subtitle: 'Log rest duration and sleep quality.',
    iconBg: 'bg-[#F5F0FA]',
    iconText: 'text-[#7654B5]',
    progressFill: 'bg-[#7654B5]',
    progressTrack: 'bg-[#F5F0FA]',
    buttonBg: 'bg-[#7654B5]',
    buttonHover: 'hover:bg-[#65449F]',
    badgeBg: 'bg-[#F5F0FA]',
    badgeText: 'text-[#503080]',
    borderHover: 'hover:border-[#C8B8D8]',
    chartStroke: '#7654B5',
    chartFill: '#F5F0FA',
  },
  exercise: {
    title: 'Activity',
    subtitle: 'Record daily steps and movement sessions.',
    iconBg: 'bg-[#F0FDFA]',
    iconText: 'text-[#0D9488]',
    progressFill: 'bg-[#14B8A6]',
    progressTrack: 'bg-[#F0FDFA]',
    buttonBg: 'bg-[#0D9488]',
    buttonHover: 'hover:bg-[#0F766E]',
    badgeBg: 'bg-[#F0FDFA]',
    badgeText: 'text-[#115E59]',
    borderHover: 'hover:border-[#5EEAD4]',
    chartStroke: '#0D9488',
    chartFill: '#F0FDFA',
  },
  weight: {
    title: 'Weight',
    subtitle: 'Optional check-in to observe trends over time.',
    iconBg: 'bg-[#EEF2FF]',
    iconText: 'text-[#4F46E5]',
    progressFill: 'bg-[#6366F1]',
    progressTrack: 'bg-[#EEF2FF]',
    buttonBg: 'bg-[#4F46E5]',
    buttonHover: 'hover:bg-[#4338CA]',
    badgeBg: 'bg-[#EEF2FF]',
    badgeText: 'text-[#3730A3]',
    borderHover: 'hover:border-[#A5B4FC]',
    chartStroke: '#4F46E5',
    chartFill: '#EEF2FF',
  },
  mood: {
    title: 'Mood',
    subtitle: 'Check in on how you feel with an optional note.',
    iconBg: 'bg-[#FFFBEB]',
    iconText: 'text-[#D97706]',
    progressFill: 'bg-[#F59E0B]',
    progressTrack: 'bg-[#FFFBEB]',
    buttonBg: 'bg-[#D97706]',
    buttonHover: 'hover:bg-[#B45309]',
    badgeBg: 'bg-[#FFFBEB]',
    badgeText: 'text-[#92400E]',
    borderHover: 'hover:border-[#FCD34D]',
    chartStroke: '#D97706',
    chartFill: '#FFFBEB',
  },
};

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

function renderHabitIcon(id: HabitId, className = 'w-5 h-5') {
  switch (id) {
    case 'water':
      return <Droplets className={className} />;
    case 'sleep':
      return <Moon className={className} />;
    case 'exercise':
      return <Footprints className={className} />;
    case 'weight':
      return <Scale className={className} />;
    case 'mood':
      return <Smile className={className} />;
  }
}

export const HabitsPage: React.FC<HabitsPageProps> = ({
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
  const sleepBarPct = Math.min(
    100,
    Math.round((summary.today.sleepHours / 7) * 100),
  );
  const stepsBarPct = Math.min(
    100,
    Math.round((summary.today.steps / stepGoal) * 100),
  );

  const todayLoggedCount = [
    summary.today.waterLiters > 0,
    summary.today.sleepHours > 0,
    summary.today.steps > 0 || summary.today.activities.length > 0,
    Boolean(summary.today.weightKg),
    summary.today.mood.trim().length > 0,
  ].filter(Boolean).length;

  const cards: {
    id: HabitId;
    value: string;
    supporting: string;
    status: string;
    isLogged: boolean;
    progressPct: number | null;
    spanClass: string;
  }[] = [
    {
      id: 'water',
      value: `${summary.today.waterLiters} L`,
      supporting: `Suggested ${waterGoal} L`,
      status:
        waterAboveGoal > 0
          ? 'Goal met'
          : summary.todayTargets.water
            ? 'On track'
            : summary.today.waterLiters > 0
              ? `${waterRawPct}%`
              : 'Not logged',
      isLogged: summary.today.waterLiters > 0,
      progressPct: waterBarPct,
      spanClass: 'lg:col-span-2',
    },
    {
      id: 'sleep',
      value:
        summary.today.sleepHours > 0
          ? `${summary.today.sleepHours} hrs`
          : 'Not logged',
      supporting:
        summary.today.sleepHours > 0
          ? `${summary.today.sleepQuality} · Target 7+ hrs`
          : 'Target 7+ hrs',
      status: summary.todayTargets.sleep
        ? 'Goal met'
        : summary.today.sleepHours > 0
          ? 'Logged'
          : 'Not logged',
      isLogged: summary.today.sleepHours > 0,
      progressPct: sleepBarPct,
      spanClass: 'lg:col-span-2',
    },
    {
      id: 'exercise',
      value:
        summary.today.steps > 0
          ? `${summary.today.steps.toLocaleString()} steps`
          : 'Not logged',
      supporting: `Suggested ${stepGoal.toLocaleString()} steps`,
      status: summary.todayTargets.activity
        ? 'Goal met'
        : summary.today.steps > 0
          ? `${stepsBarPct}%`
          : 'Not logged',
      isLogged: summary.today.steps > 0 || summary.today.activities.length > 0,
      progressPct: stepsBarPct,
      spanClass: 'lg:col-span-2',
    },
    {
      id: 'weight',
      value: summary.today.weightKg
        ? `${summary.today.weightKg} kg`
        : summary.latestWeightKg
          ? `${summary.latestWeightKg} kg`
          : 'No entry yet',
      supporting: summary.today.weightKg
        ? 'Logged today · Optional'
        : summary.latestWeightKg
          ? 'Latest recorded · Optional'
          : 'Optional check-in',
      status: summary.today.weightKg ? 'Logged' : 'Optional',
      isLogged: Boolean(summary.today.weightKg),
      progressPct: null,
      spanClass: 'lg:col-span-3',
    },
    {
      id: 'mood',
      value: summary.today.mood || 'Not logged',
      supporting: summary.today.moodNote
        ? summary.today.moodNote
        : 'Daily emotional check-in',
      status: summary.todayTargets.mood ? 'Logged' : 'Not logged',
      isLogged: summary.todayTargets.mood,
      progressPct: null,
      spanClass: 'md:col-span-2 lg:col-span-3',
    },
  ];

  return (
    <div className="w-full space-y-5">
      {activeTab === 'plan' && (
        <>
          {/* Compact Header */}
          <header className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-[#30243D]">
              Habit Tracker
            </h1>
            <p className="text-sm text-[#675A72]">
              Check in on water, sleep, activity, weight, and mood.
            </p>
          </header>

          {/* Compact Daily Progress Summary */}
          <section
            aria-label="Daily progress summary"
            className="bg-white rounded-xl border border-[#E4DCEB] p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center"
          >
            <div className="lg:col-span-5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#30243D]">
                  Today&apos;s Check-In
                </span>
                <span className="font-semibold text-[#7654B5] tabular-nums">
                  {todayLoggedCount} of 5 logged
                </span>
              </div>
              <div
                className="w-full h-2 rounded-full bg-[#F5F0FA] overflow-hidden"
                role="progressbar"
                aria-valuenow={todayLoggedCount}
                aria-valuemin={0}
                aria-valuemax={5}
                aria-label="Habits logged today"
              >
                <div
                  className="h-full rounded-full bg-[#7654B5] transition-all duration-300"
                  style={{
                    width: `${Math.round((todayLoggedCount / 5) * 100)}%`,
                  }}
                />
              </div>
              <p className="text-xs text-[#675A72]">
                {summary.isTodayComplete
                  ? 'Daily streak earned for today.'
                  : 'Log 3 or more habits to continue your streak.'}
              </p>
            </div>

            <div className="lg:col-span-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#F5F0FA] text-[#7654B5] flex items-center justify-center shrink-0">
                <Flame className="w-4 h-4" />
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

            <div className="lg:col-span-4 grid grid-cols-7 gap-1.5">
              {summary.last7Days.map((day) => (
                <div
                  key={day.dateKey}
                  className="flex flex-col items-center gap-1"
                >
                  <div
                    title={`${day.dateKey}: ${
                      day.isComplete
                        ? 'Streak day'
                        : day.hasAnyLog
                          ? 'Partial check-in'
                          : 'No entry'
                    }`}
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-medium ${
                      day.isComplete
                        ? 'bg-[#7654B5] text-white'
                        : day.hasAnyLog
                          ? 'bg-[#EDE4FA] text-[#503080]'
                          : 'bg-[#FAF8F5] text-[#8E8299] border border-[#E4DCEB]'
                    }`}
                  >
                    {day.isComplete ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : day.hasAnyLog ? (
                      '·'
                    ) : (
                      ''
                    )}
                  </div>
                  <span
                    className={`text-[10px] ${
                      day.isToday
                        ? 'font-semibold text-[#30243D]'
                        : 'text-[#675A72]'
                    }`}
                  >
                    {day.dayLabel}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Balanced 5-Card Grid: 3 equal cards on row 1, 2 balanced cards on row 2 */}
          <section
            aria-label="Daily habits"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4"
          >
            {cards.map((card) => {
              const theme = HABIT_THEMES[card.id];
              const isSelected = lastSelectedHabit === card.id;
              return (
                <div
                  key={card.id}
                  className={`${card.spanClass} bg-white rounded-xl border p-5 flex flex-col justify-between gap-4 transition-all duration-150 ${
                    isSelected
                      ? 'border-[#7654B5] ring-1 ring-[#7654B5]/20'
                      : `border-[#E4DCEB] ${theme.borderHover}`
                  }`}
                >
                  <div className="space-y-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${theme.iconBg} ${theme.iconText}`}
                        >
                          {renderHabitIcon(card.id)}
                        </div>
                        <div className="min-w-0">
                          <h2 className="text-base font-semibold text-[#30243D]">
                            {theme.title}
                          </h2>
                          <p className="text-xs text-[#675A72] truncate">
                            {card.supporting}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full shrink-0 ${
                          card.isLogged
                            ? `${theme.badgeBg} ${theme.badgeText}`
                            : 'bg-[#FAF8F5] text-[#675A72]'
                        }`}
                      >
                        {card.status}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="text-2xl font-semibold tracking-tight text-[#30243D] tabular-nums">
                        {card.value}
                      </div>
                      {card.progressPct !== null ? (
                        <div
                          className={`w-full h-1.5 rounded-full overflow-hidden ${theme.progressTrack}`}
                          role="progressbar"
                          aria-valuenow={card.progressPct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${theme.title} progress`}
                        >
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${theme.progressFill}`}
                            style={{ width: `${card.progressPct}%` }}
                          />
                        </div>
                      ) : (
                        <div className="h-1.5" aria-hidden="true" />
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-[#675A72]">
                      {isSelected ? 'Last opened' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => selectTab(card.id)}
                      className={`h-9 px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        card.isLogged
                          ? 'bg-[#FAF8F5] text-[#30243D] border border-[#E4DCEB] hover:bg-[#F5F0FA]'
                          : `${theme.buttonBg} ${theme.buttonHover} text-white`
                      }`}
                    >
                      <span>{card.isLogged ? 'Update' : 'Log'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        </>
      )}

      {/* INDIVIDUAL LOGGING HEADER */}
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
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${HABIT_THEMES[activeTab].iconBg} ${HABIT_THEMES[activeTab].iconText}`}
                >
                  {renderHabitIcon(activeTab)}
                </div>
                <div>
                  <h1 className="text-xl font-semibold text-[#30243D] leading-tight">
                    {HABIT_THEMES[activeTab].title}
                  </h1>
                  <p className="text-xs text-[#675A72]">
                    {HABIT_THEMES[activeTab].subtitle}
                  </p>
                </div>
              </div>
            </div>

            <nav
              aria-label="Switch habit"
              className="flex flex-wrap gap-1 bg-white p-1 rounded-xl border border-[#E4DCEB] self-start sm:self-center"
            >
              {(['water', 'sleep', 'exercise', 'weight', 'mood'] as HabitId[]).map(
                (id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => selectTab(id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      activeTab === id
                        ? `${HABIT_THEMES[id].buttonBg} text-white`
                        : 'text-[#675A72] hover:bg-[#FAF8F5] hover:text-[#30243D]'
                    }`}
                  >
                    {HABIT_THEMES[id].title}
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

      {/* WATER LOGGING */}
      {activeTab === 'water' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 bg-white rounded-xl border border-[#E4DCEB] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-[#2563EB]">
                  Today&apos;s Hydration
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-semibold text-[#30243D] tabular-nums leading-none">
                    {summary.today.waterLiters} L
                  </span>
                  <span className="text-sm text-[#675A72] tabular-nums">
                    / {waterGoal} L suggested
                  </span>
                </div>
              </div>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1E40AF] tabular-nums">
                {waterRawPct}%
              </span>
            </div>

            <div className="space-y-1.5">
              <div
                className="w-full h-2.5 rounded-full bg-[#EFF6FF] overflow-hidden"
                role="progressbar"
                aria-valuenow={summary.today.waterLiters}
                aria-valuemin={0}
                aria-valuemax={waterGoal}
                aria-label="Daily water intake progress"
              >
                <div
                  className="h-full rounded-full bg-[#3B82F6] transition-all duration-300"
                  style={{ width: `${waterBarPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-[#675A72]">
                <span>
                  {waterAboveGoal > 0
                    ? `Goal met (+${waterAboveGoal} L above target)`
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
                className="h-10 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] text-[#1E40AF] font-semibold text-sm hover:bg-[#DBEAFE] transition-colors cursor-pointer"
              >
                +250 ml
              </button>
              <button
                type="button"
                onClick={() => adjustWater(0.5)}
                className="h-10 rounded-lg bg-[#2563EB] text-white font-semibold text-sm hover:bg-[#1D4ED8] transition-colors cursor-pointer"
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

          <div className="lg:col-span-7 bg-white rounded-xl border border-[#E4DCEB] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#30243D]">
                Weekly History (L)
              </h2>
              <span className="text-xs text-[#675A72]">
                Suggested: {waterGoal} L/day
              </span>
            </div>
            {!hasWaterHistory ? (
              <div className="h-52 flex items-center justify-center text-sm text-[#675A72] border border-dashed border-[#E4DCEB] rounded-lg px-4 text-center">
                No hydration entries in the last 7 days.
              </div>
            ) : (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={waterChartData}
                    margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#F0EAF5" vertical={false} />
                    <XAxis dataKey="day" stroke="#675A72" fontSize={12} tickLine={false} />
                    <YAxis stroke="#675A72" fontSize={12} tickLine={false} domain={[0, waterYMax]} unit=" L" />
                    <Tooltip
                      formatter={(val: unknown) =>
                        typeof val === 'number' ? [`${val} L`, 'Water'] : ['No entry', 'Water']
                      }
                    />
                    <ReferenceLine y={waterGoal} stroke="#93C5FD" strokeDasharray="4 4" />
                    <Area
                      type="linear"
                      dataKey="waterLiters"
                      stroke="#2563EB"
                      strokeWidth={2}
                      fill="#EFF6FF"
                      connectNulls={false}
                      dot={{ r: 4, fill: '#2563EB' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SLEEP LOGGING */}
      {activeTab === 'sleep' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleSaveSleep}
            className="lg:col-span-5 bg-white rounded-xl border border-[#E4DCEB] p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-semibold text-[#7654B5]">
                  Today&apos;s Sleep
                </span>
                <div className="text-3xl font-semibold text-[#30243D] tabular-nums mt-0.5">
                  {summary.today.sleepHours > 0 ? `${summary.today.sleepHours} hrs` : 'Not logged'}
                </div>
                <p className="text-xs text-[#675A72] mt-0.5">
                  7-day avg: {summary.averageSleep7d > 0 ? `${summary.averageSleep7d} hrs` : 'No history yet'}
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#F5F0FA] text-[#503080]">
                Target: 7+ hrs
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-medium text-[#30243D]">
                <label htmlFor="sleep-hours-range">Hours Slept</label>
                <span className="text-[#7654B5] font-semibold tabular-nums">{sleepInput} hrs</span>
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
                    className={`h-9 rounded-lg border text-xs font-medium cursor-pointer ${
                      sleepInput === hrs
                        ? 'border-[#7654B5] bg-[#F5F0FA] text-[#503080]'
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
                    onClick={() => setSleepQualityInput(q)}
                    className={`h-9 rounded-lg border text-xs font-medium cursor-pointer ${
                      sleepQualityInput === q
                        ? 'border-[#7654B5] bg-[#F5F0FA] text-[#503080]'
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

          <div className="lg:col-span-7 bg-white rounded-xl border border-[#E4DCEB] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#30243D]">Weekly History (hrs)</h2>
              <span className="text-xs text-[#675A72]">Target: 7 hrs/night</span>
            </div>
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
                    <ReferenceLine y={7} stroke="#D8BBFF" strokeDasharray="4 4" />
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

      {/* ACTIVITY LOGGING */}
      {activeTab === 'exercise' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 bg-white rounded-xl border border-[#E4DCEB] p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-semibold text-[#0D9488]">
                  Today&apos;s Activity
                </span>
                <div className="text-3xl font-semibold text-[#30243D] tabular-nums mt-0.5">
                  {summary.today.steps.toLocaleString()} steps
                </div>
                <p className="text-xs text-[#675A72] mt-0.5">
                  Suggested: {stepGoal.toLocaleString()} steps
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#F0FDFA] text-[#115E59] tabular-nums">
                {stepsBarPct}%
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleAddSteps(1000)}
                className="h-10 rounded-lg border border-[#99F6E4] bg-[#F0FDFA] text-xs font-semibold text-[#115E59] hover:bg-[#CCFBF1] transition-colors cursor-pointer"
              >
                +1,000 steps
              </button>
              <button
                type="button"
                onClick={() => handleAddSteps(2500)}
                className="h-10 rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E] transition-colors cursor-pointer"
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
                  className="flex-1 h-10 px-3 rounded-lg border border-[#E4DCEB] bg-white text-sm text-[#30243D] focus:outline-none focus:border-[#0D9488]"
                />
                <button
                  type="submit"
                  className="h-10 px-4 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold cursor-pointer"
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
                      onClick={() => toggleActivity(act)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                        active
                          ? 'bg-[#F0FDFA] border-[#0D9488] text-[#115E59]'
                          : 'bg-[#FAF8F5] border-[#E4DCEB] text-[#675A72] hover:border-[#99F6E4]'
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
                  className="flex-1 h-9 px-3 rounded-lg border border-[#E4DCEB] bg-white text-xs text-[#30243D] focus:outline-none focus:border-[#0D9488]"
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
              <h2 className="text-sm font-semibold text-[#30243D]">Weekly History (steps)</h2>
              <span className="text-xs text-[#675A72]">Suggested: {stepGoal.toLocaleString()} steps/day</span>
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
                    <ReferenceLine y={stepGoal} stroke="#99F6E4" strokeDasharray="4 4" />
                    <Area
                      type="linear"
                      dataKey="steps"
                      stroke="#0D9488"
                      strokeWidth={2}
                      fill="#F0FDFA"
                      connectNulls={false}
                      dot={{ r: 4, fill: '#0D9488' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {/* WEIGHT LOGGING */}
      {activeTab === 'weight' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleSaveWeight}
            className="lg:col-span-5 bg-white rounded-xl border border-[#E4DCEB] p-5 space-y-4"
          >
            <div>
              <span className="text-xs font-semibold text-[#4F46E5]">
                Weight Check-In (Optional)
              </span>
              <div className="text-3xl font-semibold text-[#30243D] tabular-nums mt-0.5">
                {summary.latestWeightKg ? `${summary.latestWeightKg} kg` : 'No entry yet'}
              </div>
              <p className="text-xs text-[#675A72] mt-0.5">
                {summary.weightDeltaKg !== null
                  ? `Change vs previous: ${summary.weightDeltaKg > 0 ? '+' : ''}${summary.weightDeltaKg} kg`
                  : 'Log whenever you want to track a check-in.'}
              </p>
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
                  className="flex-1 h-10 px-3 rounded-lg border border-[#E4DCEB] bg-white text-sm text-[#30243D] focus:outline-none focus:border-[#4F46E5]"
                />
                <button
                  type="submit"
                  className="h-10 px-4 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold cursor-pointer"
                >
                  Save
                </button>
              </div>
            </div>
          </form>

          <div className="lg:col-span-7 bg-white rounded-xl border border-[#E4DCEB] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#30243D]">Weekly History (kg)</h2>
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
                      stroke="#4F46E5"
                      strokeWidth={2}
                      connectNulls={true}
                      dot={{ r: 4, fill: '#4F46E5' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MOOD LOGGING */}
      {activeTab === 'mood' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 bg-white rounded-xl border border-[#E4DCEB] p-5 space-y-4">
            <div>
              <span className="text-xs font-semibold text-[#D97706]">Today&apos;s Mood</span>
              <div className="text-2xl font-semibold text-[#30243D] mt-0.5">
                {summary.today.mood || 'How are you feeling today?'}
              </div>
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
                className="w-full h-10 px-3 rounded-lg border border-[#E4DCEB] bg-white text-sm text-[#30243D] focus:outline-none focus:border-[#D97706]"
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
                    className={`h-10 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#D97706] bg-[#FFFBEB] text-[#92400E]'
                        : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#FCD34D] hover:text-[#30243D]'
                    }`}
                  >
                    {mood}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-xl border border-[#E4DCEB] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#30243D]">Weekly History</h2>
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
