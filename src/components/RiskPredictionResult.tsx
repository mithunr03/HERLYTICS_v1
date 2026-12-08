import React, { useState } from 'react';
import {
  AppScreen,
  AssessmentData,
  RiskPredictionResult as RiskResultType,
  UserProfile,
} from '../types';
import { MANDATORY_ASSESSMENT_DISCLAIMER } from '../data/assessmentLogic';
import { DOMAIN_STYLES, getRiskVisualTone } from '../utils/domainTheme';
import {
  ShieldCheck,
  Sparkles,
  Utensils,
  Calendar,
  ArrowRight,
  RotateCcw,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  FileText,
  Activity,
  Heart,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Moon,
  Info,
  Clock,
  Check,
  Stethoscope,
} from 'lucide-react';

interface RiskPredictionResultProps {
  riskResult: RiskResultType;
  assessmentData?: AssessmentData;
  userProfile?: UserProfile;
  setScreen: (screen: AppScreen) => void;
}

function resolveBmi(
  assessmentData?: AssessmentData,
  userProfile?: UserProfile
): number | null {
  if (assessmentData?.bmi && assessmentData.bmi > 0) {
    return parseFloat(assessmentData.bmi.toFixed(1));
  }
  const h =
    (assessmentData?.heightCm && assessmentData.heightCm > 0
      ? assessmentData.heightCm
      : userProfile?.heightCm) || 0;
  const w =
    (assessmentData?.weightKg && assessmentData.weightKg > 0
      ? assessmentData.weightKg
      : userProfile?.weightKg) || 0;
  if (h > 0 && w > 0) {
    const m = h / 100;
    return parseFloat((w / (m * m)).toFixed(1));
  }
  return null;
}

