import React, { useState, useEffect } from 'react';
import { AppScreen, UserProfile, RiskPredictionResult } from '../types';
import { DOMAIN_STYLES, getRiskVisualTone } from '../utils/domainTheme';
import {
  DailyRitualItem,
  RitualCategory,
  loadDailyRituals,
  saveDailyRituals,
  createDefaultRituals,
} from '../utils/dailyRituals';
import { computeHabitSummary, loadHabitStore } from '../utils/habitTracker';
import {
  Calendar,
  Droplets,
  Utensils,
  BookOpen,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldCheck,
  Moon,
  Compass,
  HeartPulse,
  ClipboardCheck,
  Plus,
  X,
} from 'lucide-react';

interface DashboardProps {
  userProfile: UserProfile;
  riskResult: RiskPredictionResult;
  setScreen: (screen: AppScreen) => void;
  setProfile?: React.Dispatch<React.SetStateAction<UserProfile>>;
}

export const Dashboard: React.FC<DashboardProps> = ({
  userProfile,
  riskResult,
  setScreen,
}) => {
  const firstName = userProfile.name?.trim().split(' ')[0] || 'there';
  const hasCompletedAssessment = Boolean(userProfile.hasCompletedAssessment);

  const [rituals, setRituals] = useState<DailyRitualItem[]>(() =>
    loadDailyRituals(userProfile.email),
  );
  const [showAddRitual, setShowAddRitual] = useState(false);
  const [newRitualTitle, setNewRitualTitle] = useState('');
  const [newRitualCategory, setNewRitualCategory] =
    useState<RitualCategory>('Hydration');

  useEffect(() => {
    setRituals(loadDailyRituals(userProfile.email));
  }, [userProfile.email]);

  const updateRituals = (
    updater: (prev: DailyRitualItem[]) => DailyRitualItem[],
  ) => {
    setRituals((prev) => {
      const next = updater(prev);
      saveDailyRituals(userProfile.email, next);
      return next;
    });
  };

  const toggleRitual = (index: number) => {
    updateRituals((prev) =>
      prev.map((item, i) => (i === index ? { ...item, done: !item.done } : item)),
    );
  };

  const handleAddRitual = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newRitualTitle.trim();
    if (!title) return;
    updateRituals((prev) => [
      ...prev,
      {
        id: `ritual-${Date.now()}`,
        title,
        category: newRitualCategory,
        done: false,
      },
    ]);
    setNewRitualTitle('');
    setShowAddRitual(false);
  };

  const handleRemoveRitual = (id: string) => {
    updateRituals((prev) => prev.filter((item) => item.id !== id));
  };

  const handleResetRituals = () => {
    const defaults = createDefaultRituals();
    setRituals(defaults);
    saveDailyRituals(userProfile.email, defaults);
  };

  const habitSummary = computeHabitSummary(
    loadHabitStore(userProfile.email),
    undefined,
    {
      heightCm: userProfile.heightCm,
      weightKg: userProfile.weightKg,
    },
  );
  const completedRitualsCount = rituals.filter((r) => r.done).length;
  const riskTone = getRiskVisualTone(riskResult, hasCompletedAssessment);

  return (
    <div className="w-full">
      <div className="w-full space-y-5">
        {/* 1. HEADER BAR */}
        <section
          aria-label="Dashboard Header"
          className="bg-white rounded-[10px] border border-[#E4DCEB] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-semibold tracking-tight text-[#30243D]">
                Good morning, {firstName}
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium border ${hasCompletedAssessment
                  ? 'bg-[#EDE4FA] text-[#65449F] border-[#E4DCEB]'
                  : 'bg-[#FAF8F5] text-[#675A72] border-[#E4DCEB]'
                  }`}
              >
                {hasCompletedAssessment ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#7654B5]" />
                    <span>Baseline Active</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-3.5 h-3.5 text-[#7654B5]" />
                    <span>Assessment Pending</span>
                  </>
                )}
              </span>
            </div>
            <p className="text-sm text-[#675A72]">
              {hasCompletedAssessment
                ? 'Your wellness rhythm and screening indicators are synced with your latest assessment.'
                : 'Complete your 20-question screening to establish your wellness and risk baseline.'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => setScreen('assessment')}
              className={`px-4 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${hasCompletedAssessment
                ? 'bg-[#FAF8F5] border border-[#E4DCEB] text-[#30243D] hover:bg-[#EDE4FA]'
                : 'bg-[#7654B5] text-white hover:bg-[#65449F]'
                }`}
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>
                {hasCompletedAssessment
                  ? 'Retake Assessment'
                  : 'Start Assessment'}
              </span>
            </button>
          </div>
        </section>

        {/* 2. PENDING ASSESSMENT PROMPT (Only when not completed) */}
        {!hasCompletedAssessment && (
          <section
            aria-label="Pending Assessment Guidance"
            className={`${DOMAIN_STYLES.risk.softBg} rounded-xl border ${DOMAIN_STYLES.risk.border} p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center`}
          >
            <div className="lg:col-span-8 space-y-2.5">
              <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${DOMAIN_STYLES.risk.text}`}>
                <Clock className="w-3.5 h-3.5" />
                <span>3–5 Minute Guided Screening</span>
              </div>
              <h2 className="text-xl font-semibold text-[#30243D] tracking-tight">
                Establish your clinical screening baseline
              </h2>
              <p className="text-sm text-[#675A72] leading-relaxed max-w-2xl">
                Answer questions about your cycle patterns, physical signs, and
                medical context. Your scores are computed server-side using the
                2023 International PCOS Guideline framework and remain strictly
                non-diagnostic.
              </p>
            </div>
            <div className="lg:col-span-4 flex lg:justify-end">
              <button
                onClick={() => setScreen('assessment')}
                className={`w-full lg:w-auto px-5 py-3 rounded-lg ${DOMAIN_STYLES.risk.solidBg} ${DOMAIN_STYLES.risk.solidHover} text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer`}
              >
                <span>Begin Wellness Assessment</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}

        {/* 3. PRIMARY SCORES & DAILY CONTEXT (12-Column Desktop Split) */}
        <section
          aria-label="Health Scores and Status"
          className="grid grid-cols-1 lg:grid-cols-12 gap-5"
        >
          {/* Left 8 Cols: Two Distinct Scores Side-by-Side */}
          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Score 1: Wellness Score (Calm Sage) */}
            <div className="bg-white rounded-xl border border-[#E4DCEB] p-6 flex flex-col justify-between space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className={`text-[11px] font-semibold uppercase tracking-wider ${DOMAIN_STYLES.wellness.text}`}>
                    Wellness Score
                  </span>
                  <p className="text-xs text-[#675A72] mt-0.5">
                    Overall daily rhythm &amp; supportive habits
                  </p>
                </div>
                <div className={`w-9 h-9 rounded-lg ${DOMAIN_STYLES.wellness.softBg} border ${DOMAIN_STYLES.wellness.border} ${DOMAIN_STYLES.wellness.iconText} flex items-center justify-center shrink-0`}>
                  <HeartPulse className="w-4 h-4" />
                </div>
              </div>

              {hasCompletedAssessment ? (
                <div className="space-y-3">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-4xl font-semibold tracking-tight text-[#30243D] tabular-nums">
                      {userProfile.wellnessScore}
                    </span>
                    <span className="text-sm font-medium text-[#675A72]">
                      / 100
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Wellness score"
                    aria-valuenow={userProfile.wellnessScore}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className={`w-full h-2 rounded-full ${DOMAIN_STYLES.wellness.softBg} border ${DOMAIN_STYLES.wellness.border} overflow-hidden`}
                  >
                    <div
                      className="h-full bg-[#23645F] rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(0, userProfile.wellnessScore))}%`,
                      }}
                    />
                  </div>
                  <p className="text-xs font-medium text-[#675A72]">
                    {habitSummary.wellnessBonus > 0
                      ? `Includes +${habitSummary.wellnessBonus} habit streak bonus (${habitSummary.currentStreak}d streak)`
                      : 'Derived from your latest completed assessment'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2 py-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-semibold text-[#4C9CB3] tabular-nums">
                      --
                    </span>
                    <span className="text-sm text-[#675A72]">/ 100</span>
                  </div>
                  <p className="text-xs text-[#675A72]">
                    Pending — complete your assessment to calculate your
                    wellness score.
                  </p>
                </div>
              )}

              <div className="pt-3 border-t border-[#E4DCEB] flex items-center justify-between text-xs">
                <span className="text-[#675A72]">Supportive wellbeing index</span>
                <button
                  onClick={() => setScreen('lifestyle')}
                  className={`font-semibold ${DOMAIN_STYLES.wellness.iconText} hover:underline cursor-pointer`}
                >
                  Habits &amp; vitality →
                </button>
              </div>
            </div>

            {/* Score 2: Risk Screening Score (Amber / Restrained Red based on actual category) */}
            <div className="bg-white rounded-xl border border-[#E4DCEB] p-6 flex flex-col justify-between space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className={`text-[11px] font-semibold uppercase tracking-wider ${riskTone.accentText}`}>
                    Risk Screening Score
                  </span>
                  <p className="text-xs text-[#675A72] mt-0.5">
                    2023 Monash guideline symptom indicator
                  </p>
                </div>
                <div className={`w-9 h-9 rounded-lg border ${riskTone.badgeBg} ${riskTone.badgeBorder} ${riskTone.accentText} flex items-center justify-center shrink-0`}>
                  <ShieldCheck className="w-4 h-4" />
                </div>
              </div>

              {hasCompletedAssessment ? (
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between gap-2 flex-wrap">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-4xl font-semibold tracking-tight text-[#30243D] tabular-nums">
                        {riskResult.scorePercentage}
                      </span>
                      <span className="text-sm font-medium text-[#675A72]">
                        / 100
                      </span>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-md text-xs font-semibold border ${riskTone.badgeBg} ${riskTone.badgeText} ${riskTone.badgeBorder}`}>
                      {riskResult.riskCategory}
                    </span>
                  </div>

                  <div
                    role="progressbar"
                    aria-label="Risk screening score"
                    aria-valuenow={riskResult.scorePercentage}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className={`w-full h-2 rounded-full ${riskTone.badgeBg} border ${riskTone.badgeBorder} overflow-hidden`}
                  >
                    <div
                      className={`h-full ${riskTone.barColor} rounded-full transition-all duration-300`}
                      style={{
                        width: `${Math.min(100, Math.max(0, riskResult.scorePercentage))}%`,
                      }}
                    />
                  </div>

                  <p className="text-xs text-[#675A72]">
                    {riskResult.categoryTitle}. Educational indicator only — not
                    a medical diagnosis.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 py-2">
                  <div className="flex items-baseline gap-2">
                    <span className={`text-3xl font-semibold ${riskTone.accentText}`}>
                      Pending
                    </span>
                  </div>
                  <p className="text-xs text-[#675A72]">
                    Complete your assessment to view your clinical screening
                    breakdown.
                  </p>
                </div>
              )}

              <div className="pt-3 border-t border-[#E4DCEB] flex items-center justify-between text-xs">
                <span className="text-[#675A72]">Non-diagnostic screening</span>
                <button
                  onClick={() =>
                    setScreen(
                      hasCompletedAssessment ? 'risk_result' : 'assessment',
                    )
                  }
                  className={`font-semibold ${riskTone.accentText} hover:underline flex items-center gap-1 cursor-pointer`}
                >
                  <span>
                    {hasCompletedAssessment
                      ? 'View Detailed Result'
                      : 'Start Screening'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Right 4 Cols: Cycle (Rose) & Hydration (Blue) Summary */}
          <div className="lg:col-span-4 bg-white rounded-xl border border-[#E4DCEB] p-6 flex flex-col justify-between space-y-5">
            <h2 className="text-sm font-semibold text-[#30243D]">
              Cycle &amp; Daily Tracking
            </h2>

            <div className="space-y-3">
              <button
                onClick={() => setScreen('cycle')}
                className={`w-full p-4 rounded-lg ${DOMAIN_STYLES.cycle.softBg} border ${DOMAIN_STYLES.cycle.border} hover:border-[#833655] text-left transition-colors flex items-center justify-between gap-3 cursor-pointer`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Calendar className={`w-4 h-4 ${DOMAIN_STYLES.cycle.iconText} shrink-0`} />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#30243D]">
                      Cycle Tracker
                    </div>
                    <div className="text-[11px] text-[#675A72] truncate">
                      {userProfile.cycleLength || 29}-day baseline · Log period
                      &amp; symptoms
                    </div>
                  </div>
                </div>
                <ArrowRight className={`w-4 h-4 ${DOMAIN_STYLES.cycle.mutedIconText} shrink-0`} />
              </button>

              <button
                onClick={() => setScreen('lifestyle')}
                className={`w-full p-4 rounded-lg ${DOMAIN_STYLES.hydration.softBg} border ${DOMAIN_STYLES.hydration.border} hover:border-[#2B6CB0] text-left transition-colors flex items-center justify-between gap-3 cursor-pointer`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Droplets className={`w-4 h-4 ${DOMAIN_STYLES.hydration.iconText} shrink-0`} />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#30243D]">
                      Daily Hydration &amp; Sleep
                    </div>
                    <div className="text-[11px] text-[#675A72] truncate">
                      1.8 L / 2.5 L target · View vitality logs
                    </div>
                  </div>
                </div>
                <ArrowRight className={`w-4 h-4 ${DOMAIN_STYLES.hydration.mutedIconText} shrink-0`} />
              </button>
            </div>

            <div className="pt-3 border-t border-[#E4DCEB] text-[11px] text-[#675A72]">
              Consistent cycle and sleep logs improve pattern clarity over time.
            </div>
          </div>
        </section>

        {/* 4. INSIGHTS, DAILY RITUALS & TOOLS (12-Column Desktop Split) */}
        <section
          aria-label="Guidance and Daily Tools"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6"
        >
          {/* Left 7 Cols: Insights & Rituals */}
          <div className="lg:col-span-7 space-y-6">
            {/* Personalized Insights */}
            <div className="bg-white rounded-xl border border-[#E4DCEB] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-[#30243D]">
                    Clinical &amp; Lifestyle Context
                  </h2>
                  <p className="text-xs text-[#675A72]">
                    Supportive habits aligned with your current baseline
                  </p>
                </div>
                <button
                  onClick={() => setScreen('education')}
                  className={`text-xs font-semibold ${DOMAIN_STYLES.education.iconText} hover:underline flex items-center gap-1 cursor-pointer`}
                >
                  <span>Evidence Hub</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-[#FAF8F5] border border-[#E4DCEB] space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#30243D]">
                    <Moon className={`w-4 h-4 ${DOMAIN_STYLES.education.iconText}`} />
                    <span>Sleep &amp; Circadian Rhythm</span>
                  </div>
                  <p className="text-xs text-[#675A72] leading-relaxed">
                    {hasCompletedAssessment
                      ? riskResult.lifestyleWellnessOverview?.sleepSummary ||
                      'Aim for 7.5–8.5 hours of consistent sleep to support morning insulin sensitivity.'
                      : 'Consistent nightly sleep supports cortisol regulation and cycle regularity.'}
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-[#FAF8F5] border border-[#E4DCEB] space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#30243D]">
                    <Utensils className={`w-4 h-4 ${DOMAIN_STYLES.nutrition.iconText}`} />
                    <span>Hormone-Supportive Nutrition</span>
                  </div>
                  <p className="text-xs text-[#675A72] leading-relaxed">
                    {hasCompletedAssessment
                      ? riskResult.lifestyleWellnessOverview
                        ?.nutritionSummary ||
                      'Prioritize low-glycemic complex carbohydrates, fiber, and anti-inflammatory fats.'
                      : 'Balanced meals with protein, fiber, and healthy fats help stabilize post-meal energy.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Today's Daily Rituals (Sage Wellness) */}
            <div className="bg-white rounded-[10px] border border-[#E4DCEB] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-[#30243D]">
                    Today&apos;s Daily Rituals
                  </h2>
                  <p className="text-xs text-[#675A72]">
                    Saved daily per account · resets automatically each day
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-md border ${DOMAIN_STYLES.wellness.softBg} ${DOMAIN_STYLES.wellness.text} ${DOMAIN_STYLES.wellness.border}`}>
                    {completedRitualsCount} of {rituals.length} Done
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAddRitual((prev) => !prev)}
                    className="h-8 px-2.5 rounded-lg border border-[#E4DCEB] bg-white hover:bg-[#FAF8F5] text-xs font-medium text-[#30243D] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#7654B5]" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              {showAddRitual && (
                <form
                  onSubmit={handleAddRitual}
                  className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E4DCEB] flex flex-col sm:flex-row gap-2"
                >
                  <input
                    type="text"
                    value={newRitualTitle}
                    onChange={(e) => setNewRitualTitle(e.target.value)}
                    placeholder="e.g. 10-minute evening stretch"
                    maxLength={80}
                    required
                    className="flex-1 h-9 px-3 rounded-lg border border-[#E4DCEB] bg-white text-xs text-[#30243D] focus:outline-none focus:border-[#7654B5]"
                  />
                  <select
                    value={newRitualCategory}
                    onChange={(e) =>
                      setNewRitualCategory(e.target.value as RitualCategory)
                    }
                    className="h-9 px-2.5 rounded-lg border border-[#E4DCEB] bg-white text-xs text-[#30243D] focus:outline-none focus:border-[#7654B5]"
                  >
                    <option value="Hydration">Hydration</option>
                    <option value="Nutrition">Nutrition</option>
                    <option value="Movement">Movement</option>
                    <option value="Rest">Rest</option>
                  </select>
                  <button
                    type="submit"
                    className="h-9 px-3.5 rounded-lg bg-[#7654B5] hover:bg-[#65449F] text-white text-xs font-semibold cursor-pointer shrink-0"
                  >
                    Save
                  </button>
                </form>
              )}

              {rituals.length === 0 ? (
                <div className="p-4 rounded-lg bg-[#FAF8F5] border border-[#E4DCEB] flex items-center justify-between gap-3 text-xs text-[#675A72]">
                  <span>No rituals listed for today.</span>
                  <button
                    type="button"
                    onClick={handleResetRituals}
                    className="text-[#7654B5] font-semibold hover:underline cursor-pointer"
                  >
                    Restore defaults
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[#E4DCEB] border border-[#E4DCEB] rounded-lg overflow-hidden">
                  {rituals.map((item, i) => (
                    <div
                      key={item.id}
                      className="w-full px-4 py-3 bg-white hover:bg-[#FAF8F5] text-xs flex items-center justify-between gap-3 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => toggleRitual(i)}
                        className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            item.done
                              ? DOMAIN_STYLES.wellness.iconText
                              : 'text-[#C8B8D8]'
                          }`}
                        />
                        <span
                          className={
                            item.done
                              ? 'line-through text-[#675A72]'
                              : 'text-[#30243D] font-medium'
                          }
                        >
                          {item.title}
                        </span>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] font-medium text-[#675A72] bg-[#FAF8F5] px-2 py-0.5 rounded border border-[#E4DCEB]">
                          {item.category}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveRitual(item.id)}
                          aria-label={`Remove ${item.title}`}
                          title="Remove ritual"
                          className="p-1 rounded text-[#675A72] hover:text-[#30243D] hover:bg-[#EDE4FA]/60 transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right 5 Cols: Quick Actions & Tools (Domain-coded) */}
          <div className="lg:col-span-5 bg-white rounded-xl border border-[#E4DCEB] p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-[#30243D]">
                Companion Tools
              </h2>
              <p className="text-xs text-[#675A72]">
                Jump directly to nutrition, food, and educational resources
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                onClick={() => setScreen('nutrition')}
                className={`w-full p-4 rounded-lg border ${DOMAIN_STYLES.nutrition.border} ${DOMAIN_STYLES.nutrition.softBg} hover:border-[#503080] text-left transition-colors flex items-center justify-between gap-3 cursor-pointer`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Utensils className={`w-4 h-4 ${DOMAIN_STYLES.nutrition.iconText} shrink-0`} />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#30243D]">
                      Personalized Diet Planner
                    </div>
                    <div className="text-[11px] text-[#675A72] truncate">
                      Low-glycemic meal structure &amp; grocery list
                    </div>
                  </div>
                </div>
                <ArrowRight className={`w-4 h-4 ${DOMAIN_STYLES.nutrition.mutedIconText} shrink-0`} />
              </button>

              <button
                onClick={() => setScreen('recipes')}
                className={`w-full p-4 rounded-lg border ${DOMAIN_STYLES.nutrition.border} ${DOMAIN_STYLES.nutrition.softBg} hover:border-[#503080] text-left transition-colors flex items-center justify-between gap-3 cursor-pointer`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Compass className={`w-4 h-4 ${DOMAIN_STYLES.nutrition.iconText} shrink-0`} />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#30243D]">
                      Recipe &amp; Indian Food Library
                    </div>
                    <div className="text-[11px] text-[#675A72] truncate">
                      Curated PCOS recipes &amp; 753 calibrated foods
                    </div>
                  </div>
                </div>
                <ArrowRight className={`w-4 h-4 ${DOMAIN_STYLES.nutrition.mutedIconText} shrink-0`} />
              </button>

              <button
                onClick={() => setScreen('education')}
                className={`w-full p-4 rounded-lg border ${DOMAIN_STYLES.education.border} ${DOMAIN_STYLES.education.softBg} hover:border-[#45458B] text-left transition-colors flex items-center justify-between gap-3 cursor-pointer`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <BookOpen className={`w-4 h-4 ${DOMAIN_STYLES.education.iconText} shrink-0`} />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#30243D]">
                      Educational Evidence Hub
                    </div>
                    <div className="text-[11px] text-[#675A72] truncate">
                      Evidence-based guides on PCOS &amp; cycle science
                    </div>
                  </div>
                </div>
                <ArrowRight className={`w-4 h-4 ${DOMAIN_STYLES.education.mutedIconText} shrink-0`} />
              </button>
            </div>

            <div className="pt-3 border-t border-[#E4DCEB] text-[11px] text-[#675A72]">
              All scores and recommendations remain non-diagnostic and private to
              your account.
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
