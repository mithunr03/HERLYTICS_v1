import React, { useState } from 'react';
import { AppScreen, UserProfile, RiskPredictionResult } from '../types';
import { DOMAIN_STYLES, getRiskVisualTone } from '../utils/domainTheme';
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

  const [rituals, setRituals] = useState([
    {
      title: 'Morning hydration: 1 glass of warm water',
      category: 'Hydration',
      done: true,
    },
    {
      title: 'Flaxseed & pumpkin seed support (1 tbsp)',
      category: 'Nutrition',
      done: true,
    },
    {
      title: '20-minute restorative walk or mobility',
      category: 'Movement',
      done: false,
    },
    {
      title: 'Screen wind-down 30 minutes before sleep',
      category: 'Rest',
      done: false,
    },
  ]);

  const toggleRitual = (index: number) => {
    setRituals((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, done: !item.done } : item,
      ),
    );
  };

  const completedRitualsCount = rituals.filter((r) => r.done).length;
  const riskTone = getRiskVisualTone(riskResult, hasCompletedAssessment);

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
      <div className="max-w-[1320px] mx-auto space-y-6">
        {/* 1. HEADER BAR */}
        <section
          aria-label="Dashboard Header"
          className="bg-white rounded-xl border border-[#E9E1E3] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-semibold tracking-tight text-[#292329]">
                Good morning, {firstName}
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium border ${
                  hasCompletedAssessment
                    ? 'bg-[#F7E9EE] text-[#6F2D45] border-[#E9E1E3]'
                    : 'bg-[#FAF8F6] text-[#6E6269] border-[#E9E1E3]'
                }`}
              >
                {hasCompletedAssessment ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#8B3A56]" />
                    <span>Baseline Active</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-3.5 h-3.5 text-[#8B3A56]" />
                    <span>Assessment Pending</span>
                  </>
                )}
              </span>
            </div>
            <p className="text-sm text-[#6E6269]">
              {hasCompletedAssessment
                ? 'Your wellness rhythm and screening indicators are synced with your latest assessment.'
                : 'Complete your 20-question screening to establish your wellness and risk baseline.'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => setScreen('assessment')}
              className={`px-4 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                hasCompletedAssessment
                  ? 'bg-[#FAF8F6] border border-[#E9E1E3] text-[#292329] hover:bg-[#F7E9EE]'
                  : 'bg-[#8B3A56] text-white hover:bg-[#6F2D45]'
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
              <h2 className="text-xl font-semibold text-[#262124] tracking-tight">
                Establish your clinical screening baseline
              </h2>
              <p className="text-sm text-[#635B60] leading-relaxed max-w-2xl">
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
          className="grid grid-cols-1 lg:grid-cols-12 gap-6"
        >
          {/* Left 8 Cols: Two Distinct Scores Side-by-Side */}
          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Score 1: Wellness Score (Calm Sage) */}
            <div className="bg-white rounded-xl border border-[#E8E2DE] p-6 flex flex-col justify-between space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className={`text-[11px] font-semibold uppercase tracking-wider ${DOMAIN_STYLES.wellness.text}`}>
                    Wellness Score
                  </span>
                  <p className="text-xs text-[#635B60] mt-0.5">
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
                    <span className="text-4xl font-semibold tracking-tight text-[#262124] tabular-nums">
                      {userProfile.wellnessScore}
                    </span>
                    <span className="text-sm font-medium text-[#635B60]">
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
                      className="h-full bg-[#3B8470] rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(0, userProfile.wellnessScore))}%`,
                      }}
                    />
                  </div>
                  <p className="text-xs font-medium text-[#635B60]">
                    Derived from your latest completed assessment
                  </p>
                </div>
              ) : (
                <div className="space-y-2 py-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-semibold text-[#6D9B8E] tabular-nums">
                      --
                    </span>
                    <span className="text-sm text-[#635B60]">/ 100</span>
                  </div>
                  <p className="text-xs text-[#635B60]">
                    Pending — complete your assessment to calculate your
                    wellness score.
                  </p>
                </div>
              )}

              <div className="pt-3 border-t border-[#E8E2DE] flex items-center justify-between text-xs">
                <span className="text-[#635B60]">Supportive wellbeing index</span>
                <button
                  onClick={() => setScreen('lifestyle')}
                  className={`font-semibold ${DOMAIN_STYLES.wellness.iconText} hover:underline cursor-pointer`}
                >
                  Habits &amp; vitality →
                </button>
              </div>
            </div>

            {/* Score 2: Risk Screening Score (Amber / Restrained Red based on actual category) */}
            <div className="bg-white rounded-xl border border-[#E8E2DE] p-6 flex flex-col justify-between space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className={`text-[11px] font-semibold uppercase tracking-wider ${riskTone.accentText}`}>
                    Risk Screening Score
                  </span>
                  <p className="text-xs text-[#635B60] mt-0.5">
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
                      <span className="text-4xl font-semibold tracking-tight text-[#262124] tabular-nums">
                        {riskResult.scorePercentage}
                      </span>
                      <span className="text-sm font-medium text-[#635B60]">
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

                  <p className="text-xs text-[#635B60]">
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
                  <p className="text-xs text-[#635B60]">
                    Complete your assessment to view your clinical screening
                    breakdown.
                  </p>
                </div>
              )}

              <div className="pt-3 border-t border-[#E8E2DE] flex items-center justify-between text-xs">
                <span className="text-[#635B60]">Non-diagnostic screening</span>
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
          <div className="lg:col-span-4 bg-white rounded-xl border border-[#E8E2DE] p-6 flex flex-col justify-between space-y-5">
            <h2 className="text-sm font-semibold text-[#262124]">
              Cycle &amp; Daily Tracking
            </h2>

            <div className="space-y-3">
              <button
                onClick={() => setScreen('cycle')}
                className={`w-full p-4 rounded-lg ${DOMAIN_STYLES.cycle.softBg} border ${DOMAIN_STYLES.cycle.border} hover:border-[#B84A6A] text-left transition-colors flex items-center justify-between gap-3 cursor-pointer`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Calendar className={`w-4 h-4 ${DOMAIN_STYLES.cycle.iconText} shrink-0`} />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#262124]">
                      Cycle Tracker
                    </div>
                    <div className="text-[11px] text-[#635B60] truncate">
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
                    <div className="text-xs font-semibold text-[#262124]">
                      Daily Hydration &amp; Sleep
                    </div>
                    <div className="text-[11px] text-[#635B60] truncate">
                      1.8 L / 2.5 L target · View vitality logs
                    </div>
                  </div>
                </div>
                <ArrowRight className={`w-4 h-4 ${DOMAIN_STYLES.hydration.mutedIconText} shrink-0`} />
              </button>
            </div>

            <div className="pt-3 border-t border-[#E8E2DE] text-[11px] text-[#635B60]">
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
            <div className="bg-white rounded-xl border border-[#E8E2DE] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-[#262124]">
                    Clinical &amp; Lifestyle Context
                  </h2>
                  <p className="text-xs text-[#635B60]">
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
                <div className="p-4 rounded-lg bg-[#FAF8F6] border border-[#E8E2DE] space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#262124]">
                    <Moon className={`w-4 h-4 ${DOMAIN_STYLES.education.iconText}`} />
                    <span>Sleep &amp; Circadian Rhythm</span>
                  </div>
                  <p className="text-xs text-[#635B60] leading-relaxed">
                    {hasCompletedAssessment
                      ? riskResult.lifestyleWellnessOverview?.sleepSummary ||
                        'Aim for 7.5–8.5 hours of consistent sleep to support morning insulin sensitivity.'
                      : 'Consistent nightly sleep supports cortisol regulation and cycle regularity.'}
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-[#FAF8F6] border border-[#E8E2DE] space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#262124]">
                    <Utensils className={`w-4 h-4 ${DOMAIN_STYLES.nutrition.iconText}`} />
                    <span>Hormone-Supportive Nutrition</span>
                  </div>
                  <p className="text-xs text-[#635B60] leading-relaxed">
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
            <div className="bg-white rounded-xl border border-[#E8E2DE] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-[#262124]">
                    Today&apos;s Daily Rituals
                  </h2>
                  <p className="text-xs text-[#635B60]">
                    Sustainable daily habits
                  </p>
                </div>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-md border ${DOMAIN_STYLES.wellness.softBg} ${DOMAIN_STYLES.wellness.text} ${DOMAIN_STYLES.wellness.border}`}>
                  {completedRitualsCount} of {rituals.length} Done
                </span>
              </div>

              <div className="divide-y divide-[#E8E2DE] border border-[#E8E2DE] rounded-lg overflow-hidden">
                {rituals.map((item, i) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => toggleRitual(i)}
                    className="w-full px-4 py-3 bg-white hover:bg-[#FAF8F6] text-xs flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${
                          item.done ? DOMAIN_STYLES.wellness.iconText : 'text-[#A8BEB7]'
                        }`}
                      />
                      <span
                        className={
                          item.done
                            ? 'line-through text-[#635B60]'
                            : 'text-[#262124] font-medium'
                        }
                      >
                        {item.title}
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-[#635B60] bg-[#FAF8F6] px-2 py-0.5 rounded border border-[#E8E2DE] shrink-0">
                      {item.category}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right 5 Cols: Quick Actions & Tools (Domain-coded) */}
          <div className="lg:col-span-5 bg-white rounded-xl border border-[#E8E2DE] p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-[#262124]">
                Companion Tools
              </h2>
              <p className="text-xs text-[#635B60]">
                Jump directly to nutrition, food, and educational resources
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                onClick={() => setScreen('nutrition')}
                className={`w-full p-4 rounded-lg border ${DOMAIN_STYLES.nutrition.border} ${DOMAIN_STYLES.nutrition.softBg} hover:border-[#B4691E] text-left transition-colors flex items-center justify-between gap-3 cursor-pointer`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Utensils className={`w-4 h-4 ${DOMAIN_STYLES.nutrition.iconText} shrink-0`} />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#262124]">
                      Personalized Diet Planner
                    </div>
                    <div className="text-[11px] text-[#635B60] truncate">
                      Low-glycemic meal structure &amp; grocery list
                    </div>
                  </div>
                </div>
                <ArrowRight className={`w-4 h-4 ${DOMAIN_STYLES.nutrition.mutedIconText} shrink-0`} />
              </button>

              <button
                onClick={() => setScreen('recipes')}
                className={`w-full p-4 rounded-lg border ${DOMAIN_STYLES.nutrition.border} ${DOMAIN_STYLES.nutrition.softBg} hover:border-[#B4691E] text-left transition-colors flex items-center justify-between gap-3 cursor-pointer`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Compass className={`w-4 h-4 ${DOMAIN_STYLES.nutrition.iconText} shrink-0`} />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#262124]">
                      Recipe &amp; Indian Food Library
                    </div>
                    <div className="text-[11px] text-[#635B60] truncate">
                      Curated PCOS recipes &amp; 753 calibrated foods
                    </div>
                  </div>
                </div>
                <ArrowRight className={`w-4 h-4 ${DOMAIN_STYLES.nutrition.mutedIconText} shrink-0`} />
              </button>

              <button
                onClick={() => setScreen('education')}
                className={`w-full p-4 rounded-lg border ${DOMAIN_STYLES.education.border} ${DOMAIN_STYLES.education.softBg} hover:border-[#5E4B8B] text-left transition-colors flex items-center justify-between gap-3 cursor-pointer`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <BookOpen className={`w-4 h-4 ${DOMAIN_STYLES.education.iconText} shrink-0`} />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#262124]">
                      Educational Evidence Hub
                    </div>
                    <div className="text-[11px] text-[#635B60] truncate">
                      Evidence-based guides on PCOS &amp; cycle science
                    </div>
                  </div>
                </div>
                <ArrowRight className={`w-4 h-4 ${DOMAIN_STYLES.education.mutedIconText} shrink-0`} />
              </button>
            </div>

            <div className="pt-3 border-t border-[#E8E2DE] text-[11px] text-[#635B60]">
              All scores and recommendations remain non-diagnostic and private to
              your account.
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