export const RiskPredictionResult: React.FC<RiskPredictionResultProps> = ({
  riskResult,
  assessmentData,
  userProfile,
  setScreen,
}) => {
  const [showFindings, setShowFindings] = useState(false);
  const [showMethodologyAudit, setShowMethodologyAudit] = useState(false);
  const [showExtendedGuidance, setShowExtendedGuidance] = useState(false);

  const {
    numericScreeningScore = riskResult.scorePercentage ?? 0,
    screeningCategory,
    categoryTitle,
    categorySubtitle,
    summary,
    keyFactors = [],
    timestamp,
    lastUpdatedTimestamp = timestamp,
    scoreBreakdown,
    scoringMethodology,
    reportedAnswersSummary,
    factorsToDiscuss,
    lifestyleWellnessOverview,
    featureConnections,
    screeningSummary,
    disclaimer = MANDATORY_ASSESSMENT_DISCLAIMER,
  } = riskResult;

  const bmi = resolveBmi(assessmentData, userProfile);
  const isObeseBmi = bmi !== null && bmi >= 30;
  const isHigherBmi = bmi !== null && bmi >= 25 && bmi < 30;
  const isUnderweightBmi = bmi !== null && bmi < 18.5;

  const isElevatedScreening =
    screeningCategory === 'clinical_evaluation_recommended' ||
    screeningCategory === 'discuss_with_doctor' ||
    numericScreeningScore >= 30;
  const isLowerOrRoutine =
    !isElevatedScreening && screeningCategory !== 'established_diagnosis';

  const allergiesConfirmed = Boolean(userProfile?.dietaryPreferencesConfirmed);
  const riskTone = getRiskVisualTone(riskResult, true);

  const getStatusBadge = () => {
    switch (screeningCategory) {
      case 'established_diagnosis':
        return {
          bg: riskTone.badgeBg,
          border: riskTone.badgeBorder,
          text: riskTone.badgeText,
          title: 'Established PCOS Diagnosis — Active Care',
          plainMeaning:
            'You indicated a prior PCOS diagnosis. Use these tools to track symptoms, cycles, and supportive nutrition alongside your care team.',
          icon: ShieldCheck,
        };
      case 'clinical_evaluation_recommended':
        return {
          bg: riskTone.badgeBg,
          border: riskTone.badgeBorder,
          text: riskTone.badgeText,
          title: 'Clinical Consultation Recommended',
          plainMeaning:
            'Your responses show several patterns commonly evaluated for PCOS. Sharing this summary with a qualified clinician is recommended.',
          icon: AlertCircle,
        };
      case 'discuss_with_doctor':
        return {
          bg: riskTone.badgeBg,
          border: riskTone.badgeBorder,
          text: riskTone.badgeText,
          title: 'Discussion with Healthcare Provider Advised',
          plainMeaning:
            'Some of your reported patterns warrant a routine conversation with a doctor or gynecologist for clarity.',
          icon: AlertCircle,
        };
      default:
        return {
          bg: riskTone.badgeBg,
          border: riskTone.badgeBorder,
          text: riskTone.badgeText,
          title: 'Lower / Routine Screening Range',
          plainMeaning:
            'Your reported responses show fewer hallmark PCOS screening indicators at this time. Continue routine wellness monitoring.',
          icon: CheckCircle2,
        };
    }
  };

  const status = getStatusBadge();
  const StatusIcon = status.icon;

  const getBmiLabel = () => {
    if (bmi === null) return 'Not recorded';
    if (isObeseBmi) return 'Obese BMI range (≥ 30.0)';
    if (isHigherBmi) return 'Higher BMI range (25.0–29.9)';
    if (isUnderweightBmi) return 'Lower BMI range (< 18.5)';
    return 'Standard BMI range (18.5–24.9)';
  };

  const getBmiContextNote = () => {
    if (bmi === null) {
      return 'Height and weight were not recorded. Add them in your profile or assessment to see BMI context.';
    }
    if (isObeseBmi) {
      return 'BMI is a general body-size ratio and does not diagnose a medical condition or imply weight loss is required. Supportive, balanced nutrition can help sustain steady energy and metabolic comfort independently of your PCOS screening score.';
    }
    if (isUnderweightBmi) {
      return 'A lower BMI can sometimes affect menstrual regularity. Gentle, adequate nourishment is important—avoid restrictive diets and consult a clinician if cycles are irregular.';
    }
    return 'BMI is presented separately from your PCOS screening score as general metabolic context and is never a standalone diagnosis.';
  };

  // Contextual next steps driven by screening category + BMI context
  const nextSteps = (() => {
    const nutritionStep = {
      id: 'nutrition',
      title: isLowerOrRoutine && isObeseBmi
        ? 'Explore Supportive Nutrition & Diet Planning'
        : 'Personalized Nutrition & Meal Planning',
      description: isLowerOrRoutine && isObeseBmi
        ? 'Prioritize nourishing, low-glycemic Indian meals tailored to steady energy and metabolic comfort—without restrictive weight-loss rules.'
        : 'Discover balanced Indian meal plans tailored to your energy needs and hormone comfort.',
      cta: allergiesConfirmed ? 'Open Diet Planner' : 'Set Allergies & Open Diet Plan',
      icon: Utensils,
      accent: 'primary' as const,
      action: () => setScreen('nutrition'),
    };

    const educationStep = {
      id: 'education',
      title: 'Evidence-Informed Education Hub',
      description: isElevatedScreening
        ? 'Read clear guides on Rotterdam criteria, hormone testing, and preparing for a clinical visit.'
        : 'Learn about cycle phases, insulin sensitivity, and everyday hormone literacy.',
      cta: 'Browse Articles',
      icon: BookOpen,
      accent: 'secondary' as const,
      action: () => setScreen('education'),
    };

    const cycleStep = {
      id: 'cycle',
      title: 'Track Your Menstrual Cycle',
      description: 'Log period dates, flow, and symptoms to spot patterns over time.',
      cta: 'Open Cycle Tracker',
      icon: Calendar,
      accent: 'secondary' as const,
      action: () => setScreen('cycle'),
    };

    const clinicianStep = {
      id: 'clinician',
      title: 'Discuss Screening with a Healthcare Professional',
      description:
        'Review the tailored questions below and bring your symptom timeline to a general practitioner, gynecologist, or endocrinologist.',
      cta: 'View Discussion Questions',
      icon: Stethoscope,
      accent: 'primary' as const,
      action: () => {
        setShowExtendedGuidance(true);
      },
    };

    if (isLowerOrRoutine && isObeseBmi) {
      return [nutritionStep, cycleStep, educationStep];
    }
    if (isElevatedScreening) {
      return [clinicianStep, educationStep, nutritionStep];
    }
    return [cycleStep, nutritionStep, educationStep];
  })();

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 lg:py-8 bg-[#FAF8F6]">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* TOP HEADER */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#E9E1E3]">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F7E9EE] border border-[#E9E1E3] text-xs font-semibold text-[#6F2D45]">
              <Sparkles className="w-3.5 h-3.5 text-[#8B3A56]" />
              <span>2023 International Guideline Framework · {timestamp}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#292329]">
              Wellness Screening Summary
            </h1>
            <p className="text-sm text-[#6E6269] max-w-2xl leading-relaxed">
              A clear overview of your screening indicator, separate BMI context, and recommended next steps.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setScreen('assessment')}
              className="px-4 py-2 rounded-xl border border-[#E9E1E3] bg-[#FAF8F6] hover:bg-[#F4EFF1] text-xs font-semibold text-[#292329] flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#8B3A56]" />
              <span>Update Answers</span>
            </button>
            <button
              type="button"
              onClick={() => setScreen('dashboard')}
              className="px-4 py-2 rounded-xl bg-[#8B3A56] hover:bg-[#6F2D45] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <span>Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* VISIBLE NON-DIAGNOSTIC NOTICE */}
        <div className="p-4 rounded-2xl bg-[#F7E9EE] border border-[#E9E1E3] flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#8B3A56] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#292329]">
              Non-Diagnostic Educational Screening
            </div>
            <p className="text-xs text-[#6E6269] leading-relaxed">
              {disclaimer}
            </p>
          </div>
        </div>

        {/* CONCISE SUMMARY: SCREENING RESULT + SEPARATE BMI CONTEXT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Primary Screening Score Card (7 cols) */}
          <div className="lg:col-span-7 p-6 rounded-2xl bg-white border border-[#E9E1E3] space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <span className="text-[11px] uppercase font-semibold tracking-wider text-[#6E6269]">
                    PCOS Screening Category
                  </span>
                  <h2 className="text-xl font-semibold text-[#292329]">
                    {categoryTitle || status.title}
                  </h2>
                  {categorySubtitle && (
                    <p className="text-xs text-[#6E6269]">{categorySubtitle}</p>
                  )}
                </div>

                <div
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${status.bg} ${status.border} ${status.text}`}
                >
                  <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{status.title}</span>
                </div>
              </div>

              {/* Plain-language score block */}
              <div className="p-4 rounded-xl bg-[#FAF8F6] border border-[#E9E1E3] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className={`text-[11px] font-semibold uppercase tracking-wider ${riskTone.accentText}`}>
                    Risk Screening Score (0–100)
                  </span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl sm:text-4xl font-bold text-[#292329] tabular-nums">
                      {numericScreeningScore}
                    </span>
                    <span className="text-xs font-semibold text-[#6E6269]">
                      / 100
                    </span>
                  </div>
                  <p className="text-xs text-[#6E6269] leading-relaxed max-w-md">
                    {status.plainMeaning}
                  </p>
                </div>

                <div className="w-full sm:w-44 space-y-1.5 shrink-0">
                  <div className="flex justify-between text-[10px] font-semibold text-[#6E6269]">
                    <span>Routine</span>
                    <span>Discuss</span>
                    <span>Consult</span>
                  </div>
                  <div className={`h-2 w-full ${riskTone.badgeBg} border ${riskTone.badgeBorder} rounded-full overflow-hidden`}>
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${riskTone.barColor}`}
                      style={{
                        width: `${Math.min(100, Math.max(8, numericScreeningScore))}%`,
                      }}
                    />
                  </div>
                  <p className="text-[10px] text-[#6E6269]">
                    Indicator reflects guideline symptom alignment, not a medical probability or diagnosis.
                  </p>
                </div>
              </div>

              <p className="text-sm text-[#292329] leading-relaxed">
                {summary}
              </p>
            </div>

            <div className="pt-3 border-t border-[#E9E1E3] flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E6269]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#8B3A56]" />
                <span>Saved: {lastUpdatedTimestamp}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[#6F2D45] font-medium">
                <Check className="w-3.5 h-3.5" />
                <span>Synced with your responses</span>
              </span>
            </div>
          </div>

          {/* Separate BMI Context Card (5 cols) */}
          <div className="lg:col-span-5 p-6 rounded-2xl bg-white border border-[#E9E1E3] space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase font-semibold tracking-wider text-[#6E6269]">
                  Separate Health Context
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#F2ECF7] text-[#6F2D45] border border-[#E9E1E3]">
                  Independent of PCOS Score
                </span>
              </div>

              <div className="space-y-1">
                <h2 className="text-xl font-semibold text-[#292329]">
                  BMI Context:{' '}
                  <span className="tabular-nums">
                    {bmi !== null ? `${bmi} kg/m²` : 'Not recorded'}
                  </span>
                </h2>
                <p className="text-xs font-semibold text-[#8B3A56]">
                  {getBmiLabel()}
                </p>
              </div>

              <p className="text-xs text-[#6E6269] leading-relaxed">
                {getBmiContextNote()}
              </p>

              {isLowerOrRoutine && isObeseBmi && (
                <div className="p-3.5 rounded-xl bg-[#F7E9EE] border border-[#E9E1E3] text-xs text-[#292329] leading-relaxed">
                  <strong>Why nutrition is prioritized here:</strong> Even when your PCOS screening score is in a lower or routine range, supportive low-glycemic nutrition can help steady energy and metabolic wellbeing.
                </div>
              )}
            </div>

            {!allergiesConfirmed && (
              <div className="p-3 rounded-xl bg-[#FAF8F6] border border-[#E9E1E3] text-[11px] text-[#6E6269] flex items-start gap-2">
                <Info className="w-4 h-4 text-[#8B3A56] shrink-0 mt-0.5" />
                <span>
                  Before viewing food or diet recommendations, you will be asked to confirm any food allergies or dietary restrictions.
                </span>
              </div>
            )}
          </div>
        </div>

        {/* PROMINENT CONTEXTUAL NEXT STEPS */}
        <section aria-label="Recommended Next Steps" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#292329]">
              Recommended Next Steps
            </h2>
            <span className="text-xs text-[#6E6269]">
              Tailored to your screening category and health context
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {nextSteps.map((step) => {
              const Icon = step.icon;
              const isPrimary = step.accent === 'primary';
              return (
                <div
                  key={step.id}
                  className={`p-5 rounded-2xl bg-white border flex flex-col justify-between gap-4 ${
                    isPrimary ? 'border-[#8B3A56]' : 'border-[#E9E1E3]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="w-9 h-9 rounded-xl bg-[#F7E9EE] text-[#8B3A56] flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-semibold text-[#292329]">
                      {step.title}
                    </h3>
                    <p className="text-xs text-[#6E6269] leading-relaxed">
                      {step.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={step.action}
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      isPrimary
                        ? 'bg-[#8B3A56] hover:bg-[#6F2D45] text-white'
                        : 'bg-[#FAF8F6] hover:bg-[#F7E9EE] text-[#292329] border border-[#E9E1E3]'
                    }`}
                  >
                    <span>{step.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* PROGRESSIVE DISCLOSURE: EXPANDABLE DETAIL SECTIONS */}
        <section aria-label="Detailed Breakdown and Guidance" className="space-y-3">
          {/* Expandable 1: Reported Answers & Contributing Factors */}
          <div className="rounded-2xl bg-white border border-[#E9E1E3] overflow-hidden">
            <button
              type="button"
              aria-expanded={showFindings}
              onClick={() => setShowFindings(!showFindings)}
              className="w-full p-5 flex items-center justify-between text-left hover:bg-[#FAF8F6] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <FileText className="w-4 h-4 text-[#8B3A56] shrink-0" />
                <div>
                  <div className="text-sm font-semibold text-[#292329]">
                    Reported Answers &amp; Contributing Factors
                  </div>
                  <div className="text-xs text-[#6E6269]">
                    Cycle history, androgen observations, metabolic context, and key factors
                  </div>
                </div>
              </div>
              {showFindings ? (
                <ChevronUp className="w-4 h-4 text-[#6E6269] shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#6E6269] shrink-0" />
              )}
            </button>

            {showFindings && (
              <div className="p-5 pt-0 border-t border-[#E9E1E3] space-y-4">
                {keyFactors.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-4">
                    {keyFactors.map((factor, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1 rounded-xl bg-[#FAF8F6] text-xs font-medium text-[#6E6269] border border-[#E9E1E3]"
                      >
                        {factor}
                      </span>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div className="p-4 rounded-xl bg-[#FAF8F6] border border-[#E9E1E3] space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#292329]">
                      <Calendar className="w-4 h-4 text-[#8B3A56]" />
                      <span>Menstrual Cycle Patterns</span>
                    </div>
                    <p className="text-xs text-[#6E6269] leading-relaxed">
                      {reportedAnswersSummary?.cyclePatternSummary ||
                        screeningSummary?.cyclePatternStatus}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#FAF8F6] border border-[#E9E1E3] space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#292329]">
                      <Activity className="w-4 h-4 text-[#8B3A56]" />
                      <span>Physical Androgen Observations</span>
                    </div>
                    <p className="text-xs text-[#6E6269] leading-relaxed">
                      {reportedAnswersSummary?.androgenSymptomsSummary ||
                        screeningSummary?.androgenStatus}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#FAF8F6] border border-[#E9E1E3] space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#292329]">
                      <Heart className="w-4 h-4 text-[#8B3A56]" />
                      <span>Metabolic Health Context &amp; BMI</span>
                    </div>
                    <div className="space-y-1 text-xs text-[#6E6269] leading-relaxed">
                      {reportedAnswersSummary?.bmiSummary && (
                        <p>{reportedAnswersSummary.bmiSummary}</p>
                      )}
                      <p>
                        {reportedAnswersSummary?.medicalMetabolicSummary ||
                          screeningSummary?.metabolicStatus}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-[#FAF8F6] border border-[#E9E1E3] space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#292329]">
                      <Sparkles className="w-4 h-4 text-[#8B3A56]" />
                      <span>Developmental &amp; Age Nuances</span>
                    </div>
                    <p className="text-xs text-[#6E6269] leading-relaxed">
                      {reportedAnswersSummary?.ageAndMenarche}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Expandable 2: Scoring Methodology & Domain Breakdown */}
          {scoreBreakdown && (
            <div className="rounded-2xl bg-white border border-[#E9E1E3] overflow-hidden">
              <button
                type="button"
                aria-expanded={showMethodologyAudit}
                onClick={() => setShowMethodologyAudit(!showMethodologyAudit)}
                className="w-full p-5 flex items-center justify-between text-left hover:bg-[#FAF8F6] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Info className="w-4 h-4 text-[#8B3A56] shrink-0" />
                  <div>
                    <div className="text-sm font-semibold text-[#292329]">
                      Scoring Methodology &amp; Domain Breakdown (0–100 Scale)
                    </div>
                    <div className="text-xs text-[#6E6269]">
                      How ovulatory, androgen, and metabolic points were weighted
                    </div>
                  </div>
                </div>
                {showMethodologyAudit ? (
                  <ChevronUp className="w-4 h-4 text-[#6E6269] shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#6E6269] shrink-0" />
                )}
              </button>

              {showMethodologyAudit && (
                <div className="p-5 pt-4 border-t border-[#E9E1E3] space-y-4 text-xs text-[#6E6269]">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-xl bg-[#FAF8F6] border border-[#E9E1E3] space-y-1.5">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-[#292329]">
                          1. Ovulatory Criteria
                        </span>
                        <span className="font-bold text-[#8B3A56]">
                          {scoreBreakdown.ovulatory.score} /{' '}
                          {scoreBreakdown.ovulatory.maxScore} pts
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed">
                        {scoreBreakdown.ovulatory.rationale}
                      </p>
                      {scoreBreakdown.ovulatory.contributingFactors.length > 0 && (
                        <div className="text-[11px] font-medium pt-1 border-t border-[#E9E1E3]">
                          {scoreBreakdown.ovulatory.contributingFactors.join('; ')}
                        </div>
                      )}
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#FAF8F6] border border-[#E9E1E3] space-y-1.5">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-[#292329]">
                          2. Androgen Signs
                        </span>
                        <span className="font-bold text-[#8B3A56]">
                          {scoreBreakdown.androgen.score} /{' '}
                          {scoreBreakdown.androgen.maxScore} pts
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed">
                        {scoreBreakdown.androgen.rationale}
                      </p>
                      {scoreBreakdown.androgen.contributingFactors.length > 0 && (
                        <div className="text-[11px] font-medium pt-1 border-t border-[#E9E1E3]">
                          {scoreBreakdown.androgen.contributingFactors.join('; ')}
                        </div>
                      )}
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#FAF8F6] border border-[#E9E1E3] space-y-1.5">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-[#292329]">
                          3. Metabolic Context
                        </span>
                        <span className="font-bold text-[#8B3A56]">
                          {scoreBreakdown.metabolic.score} /{' '}
                          {scoreBreakdown.metabolic.maxScore} pts
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed">
                        {scoreBreakdown.metabolic.rationale}
                      </p>
                      {scoreBreakdown.metabolic.contributingFactors.length > 0 && (
                        <div className="text-[11px] font-medium pt-1 border-t border-[#E9E1E3]">
                          {scoreBreakdown.metabolic.contributingFactors.join('; ')}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className={`p-3 rounded-xl ${DOMAIN_STYLES.wellness.softBg} border ${DOMAIN_STYLES.wellness.border} text-[11px] ${DOMAIN_STYLES.wellness.text} flex items-start gap-2`}>
                    <CheckCircle2 className={`w-4 h-4 ${DOMAIN_STYLES.wellness.iconText} shrink-0 mt-0.5`} />
                    <div>
                      <strong>Lifestyle &amp; Habits (0 Points): </strong>
                      Sleep quality, perceived stress, exercise, and food choices are evaluated strictly for supportive wellness guidance and receive 0 points in the PCOS screening score.
                    </div>
                  </div>

                  {scoringMethodology?.missingDataNote && (
                    <div className="text-[11px]">
                      <strong>Data Handling: </strong>
                      {scoringMethodology.missingDataNote}
                    </div>
                  )}

                  {scoringMethodology?.confounderNotes &&
                    scoringMethodology.confounderNotes.length > 0 && (
                      <div className="p-3 rounded-xl bg-[#F7E9EE] border border-[#E9E1E3] text-[11px] text-[#8B3A56] space-y-1">
                        <span className="font-semibold">
                          Detected Clinical Confounders:
                        </span>
                        <ul className="list-disc list-inside space-y-0.5">
                          {scoringMethodology.confounderNotes.map((c, i) => (
                            <li key={i}>{c}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                </div>
              )}
            </div>
          )}

          {/* Expandable 3: Extended Guidance, Lifestyle Overview & Doctor Questions */}
          <div className="rounded-2xl bg-white border border-[#E9E1E3] overflow-hidden">
            <button
              type="button"
              aria-expanded={showExtendedGuidance}
              onClick={() => setShowExtendedGuidance(!showExtendedGuidance)}
              className="w-full p-5 flex items-center justify-between text-left hover:bg-[#FAF8F6] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <MessageSquare className="w-4 h-4 text-[#8B3A56] shrink-0" />
                <div>
                  <div className="text-sm font-semibold text-[#292329]">
                    Extended Recommendations &amp; Questions for Your Doctor
                  </div>
                  <div className="text-xs text-[#6E6269]">
                    Clinical discussion prompts, standard diagnostic tests, and lifestyle overview
                  </div>
                </div>
              </div>
              {showExtendedGuidance ? (
                <ChevronUp className="w-4 h-4 text-[#6E6269] shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#6E6269] shrink-0" />
              )}
            </button>

            {showExtendedGuidance && (
              <div className="p-5 pt-4 border-t border-[#E9E1E3] space-y-5">
                {/* Factors to discuss */}
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6E6269]">
                    Factors to Discuss with a Healthcare Professional
                  </h3>
                  {factorsToDiscuss && factorsToDiscuss.length > 0 ? (
                    <div className="space-y-3">
                      {factorsToDiscuss.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-4 rounded-xl bg-[#FAF8F6] border border-[#E9E1E3] space-y-2"
                        >
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8B3A56]">
                            {item.category}
                          </span>
                          <p className="text-xs text-[#6E6269] leading-relaxed">
                            {item.observation}
                          </p>
                          <div className="pt-2 border-t border-[#E9E1E3] space-y-1">
                            <span className="text-[11px] font-semibold text-[#292329]">
                              Suggested Questions:
                            </span>
                            <ul className="space-y-1">
                              {item.suggestedQuestions.map((q, qIdx) => (
                                <li
                                  key={qIdx}
                                  className="text-xs text-[#6E6269] flex items-start gap-2"
                                >
                                  <span className="text-[#8B3A56] font-bold">·</span>
                                  <span>{q}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#6E6269]">
                      Continue routine annual preventative gynecological and wellness visits.
                    </p>
                  )}
                </div>

                {/* Standard diagnostics */}
                <div className="p-4 rounded-xl bg-[#FAF8F6] border border-[#E9E1E3] space-y-2.5">
                  <span className="text-xs font-semibold text-[#292329]">
                    Standard Clinical Diagnostics Demystified
                  </span>
                  <p className="text-xs text-[#6E6269] leading-relaxed">
                    Per the 2023 International Guideline, a formal diagnosis of PCOS requires in-person clinical assessment and at least 2 of 3 Rotterdam criteria after excluding thyroid or prolactin conditions:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#6E6269]">
                    <div className="p-2.5 rounded-xl bg-white border border-[#E9E1E3]">
                      <strong>Biochemical Hormone Panel: </strong> Total &amp; Free Testosterone, DHEAS, and LH/FSH ratio.
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-[#E9E1E3]">
                      <strong>Metabolic Assays: </strong> Fasting plasma glucose, HbA1c, and fasting lipid panel.
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-[#E9E1E3]">
                      <strong>Exclusion Assays: </strong> Serum TSH (thyroid) and prolactin to rule out mimicking disorders.
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-[#E9E1E3]">
                      <strong>Pelvic Ultrasound: </strong> Evaluates ovarian antral follicle count (not recommended in adolescents &lt;8 yrs post-menarche).
                    </div>
                  </div>
                </div>

                {/* Lifestyle & Wellness Overview */}
                {lifestyleWellnessOverview && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6E6269]">
                        Lifestyle &amp; Wellness Overview
                      </h3>
                      <span className="text-[11px] font-semibold text-[#6F2D45] bg-[#F7E9EE] px-2.5 py-0.5 rounded-full border border-[#E9E1E3]">
                        Zero Weight in PCOS Score
                      </span>
                    </div>
                    <p className="text-xs text-[#6E6269]">
                      {lifestyleWellnessOverview.distinctionNote}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-xl bg-[#FAF8F6] border border-[#E9E1E3] space-y-1">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#292329]">
                          <Moon className="w-4 h-4 text-[#8E6EA8]" />
                          <span>Sleep &amp; Circadian Rhythm</span>
                        </div>
                        <p className="text-xs text-[#6E6269]">
                          {lifestyleWellnessOverview.sleepSummary}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#FAF8F6] border border-[#E9E1E3] space-y-1">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#292329]">
                          <Activity className="w-4 h-4 text-[#8B3A56]" />
                          <span>Physical Activity &amp; Movement</span>
                        </div>
                        <p className="text-xs text-[#6E6269]">
                          {lifestyleWellnessOverview.activitySummary}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#FAF8F6] border border-[#E9E1E3] space-y-1">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#292329]">
                          <Utensils className="w-4 h-4 text-[#8B3A56]" />
                          <span>Nutrition &amp; Eating Pattern</span>
                        </div>
                        <p className="text-xs text-[#6E6269]">
                          {lifestyleWellnessOverview.nutritionSummary}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#FAF8F6] border border-[#E9E1E3] space-y-1">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#292329]">
                          <Sparkles className="w-4 h-4 text-[#8B3A56]" />
                          <span>Stress Regulation</span>
                        </div>
                        <p className="text-xs text-[#6E6269]">
                          {lifestyleWellnessOverview.stressSummary}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {featureConnections && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setScreen('recipes')}
                      className="px-3.5 py-2 rounded-xl bg-[#FAF8F6] border border-[#E9E1E3] text-xs font-semibold text-[#292329] hover:border-[#8B3A56] cursor-pointer"
                    >
                      Explore Recipes
                    </button>
                    <button
                      type="button"
                      onClick={() => setScreen('food_finder')}
                      className="px-3.5 py-2 rounded-xl bg-[#FAF8F6] border border-[#E9E1E3] text-xs font-semibold text-[#292329] hover:border-[#8B3A56] cursor-pointer"
                    >
                      Open Food Finder
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
