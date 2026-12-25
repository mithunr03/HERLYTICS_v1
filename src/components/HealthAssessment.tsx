import React, { useState, useEffect, useRef } from 'react';
import { AppScreen, AssessmentData, RiskPredictionResult, UserProfile } from '../types';
import { BrandLogo } from './BrandLogo';
import { ApiError, assessmentApi } from '../lib/api';
import {
  calculateBmiProfile,
  MANDATORY_ASSESSMENT_DISCLAIMER
} from '../data/assessmentLogic';
import {
  ArrowRight,
  ArrowLeft,
  Check,
  AlertCircle,
  Info,
  ShieldCheck,
  RotateCcw,
  BookOpen,
  Edit3
} from 'lucide-react';

interface HealthAssessmentProps {
  assessmentData: AssessmentData;
  setAssessmentData: React.Dispatch<React.SetStateAction<AssessmentData>>;
  setRiskResult: React.Dispatch<React.SetStateAction<RiskPredictionResult>>;
  setProfile?: React.Dispatch<React.SetStateAction<UserProfile>>;
  setScreen: (screen: AppScreen) => void;
}

const DRAFT_STORAGE_KEY = 'herlytics_assessment_user_responses_v3';

export const HealthAssessment: React.FC<HealthAssessmentProps> = ({
  assessmentData,
  setAssessmentData,
  setRiskResult,
  setProfile,
  setScreen,
}) => {
  // Steps:
  // 0: Introduction & Guidelines
  // 1: Area A — Basic Profile & Body Measurements (Q1 - Q5)
  // 2: Area B — Menstrual Patterns (Q6 - Q9)
  // 3: Area C — Relevant Symptoms (Q10 - Q13)
  // 4: Area D — Medical & Family History (Q14 - Q16)
  // 5: Area E — Lifestyle & Wellbeing (Q17 - Q20)
  // 6: Review & Final Submission
  const [currentStep, setCurrentStep] = useState(0);
  const totalSteps = 6;

  // Initialize with blank defaults so NOTHING is autoselected.
  // Always start fresh — never restore a previous draft automatically.
  const [formData, setFormData] = useState<AssessmentData>(() => {
    try {
      localStorage.removeItem('herlytics_assessment_draft_v2');
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
    return {
      age: assessmentData?.age || 0,
      ageGroup: assessmentData?.ageGroup || undefined,
      menarcheAge: assessmentData?.menarcheAge || 0,
      menarcheStatus: assessmentData?.menarcheStatus || undefined,
      yearsSinceMenarche: assessmentData?.yearsSinceMenarche || undefined,
      heightCm: assessmentData?.heightCm || 0,
      weightKg: assessmentData?.weightKg || 0,
      weightChangeRecentMonths: assessmentData?.weightChangeRecentMonths || (undefined as any),
      bmi: assessmentData?.bmi || 0,
      bmiCategory: assessmentData?.bmiCategory || undefined,
      bmiAdolescentNote: assessmentData?.bmiAdolescentNote || undefined,

      cycleRegularity: assessmentData?.cycleRegularity || (undefined as any),
      cycleLengthDays: assessmentData?.cycleLengthDays || 0,
      cycleLengthCategory: assessmentData?.cycleLengthCategory || undefined,
      missedPeriodsGaps: assessmentData?.missedPeriodsGaps || (undefined as any),
      patternsChangedOverTime: assessmentData?.patternsChangedOverTime || (undefined as any),

      acneExperience: assessmentData?.acneExperience || (undefined as any),
      acneDuration: assessmentData?.acneDuration || undefined,
      facialBodyHair: assessmentData?.facialBodyHair || (undefined as any),
      hairProgression: assessmentData?.hairProgression || undefined,
      scalpThinning: assessmentData?.scalpThinning || (undefined as any),
      priorPCOSEvaluation: assessmentData?.priorPCOSEvaluation || (undefined as any),
      pcosDiagnosisStatus: assessmentData?.pcosDiagnosisStatus || undefined,

      symptoms: assessmentData?.symptoms || {
        acne: false,
        facialHair: false,
        hairLoss: false,
        weightGain: false,
        moodSwings: false,
        fatigue: false,
        pelvicPain: false,
        darkPatches: false,
      },
      androgenLevels: assessmentData?.androgenLevels || {
        facialHairSeverity: 'none',
        acneSeverity: 'none',
        hairThinningSeverity: 'none',
      },

      bloodGlucoseMetabolic: assessmentData?.bloodGlucoseMetabolic || (undefined as any),
      familyPCOSDiabetes: assessmentData?.familyPCOSDiabetes || (undefined as any),
      medicalConditionsMedications: assessmentData?.medicalConditionsMedications || {
        onHormonalBirthControl: false,
        hasThyroidCondition: false,
        hasElevatedProlactin: false,
        hasRecentAcuteStressOrWeightLoss: false,
        noneOfAbove: false,
        notSureOrPreferNotToSay: false,
      },

      metabolicHealth: assessmentData?.metabolicHealth || {
        glucoseHistory: 'never_tested',
        darkenedSkinFolds: 'no',
        bloodPressureOrLipids: 'never_tested',
      },
      familyHistoryDetails: assessmentData?.familyHistoryDetails || {
        familyPCOS: 'not_sure',
        familyType2Diabetes: 'not_sure',
        familyCardiovascular: 'not_sure',
      },
      healthBackground: assessmentData?.healthBackground || {
        familyPCOS: false,
        familyDiabetes: false,
        familyThyroid: false,
        previousClinicalCheck: false,
      },
      medicalHistory: assessmentData?.medicalHistory || {
        onHormonalContraception: 'no',
        thyroidCondition: 'none',
        elevatedProlactin: 'no',
        extremeStressOrWeightChange: false,
      },

      sleepHoursHabit: assessmentData?.sleepHoursHabit || (undefined as any),
      sleepQualityHabit: assessmentData?.sleepQualityHabit || (undefined as any),
      stressLevelCurrent: assessmentData?.stressLevelCurrent || (undefined as any),
      physicalActivityLevel: assessmentData?.physicalActivityLevel || (undefined as any),
      eatingPattern: assessmentData?.eatingPattern || (undefined as any),

      lifestyle: assessmentData?.lifestyle || {
        sleepHours: 0,
        waterLiters: 0,
        exerciseFrequency: 'never',
        stressLevel: 'low',
        sugarIntake: 'low',
      },
    };
  });

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [loadingPhase, setLoadingPhase] = useState(0);
  const [acknowledgedDisclaimer, setAcknowledgedDisclaimer] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const sectionTopRef = useRef<HTMLDivElement>(null);
  const errorBannerRef = useRef<HTMLDivElement>(null);
  const hasMountedStepRef = useRef(false);

  // Move viewport and focus to the start of the new section/question on step transitions
  useEffect(() => {
    if (!hasMountedStepRef.current) {
      hasMountedStepRef.current = true;
      return;
    }
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';

    requestAnimationFrame(() => {
      if (sectionTopRef.current) {
        sectionTopRef.current.scrollIntoView({ behavior, block: 'start' });
        const focusTarget =
          sectionTopRef.current.querySelector<HTMLElement>('h1, h2') ??
          sectionTopRef.current;
        if (!focusTarget.hasAttribute('tabindex')) {
          focusTarget.setAttribute('tabindex', '-1');
        }
        focusTarget.classList.add('focus:outline-none');
        focusTarget.focus({ preventScroll: true });
      } else {
        window.scrollTo({ top: 0, behavior });
      }
    });
  }, [currentStep]);

  // Scroll to and focus validation/submission errors when they appear
  useEffect(() => {
    if (!submitError) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() => {
      if (errorBannerRef.current) {
        errorBannerRef.current.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'center',
        });
        errorBannerRef.current.focus({ preventScroll: true });
      }
    });
  }, [submitError]);

  // Auto-save draft on every change
  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(formData));
    } catch {
      // ignore
    }
  }, [formData]);

  // Dynamic BMI Calculation with Adolescent Awareness
  const bmiProfile = calculateBmiProfile(
    formData.age || 26,
    formData.menarcheAge || 13,
    formData.heightCm || 0,
    formData.weightKg || 0
  );

  const handleHeightWeightChange = (h: number, w: number) => {
    const prof = calculateBmiProfile(formData.age || 26, formData.menarcheAge || 13, h, w);
    setFormData((prev) => ({
      ...prev,
      heightCm: h,
      weightKg: w,
      bmi: prof.bmiValue,
      bmiCategory: prof.category,
      bmiAdolescentNote: prof.isAdolescent ? prof.explanation : undefined,
    }));
  };

  const handleSubmitAssessment = async () => {
    setSubmitError(null);
    setIsAnalyzing(true);
    setLoadingPhase(0);

    const interval1 = setTimeout(() => setLoadingPhase(1), 600);
    const interval2 = setTimeout(() => setLoadingPhase(2), 1200);

    // Provide robust baseline fallbacks for any unselected optional question
    const dataToSubmit: AssessmentData = {
      ...formData,
      age: formData.age || 26,
      menarcheAge: formData.menarcheAge || 13,
      heightCm: formData.heightCm || 165,
      weightKg: formData.weightKg || 60,
      weightChangeRecentMonths: formData.weightChangeRecentMonths || 'stable',
      cycleRegularity: formData.cycleRegularity || 'regular',
      cycleLengthDays: formData.cycleLengthDays || 29,
      cycleLengthCategory: formData.cycleLengthCategory || 'normal_21_35',
      missedPeriodsGaps: formData.missedPeriodsGaps || 'no_gaps_over_35',
      patternsChangedOverTime: formData.patternsChangedOverTime || 'always_regular',
      acneExperience: formData.acneExperience || 'none_occasional',
      facialBodyHair: formData.facialBodyHair || 'none_peach_fuzz',
      scalpThinning: formData.scalpThinning || 'none_normal',
      priorPCOSEvaluation: formData.priorPCOSEvaluation || 'none',
      bloodGlucoseMetabolic: formData.bloodGlucoseMetabolic || 'normal_tested',
      familyPCOSDiabetes: formData.familyPCOSDiabetes || 'neither',
      medicalConditionsMedications: formData.medicalConditionsMedications || {
        onHormonalBirthControl: false,
        hasThyroidCondition: false,
        hasElevatedProlactin: false,
        hasRecentAcuteStressOrWeightLoss: false,
        noneOfAbove: true,
        notSureOrPreferNotToSay: false,
      },
      sleepHoursHabit: formData.sleepHoursHabit || '7_to_8_5',
      sleepQualityHabit: formData.sleepQualityHabit || 'fair',
      stressLevelCurrent: formData.stressLevelCurrent || 'moderate',
      physicalActivityLevel: formData.physicalActivityLevel || 'moderate_3_4_days',
      eatingPattern: formData.eatingPattern || 'balanced_whole_foods',
    };

    try {
      const response = await assessmentApi.submit(dataToSubmit);
      const computedResult = response.result;

      setAssessmentData(dataToSubmit);
      setRiskResult(computedResult);

      if (setProfile) {
        setProfile((prev: UserProfile) => ({
          ...prev,
          age: dataToSubmit.age > 0 ? dataToSubmit.age : prev.age,
          heightCm: dataToSubmit.heightCm > 0 ? dataToSubmit.heightCm : prev.heightCm,
          weightKg: dataToSubmit.weightKg > 0 ? dataToSubmit.weightKg : prev.weightKg,
          hasCompletedAssessment: true,
          wellnessScore: Math.max(0, Math.min(100, Math.round(100 - computedResult.scorePercentage))),
        }));
      }

      try {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // ignore
      }

      setScreen('risk_result');
    } catch (err) {
      setSubmitError(
        err instanceof ApiError
          ? err.message
          : 'Unable to submit your assessment. Please verify you are signed in and try again.',
      );
    } finally {
      clearTimeout(interval1);
      clearTimeout(interval2);
      setIsAnalyzing(false);
    }
  };

  const stepLabels = [
    'Introduction',
    'About You',
    'Your Period',
    'Physical Signs',
    'Health & Family',
    'Daily Habits',
    'Review & Submit',
  ];

  // Loading Screen
  if (isAnalyzing) {
    return (
      <div className="min-h-[calc(100vh-80px)] flex flex-col items-center justify-center p-6 bg-[#FAF8F5] text-center space-y-6">
        <div className="relative w-28 h-28 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border-4 border-[#E4DCEB] border-t-[#7654B5] animate-spin" />
          <BrandLogo size="md" variant="mark" />
        </div>
        <div className="space-y-2 max-w-md">
          <h2 className="text-2xl font-bold text-[#30243D]">
            {loadingPhase === 0 && 'Auditing Reported Ovulatory & Androgen Patterns...'}
            {loadingPhase === 1 && 'Applying 2023 International Clinical Guideline Criteria...'}
            {loadingPhase === 2 && 'Structuring Personalized Clinical Guidance & Action Plan...'}
          </h2>
          <p className="text-xs text-[#675A72]">
            Separating clinical symptom screening from supportive lifestyle habits for transparent, evidence-based results.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="w-full space-y-4">

        {/* HEADER & STEP PROGRESS INDICATOR */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#7654B5] tabular-nums">
                Step {currentStep} of {totalSteps}
              </span>
              <span className="text-xs text-[#675A72]">·</span>
              <span className="text-xs text-[#675A72] font-medium">
                {stepLabels[currentStep]}
              </span>
            </div>

            {currentStep > 0 && (
              <button
                onClick={() => {
                  if (confirm('Clear saved draft and reset all questions to default?')) {
                    localStorage.removeItem(DRAFT_STORAGE_KEY);
                    window.location.reload();
                  }
                }}
                className="text-xs text-[#675A72] hover:text-[#7654B5] flex items-center gap-1 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Draft</span>
              </button>
            )}
          </div>

          {/* Progress Bar */}
          <div
            role="progressbar"
            aria-label="Assessment progress"
            aria-valuenow={currentStep}
            aria-valuemin={0}
            aria-valuemax={totalSteps}
            className="h-1.5 w-full bg-[#E4DCEB] rounded-full overflow-hidden"
          >
            <div
              className="h-full bg-[#7654B5] transition-all duration-300 rounded-full"
              style={{ width: `${Math.max(8, (currentStep / totalSteps) * 100)}%` }}
            />
          </div>
        </div>

        {/* STEP 0: INTRODUCTION & PURPOSE */}
        <div ref={sectionTopRef} tabIndex={-1} className="scroll-mt-24 focus:outline-none">
          {currentStep === 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch lg:h-[calc(100vh-170px)] lg:grid-rows-[minmax(0,1fr)_minmax(0,0.34fr)]">
              {/* Primary Intro & Action Card */}
              <div className="lg:col-span-7 flex flex-col justify-between p-5 sm:p-6 rounded-[10px] bg-white border border-[#E4DCEB]">
                <div className="space-y-2">
                  <h1 className="text-2xl sm:text-3xl font-semibold text-[#30243D] leading-tight">
                    HerLytics Wellness &amp; Symptom Screening Assessment
                  </h1>
                  <p className="text-sm text-[#675A72] leading-relaxed">
                    Answer 20 guided questions covering your menstrual patterns, physical observations, medical context, and daily habits to receive evidence-informed, non-diagnostic health guidance.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    onClick={() => setCurrentStep(1)}
                    className="w-full sm:w-auto h-11 px-5 rounded-lg bg-[#7654B5] text-white text-sm font-semibold hover:bg-[#65449F] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Begin Assessment</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <span className="text-xs text-[#675A72]">
                    Takes about 3–5 minutes
                  </span>
                </div>

                {/* Mandatory Educational Disclaimer */}
                <div className="pt-4 border-t border-[#E4DCEB] space-y-1 text-xs">
                  <div className="font-semibold text-[#30243D]">Important Medical Notice</div>
                  <p className="text-[#675A72] leading-relaxed">
                    {MANDATORY_ASSESSMENT_DISCLAIMER}
                  </p>
                </div>
              </div>

              {/* Compact Methodology & Sections Card */}
              <div className="lg:col-span-5 flex flex-col justify-between p-5 sm:p-6 rounded-[10px] bg-white border border-[#E4DCEB]">
                <div className="space-y-1">
                  <h2 className="text-sm font-semibold text-[#30243D]">
                    Evidence-Informed Methodology
                  </h2>
                  <p className="text-xs text-[#675A72] leading-relaxed">
                    Structured with the <strong>2023 International Evidence-based Guideline for PCOS</strong> (Monash University / ESHRE / ASRM). Questions adapt to your age and hormonal contraception use.
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E4DCEB] space-y-2">
                  <div className="text-xs font-semibold text-[#30243D]">
                    What this assessment covers
                  </div>
                  <ol className="space-y-1.5 text-xs text-[#675A72]">
                    <li className="flex items-center gap-2.5">
                      <span className="w-5 h-5 rounded-md bg-[#F5F0FA] text-[#65449F] font-semibold flex items-center justify-center shrink-0 tabular-nums">1</span>
                      <span>About You — Age, first period &amp; measurements</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <span className="w-5 h-5 rounded-md bg-[#F5F0FA] text-[#65449F] font-semibold flex items-center justify-center shrink-0 tabular-nums">2</span>
                      <span>Your Period — Regularity &amp; cycle length</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <span className="w-5 h-5 rounded-md bg-[#F5F0FA] text-[#65449F] font-semibold flex items-center justify-center shrink-0 tabular-nums">3</span>
                      <span>Physical Signs — Skin, hair &amp; prior checks</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <span className="w-5 h-5 rounded-md bg-[#F5F0FA] text-[#65449F] font-semibold flex items-center justify-center shrink-0 tabular-nums">4</span>
                      <span>Health &amp; Family — Metabolic &amp; medical context</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <span className="w-5 h-5 rounded-md bg-[#F5F0FA] text-[#65449F] font-semibold flex items-center justify-center shrink-0 tabular-nums">5</span>
                      <span>Daily Habits — Sleep, stress &amp; movement</span>
                    </li>
                  </ol>
                </div>
              </div>

              <section className="lg:col-span-12 grid grid-cols-1 md:grid-cols-3 gap-3" aria-label="Assessment steps">
                <div className="flex items-start gap-3 rounded-xl border border-[#E4DCEB] bg-white p-4 lg:h-full lg:items-center">
                  <span className="w-8 h-8 rounded-lg bg-[#EDE4FA] text-[#7654B5] flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="text-xs font-semibold text-[#30243D]">Share what you’ve noticed</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#675A72]">Answer a short set of questions about your cycle, symptoms, and daily habits.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-xl border border-[#E4DCEB] bg-white p-4 lg:h-full lg:items-center">
                  <span className="w-8 h-8 rounded-lg bg-[#EDE4FA] text-[#7654B5] flex items-center justify-center shrink-0">
                    <Info className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="text-xs font-semibold text-[#30243D]">Get a clearer overview</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#675A72]">Your answers are brought together in supportive, non-diagnostic guidance.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-xl border border-[#E4DCEB] bg-white p-4 lg:h-full lg:items-center">
                  <span className="w-8 h-8 rounded-lg bg-[#EDE4FA] text-[#7654B5] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="text-xs font-semibold text-[#30243D]">Move at your own pace</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#675A72]">Take a few minutes and answer at a pace that feels comfortable.</p>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* STEP 1: AREA A — BASIC PROFILE & BODY MEASUREMENTS (Q1 - Q5) */}
          {currentStep === 1 && (
            <div className="p-5 sm:p-6 rounded-[10px] bg-white border border-[#E4DCEB] space-y-6">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FAF8F5] text-[11px] font-bold text-[#675A72] uppercase tracking-wider">
                  Part 1 · About You
                </div>
                <h2 className="text-2xl font-bold text-[#30243D]">
                  Basic Information & Measurements
                </h2>
                <p className="text-xs text-[#675A72]">
                  Questions 1 to 5 help us understand your age and body background.
                </p>
              </div>

              {/* Q1: Age */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#30243D]">
                  1. How old are you?
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { label: 'Under 18', value: 17, group: '<18' },
                    { label: '18–24', value: 22, group: '18-24' },
                    { label: '25–29', value: 26, group: '25-29' },
                    { label: '30–34', value: 32, group: '30-34' },
                    { label: '35–39', value: 37, group: '35-39' },
                    { label: '40+', value: 42, group: '40+' },
                  ].map((item) => (
                    <button
                      key={item.group}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, age: item.value, ageGroup: item.group as any }))}
                      className={`p-3 rounded-xl text-xs font-medium border text-center transition-all cursor-pointer ${formData.ageGroup === item.group
                        ? 'border-[#7654B5] bg-[#EDE4FA] text-[#7654B5] font-semibold text-[#7654B5]'
                        : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#D5C7C9]'
                        }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Q2: Age at First Period */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#30243D]">
                  2. How old were you when you had your very first period?
                </label>
                <p className="text-[11px] text-[#675A72]">
                  Note: It is completely normal for periods to be irregular during your teenage years or in the first 3 years after they start.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { label: '9–11 years', val: 11, status: 'started' as const },
                    { label: '12–13 years (most common)', val: 13, status: 'started' as const },
                    { label: '14–15 years', val: 14, status: 'started' as const },
                    { label: '16 or older', val: 16, status: 'started' as const },
                    { label: 'Have not started yet', val: 0, status: 'not_started' as const },
                    { label: 'Not sure', val: 13, status: 'not_sure' as const },
                  ].map((opt) => {
                    const isSelected = formData.menarcheStatus === opt.status &&
                      (opt.status !== 'started' || formData.menarcheAge === opt.val);
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setFormData((prev) => ({
                          ...prev,
                          menarcheAge: opt.val,
                          menarcheStatus: opt.status,
                          yearsSinceMenarche: opt.val > 0 && prev.age ? Math.max(0, prev.age - opt.val) : 0,
                        }))}
                        className={`p-3 rounded-xl text-xs font-medium border text-center transition-all cursor-pointer ${isSelected
                          ? 'border-[#7654B5] bg-[#EDE4FA] text-[#7654B5] font-semibold text-[#7654B5]'
                          : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#D5C7C9]'
                          }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Q3 & Q4: Height & Weight with Live Dynamic BMI */}
              <div className="space-y-4 pt-2 border-t border-[#E4DCEB]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-[#30243D]">
                      3. What is your height (in centimetres)?
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min={120}
                        max={220}
                        value={formData.heightCm > 0 ? formData.heightCm : ''}
                        onChange={(e) => handleHeightWeightChange(Number(e.target.value), formData.weightKg || 0)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4DCEB] text-xs text-[#30243D] focus:outline-none focus:border-[#7654B5]"
                        placeholder="e.g. 165"
                      />
                      <span className="absolute right-3.5 top-2.5 text-xs text-[#675A72]">cm</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-[#30243D]">
                      4. What is your current weight (in kilograms)?
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min={30}
                        max={200}
                        step={0.5}
                        value={formData.weightKg > 0 ? formData.weightKg : ''}
                        onChange={(e) => handleHeightWeightChange(formData.heightCm || 0, Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4DCEB] text-xs text-[#30243D] focus:outline-none focus:border-[#7654B5]"
                        placeholder="e.g. 60"
                      />
                      <span className="absolute right-3.5 top-2.5 text-xs text-[#675A72]">kg</span>
                    </div>
                  </div>
                </div>

                {/* Dynamic BMI Live Context Card */}
                {formData.heightCm > 0 && formData.weightKg > 0 ? (
                  <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E4DCEB] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in">
                    <div className="space-y-0.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#675A72]">
                        Your Estimated Body Mass Index (BMI)
                      </span>
                      <div className="flex items-baseline gap-2">
                        <span className="text-xl font-bold text-[#30243D]">{bmiProfile.bmiValue}</span>
                        <span className="text-xs font-semibold text-[#7654B5]">
                          {bmiProfile.category}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#675A72] leading-relaxed max-w-xl">
                        {bmiProfile.explanation}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-dashed border-[#E5D7DA] flex items-center gap-3 text-xs text-[#675A72]">
                    <Info className="w-4 h-4 text-[#7654B5] shrink-0" />
                    <span>Enter your height and weight above to calculate your BMI.</span>
                  </div>
                )}
              </div>

              {/* Q5: Recent Weight Changes */}
              <div className="space-y-2 pt-2 border-t border-[#E4DCEB]">
                <label className="block text-xs font-bold text-[#30243D]">
                  5. Has your weight changed noticeably over the past few months?
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { label: 'Stayed about the same (within 1–2 kg)', val: 'stable' },
                    { label: 'Gained weight without trying (more than 5 kg)', val: 'gain_unintentional' },
                    { label: 'Lost weight without trying (more than 5 kg)', val: 'loss_unintentional' },
                    { label: 'Gained or lost weight on purpose (diet, exercise)', val: 'intentional' },
                    { label: 'Not sure / Prefer not to say', val: 'not_sure' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, weightChangeRecentMonths: opt.val as any }))}
                      className={`p-3 rounded-xl text-xs font-medium border text-left transition-all cursor-pointer ${formData.weightChangeRecentMonths === opt.val
                        ? 'border-[#7654B5] bg-[#EDE4FA] text-[#7654B5] font-semibold text-[#7654B5]'
                        : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#D5C7C9]'
                        }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Navigation */}
              <div className="pt-4 flex items-center justify-between border-t border-[#E4DCEB]">
                <button
                  onClick={() => setCurrentStep(0)}
                  className="px-4 py-2.5 rounded-xl border border-[#E4DCEB] text-xs font-semibold text-[#675A72] hover:bg-[#FAF8F5] flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Intro</span>
                </button>

                <button
                  onClick={() => setCurrentStep(2)}
                  className="px-6 py-2.5 rounded-xl bg-[#7654B5] text-white text-xs font-semibold shadow-xs hover:bg-[#65449F] flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Next: Period Patterns</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: AREA B — MENSTRUAL PATTERNS (Q6 - Q9) */}
          {currentStep === 2 && (
            <div className="p-5 sm:p-6 rounded-[10px] bg-white border border-[#E4DCEB] space-y-6">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FAF8F5] text-[11px] font-bold text-[#675A72] uppercase tracking-wider">
                  Part 2 · Your Period
                </div>
                <h2 className="text-2xl font-bold text-[#30243D]">
                  Period Frequency & Patterns
                </h2>
                <p className="text-xs text-[#675A72]">
                  Questions 6 to 9 ask how often your periods arrive and if they follow a regular schedule.
                </p>
              </div>

              {/* Q6: Cycle Regularity */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#30243D]">
                  6. In general, how regular or predictable are your periods?
                </label>
                <div className="space-y-2">
                  {[
                    {
                      label: 'Very regular — arrives every 21 to 35 days like clockwork',
                      val: 'regular',
                      desc: 'My period comes around the expected time almost every month.'
                    },
                    {
                      label: 'A little irregular — varies by about a week or more from month to month',
                      val: 'somewhat_irregular',
                      desc: 'Sometimes it comes a week early or late, but it still arrives.'
                    },
                    {
                      label: 'Frequently late or missed — gaps of 1 to 3 months between periods',
                      val: 'frequent_missed',
                      desc: 'I usually have fewer than 8 periods a year, with long gaps between them.'
                    },
                    {
                      label: 'Rare or absent — I have gone over 3 months without a period',
                      val: 'unpredictable_absent',
                      desc: 'Completely unpredictable, or stops for 90 days or longer.'
                    },
                    {
                      label: 'Not sure / Prefer not to say',
                      val: 'not_sure',
                      desc: 'I do not track my cycle or I am unsure of my pattern.'
                    },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, cycleRegularity: opt.val as any }))}
                      className={`w-full p-3.5 rounded-2xl text-xs border text-left transition-all cursor-pointer flex items-start justify-between gap-3 ${formData.cycleRegularity === opt.val
                        ? 'border-[#7654B5] bg-[#EDE4FA] text-[#7654B5] shadow-2xs'
                        : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#D5C7C9]'
                        }`}
                    >
                      <div>
                        <div className="font-bold">{opt.label}</div>
                        <div className="text-[11px] text-[#675A72] mt-0.5">{opt.desc}</div>
                      </div>
                      {formData.cycleRegularity === opt.val && (
                        <Check className="w-4 h-4 text-[#7654B5] shrink-0 mt-0.5" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Q7: Usual Cycle Length */}
              <div className="space-y-2 pt-2 border-t border-[#E4DCEB]">
                <label className="block text-xs font-bold text-[#30243D]">
                  7. About how many days usually pass from the first day of one period to the first day of the next?
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { label: '21–35 days (Typical / Normal)', val: 29, cat: 'normal_21_35' },
                    { label: 'Under 21 days (Very frequent)', val: 19, cat: 'short_under_21' },
                    { label: '36–45 days (Somewhat long gaps)', val: 40, cat: 'long_36_45' },
                    { label: '46–90 days (Very long gaps)', val: 60, cat: 'very_long_46_90' },
                    { label: 'Over 90 days (Hardly ever)', val: 95, cat: 'absent_over_90' },
                    { label: 'Changes constantly / Not sure', val: 32, cat: 'varies_widely' },
                  ].map((item) => (
                    <button
                      key={item.cat}
                      type="button"
                      onClick={() => setFormData((prev) => ({
                        ...prev,
                        cycleLengthDays: item.val,
                        cycleLengthCategory: item.cat as any,
                      }))}
                      className={`p-3 rounded-xl text-xs border text-center transition-all cursor-pointer ${formData.cycleLengthCategory === item.cat
                        ? 'border-[#7654B5] bg-[#EDE4FA] text-[#7654B5] font-semibold text-[#7654B5]'
                        : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#D5C7C9]'
                        }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Q8: Missed Periods & Gaps */}
              <div className="space-y-2 pt-2 border-t border-[#E4DCEB]">
                <label className="block text-xs font-bold text-[#30243D]">
                  8. Have you missed periods or gone unusually long without one?
                </label>
                <div className="space-y-2">
                  {[
                    { label: 'No — my periods come without unusually long delays', val: 'no_gaps_over_35' },
                    { label: 'Yes — I often go 1 to 3 months (35 to 90 days) between periods', val: 'gaps_35_to_90' },
                    { label: 'Yes — I have gone 3 months or longer without a period (and was not pregnant)', val: 'absent_over_90' },
                    { label: 'I am taking birth control that intentionally stops my bleeding', val: 'contraception_stops_bleeding' },
                    { label: 'Not sure', val: 'not_sure' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, missedPeriodsGaps: opt.val as any }))}
                      className={`w-full p-3 rounded-xl text-xs font-medium border text-left transition-all cursor-pointer ${formData.missedPeriodsGaps === opt.val
                        ? 'border-[#7654B5] bg-[#EDE4FA] text-[#7654B5] font-semibold text-[#7654B5]'
                        : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#D5C7C9]'
                        }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Q9: Pattern Changes Over Time */}
              <div className="space-y-2 pt-2 border-t border-[#E4DCEB]">
                <label className="block text-xs font-bold text-[#30243D]">
                  9. How has your period pattern changed over the years?
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { label: 'It has always been fairly regular', val: 'always_regular' },
                    { label: 'It has been irregular ever since my first period', val: 'always_irregular' },
                    { label: 'It used to be regular, but recently became irregular', val: 'was_regular_now_irregular' },
                    { label: 'It was irregular in the past, but is becoming more regular now', val: 'was_irregular_now_regular' },
                    { label: 'Not sure / It changes too often to tell', val: 'not_sure' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, patternsChangedOverTime: opt.val as any }))}
                      className={`p-3 rounded-xl text-xs font-medium border text-left transition-all cursor-pointer ${formData.patternsChangedOverTime === opt.val
                        ? 'border-[#7654B5] bg-[#EDE4FA] text-[#7654B5] font-semibold text-[#7654B5]'
                        : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#D5C7C9]'
                        }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Navigation */}
              <div className="pt-4 flex items-center justify-between border-t border-[#E4DCEB]">
                <button
                  onClick={() => setCurrentStep(1)}
                  className="px-4 py-2.5 rounded-xl border border-[#E4DCEB] text-xs font-semibold text-[#675A72] hover:bg-[#FAF8F5] flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <button
                  onClick={() => setCurrentStep(3)}
                  className="px-6 py-2.5 rounded-xl bg-[#7654B5] text-white text-xs font-semibold shadow-xs hover:bg-[#65449F] flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Next: Symptoms</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: AREA C — RELEVANT SYMPTOMS (Q10 - Q13) */}
          {currentStep === 3 && (
            <div className="p-5 sm:p-6 rounded-[10px] bg-white border border-[#E4DCEB] space-y-6">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FAF8F5] text-[11px] font-bold text-[#675A72] uppercase tracking-wider">
                  Part 3 · Physical Signs
                </div>
                <h2 className="text-2xl font-bold text-[#30243D]">
                  Skin, Hair & Physical Signs
                </h2>
                <p className="text-xs text-[#675A72]">
                  Questions 10 to 13 ask about acne, unwanted facial or body hair, hair thinning, and past evaluations.
                </p>
              </div>

              {/* Q10: Persistent Acne */}
              <div className="space-y-3">
                <label className="block text-xs font-bold text-[#30243D]">
                  10. Do you struggle with ongoing, painful, or deep acne breakouts?
                </label>
                <div className="space-y-2">
                  {[
                    { label: 'None, or just an occasional pimple', val: 'none_occasional' },
                    { label: 'Mild breakouts that usually show up around my period', val: 'mild_period' },
                    { label: 'Moderate, persistent breakouts (especially on my chin, jawline, or cheeks)', val: 'moderate_jawline' },
                    { label: 'Severe or painful cystic acne that regular skincare does not clear up', val: 'severe_cystic' },
                    { label: 'Prefer not to answer', val: 'prefer_not_to_say' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setFormData((prev) => ({
                        ...prev,
                        acneExperience: opt.val as any,
                        symptoms: { ...prev.symptoms, acne: opt.val === 'moderate_jawline' || opt.val === 'severe_cystic' }
                      }))}
                      className={`w-full p-3 rounded-xl text-xs font-medium border text-left transition-all cursor-pointer ${formData.acneExperience === opt.val
                        ? 'border-[#7654B5] bg-[#EDE4FA] text-[#7654B5] font-semibold text-[#7654B5]'
                        : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#D5C7C9]'
                        }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {/* Conditional Follow-up: Acne Duration */}
                {(formData.acneExperience === 'moderate_jawline' || formData.acneExperience === 'severe_cystic') && (
                  <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E4DCEB] space-y-2 animate-in fade-in">
                    <span className="text-[11px] font-bold text-[#7654B5]">
                      Quick follow-up: How long have you had this type of acne?
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { label: 'Less than 6 months', val: 'under_6_months' },
                        { label: '6 to 12 months', val: '6_to_12_months' },
                        { label: 'Over 1 year', val: 'over_1_year' },
                        { label: 'Since my teens', val: 'since_adolescence' },
                      ].map((d) => (
                        <button
                          key={d.val}
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, acneDuration: d.val as any }))}
                          className={`p-2 rounded-lg text-[11px] border text-center transition-all cursor-pointer ${formData.acneDuration === d.val
                            ? 'border-[#7654B5] bg-white text-[#7654B5] font-bold'
                            : 'border-[#E4DCEB] bg-white/70 text-[#675A72]'
                            }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Q11: Unwanted Coarse Hair (Hirsutism) */}
              <div className="space-y-3 pt-2 border-t border-[#E4DCEB]">
                <label className="block text-xs font-bold text-[#30243D]">
                  11. Have you noticed thick, dark hair growing on your face or body where you do not want it?
                </label>
                <p className="text-[11px] text-[#675A72]">
                  We are asking about coarse, dark hair (like eyebrow or head hair), not the soft, light "peach fuzz" that naturally grows on everyone's skin.
                </p>
                <div className="space-y-2">
                  {[
                    { label: 'None — just normal, soft peach fuzz', val: 'none_peach_fuzz' },
                    { label: 'A few stray dark hairs (such as a few on the upper lip or chin)', val: 'mild_few_hairs' },
                    { label: 'Noticeable dark hair on my chin, upper lip, chest, belly, or back', val: 'moderate_chin_chest_abdomen' },
                    { label: 'Significant coarse hair that I frequently need to shave, wax, or pluck', val: 'significant_frequent_removal' },
                    { label: 'Prefer not to answer', val: 'prefer_not_to_say' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setFormData((prev) => ({
                        ...prev,
                        facialBodyHair: opt.val as any,
                        symptoms: { ...prev.symptoms, facialHair: opt.val === 'moderate_chin_chest_abdomen' || opt.val === 'significant_frequent_removal' }
                      }))}
                      className={`w-full p-3 rounded-xl text-xs font-medium border text-left transition-all cursor-pointer ${formData.facialBodyHair === opt.val
                        ? 'border-[#7654B5] bg-[#EDE4FA] text-[#7654B5] font-semibold text-[#7654B5]'
                        : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#D5C7C9]'
                        }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {/* Conditional Follow-up: Progression */}
                {(formData.facialBodyHair === 'moderate_chin_chest_abdomen' || formData.facialBodyHair === 'significant_frequent_removal') && (
                  <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E4DCEB] space-y-2 animate-in fade-in">
                    <span className="text-[11px] font-bold text-[#7654B5]">
                      Quick follow-up: Did this hair growth start slowly or appear suddenly?
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {[
                        { label: 'Developed slowly over several years', val: 'gradual_years' },
                        { label: 'Appeared suddenly over the past few months', val: 'sudden_months' },
                        { label: 'Not sure', val: 'not_sure' },
                      ].map((p) => (
                        <button
                          key={p.val}
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, hairProgression: p.val as any }))}
                          className={`p-2 rounded-lg text-[11px] border text-center transition-all cursor-pointer ${formData.hairProgression === p.val
                            ? 'border-[#7654B5] bg-white text-[#7654B5] font-bold'
                            : 'border-[#E4DCEB] bg-white/70 text-[#675A72]'
                            }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Q12: Scalp Hair Thinning */}
              <div className="space-y-3 pt-2 border-t border-[#E4DCEB]">
                <label className="block text-xs font-bold text-[#30243D]">
                  12. Have you noticed your scalp hair thinning or your hair part widening?
                </label>
                <div className="space-y-2">
                  {[
                    { label: 'No — normal hair thickness with no noticeable thinning', val: 'none_normal' },
                    { label: 'A little bit — the center part in my hair looks slightly wider', val: 'mild_widening_part' },
                    { label: 'Noticeable thinning on top or at the crown of my head', val: 'noticeable_crown_diffuse' },
                    { label: 'Significant shedding or rapid hair loss', val: 'significant_shedding' },
                    { label: 'Not sure / Prefer not to answer', val: 'not_sure' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setFormData((prev) => ({
                        ...prev,
                        scalpThinning: opt.val as any,
                        symptoms: { ...prev.symptoms, hairLoss: opt.val === 'mild_widening_part' || opt.val === 'noticeable_crown_diffuse' || opt.val === 'significant_shedding' }
                      }))}
                      className={`w-full p-3 rounded-xl text-xs font-medium border text-left transition-all cursor-pointer ${formData.scalpThinning === opt.val
                        ? 'border-[#7654B5] bg-[#EDE4FA] text-[#7654B5] font-semibold text-[#7654B5]'
                        : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#D5C7C9]'
                        }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Q13: Prior PCOS Evaluation or Diagnosis */}
              <div className="space-y-3 pt-2 border-t border-[#E4DCEB]">
                <label className="block text-xs font-bold text-[#30243D]">
                  13. Have you ever been tested for or diagnosed with PCOS by a healthcare professional?
                </label>
                <div className="space-y-2">
                  {[
                    { label: 'No — I have never been checked or diagnosed', val: 'none' },
                    { label: 'I was tested in the past, but the doctor did not find PCOS', val: 'evaluated_no_diagnosis' },
                    { label: 'Yes — a doctor officially diagnosed me with PCOS', val: 'formally_diagnosed_pcos' },
                    { label: 'I was diagnosed with a different condition (such as a thyroid disorder)', val: 'evaluated_other_condition' },
                    { label: 'Not sure', val: 'not_sure' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, priorPCOSEvaluation: opt.val as any }))}
                      className={`w-full p-3 rounded-xl text-xs font-medium border text-left transition-all cursor-pointer ${formData.priorPCOSEvaluation === opt.val
                        ? 'border-[#7654B5] bg-[#EDE4FA] text-[#7654B5] font-semibold text-[#7654B5]'
                        : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#D5C7C9]'
                        }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {/* Conditional Follow-up: Existing Diagnosis Status */}
                {formData.priorPCOSEvaluation === 'formally_diagnosed_pcos' && (
                  <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E4DCEB] space-y-2 animate-in fade-in">
                    <span className="text-[11px] font-bold text-[#7654B5]">
                      Quick follow-up: When were you diagnosed, and are you currently following a care plan?
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {[
                        { label: 'Diagnosed recently (under 2 years ago) & currently seeing a doctor', val: 'recent_under_2yr' },
                        { label: 'Diagnosed over 2 years ago & currently seeing a doctor', val: 'over_2yr' },
                        { label: 'Diagnosed in the past, but not currently following a medical plan', val: 'not_in_care' },
                      ].map((s) => (
                        <button
                          key={s.val}
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, pcosDiagnosisStatus: s.val as any }))}
                          className={`p-2 rounded-lg text-[11px] border text-left transition-all cursor-pointer ${formData.pcosDiagnosisStatus === s.val
                            ? 'border-[#7654B5] bg-white text-[#7654B5] font-bold'
                            : 'border-[#E4DCEB] bg-white/70 text-[#675A72]'
                            }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Navigation */}
              <div className="pt-4 flex items-center justify-between border-t border-[#E4DCEB]">
                <button
                  onClick={() => setCurrentStep(2)}
                  className="px-4 py-2.5 rounded-xl border border-[#E4DCEB] text-xs font-semibold text-[#675A72] hover:bg-[#FAF8F5] flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <button
                  onClick={() => setCurrentStep(4)}
                  className="px-6 py-2.5 rounded-xl bg-[#7654B5] text-white text-xs font-semibold shadow-xs hover:bg-[#65449F] flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Next: Health & Family</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: AREA D — MEDICAL & FAMILY HISTORY (Q14 - Q16) */}
          {currentStep === 4 && (
            <div className="p-5 sm:p-6 rounded-[10px] bg-white border border-[#E4DCEB] space-y-6">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FAF8F5] text-[11px] font-bold text-[#675A72] uppercase tracking-wider">
                  Part 4 · Health & Family
                </div>
                <h2 className="text-2xl font-bold text-[#30243D]">
                  Blood Sugar, Family Health & Medications
                </h2>
                <p className="text-xs text-[#675A72]">
                  Questions 14 to 16 look at blood sugar, family history, and other health factors that can influence your period.
                </p>
              </div>

              {/* Q14: Glucose & Metabolic History */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#30243D]">
                  14. Has a doctor or blood test ever shown high blood sugar, prediabetes, or diabetes?
                </label>
                <div className="space-y-2">
                  {[
                    { label: 'No — my blood sugar tests have always been normal', val: 'normal_tested' },
                    { label: 'Yes — borderline high blood sugar or prediabetes (elevated fasting glucose or HbA1c)', val: 'prediabetes_impaired_glucose' },
                    { label: 'Yes — Type 2 Diabetes', val: 'type_2_diabetes' },
                    { label: 'Yes — gestational diabetes (high blood sugar only during pregnancy)', val: 'gestational_diabetes' },
                    { label: 'No diabetes, but I have high blood pressure or high cholesterol', val: 'elevated_bp_lipids' },
                    { label: 'I have never been tested / Not sure', val: 'never_tested_not_sure' },
                    { label: 'Prefer not to answer', val: 'prefer_not_to_say' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, bloodGlucoseMetabolic: opt.val as any }))}
                      className={`w-full p-3 rounded-xl text-xs font-medium border text-left transition-all cursor-pointer ${formData.bloodGlucoseMetabolic === opt.val
                        ? 'border-[#7654B5] bg-[#EDE4FA] text-[#7654B5] font-semibold text-[#7654B5]'
                        : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#D5C7C9]'
                        }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Q15: Family History */}
              <div className="space-y-2 pt-2 border-t border-[#E4DCEB]">
                <label className="block text-xs font-bold text-[#30243D]">
                  15. Does anyone in your immediate family have diagnosed PCOS or Type 2 diabetes?
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { label: 'My mother or sister has been diagnosed with PCOS', val: 'first_degree_pcos' },
                    { label: 'A parent, sibling, or child has Type 2 diabetes', val: 'family_type2_diabetes' },
                    { label: 'Both PCOS and Type 2 diabetes run in my immediate family', val: 'both_pcos_and_diabetes' },
                    { label: 'Neither / No one in my family has these conditions', val: 'neither' },
                    { label: 'Not sure / I do not know my family medical history', val: 'not_sure' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, familyPCOSDiabetes: opt.val as any }))}
                      className={`p-3 rounded-xl text-xs font-medium border text-left transition-all cursor-pointer ${formData.familyPCOSDiabetes === opt.val
                        ? 'border-[#7654B5] bg-[#EDE4FA] text-[#7654B5] font-semibold text-[#7654B5]'
                        : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#D5C7C9]'
                        }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Q16: Medical Conditions & Medications (Confounders) */}
              <div className="space-y-3 pt-2 border-t border-[#E4DCEB]">
                <label className="block text-xs font-bold text-[#30243D]">
                  16. Do any of the following apply to you right now? (Select all that apply)
                </label>
                <p className="text-[11px] text-[#675A72]">
                  These medications and conditions can change bleeding patterns or temporarily mask PCOS symptoms.
                </p>

                <div className="space-y-2">
                  {[
                    {
                      key: 'onHormonalBirthControl',
                      label: 'Currently taking hormonal birth control (pills, patch, hormonal IUD, or implant)',
                      desc: 'Birth control hormones control your bleeding schedule and balance hormones artificially.',
                    },
                    {
                      key: 'hasThyroidCondition',
                      label: 'Diagnosed thyroid condition (hypothyroidism or hyperthyroidism)',
                      desc: 'Thyroid imbalances directly affect period regularity, energy, and weight.',
                    },
                    {
                      key: 'hasElevatedProlactin',
                      label: 'High prolactin levels (hyperprolactinemia)',
                      desc: 'Elevated prolactin can delay or stop your period.',
                    },
                    {
                      key: 'hasRecentAcuteStressOrWeightLoss',
                      label: 'Recently experienced severe emotional stress, major illness, or rapid weight loss',
                      desc: 'Intense stress or sudden weight loss can pause periods even without PCOS.',
                    },
                    {
                      key: 'noneOfAbove',
                      label: 'None of the above apply to me',
                      desc: 'I do not have any of these conditions and am not taking these medications.',
                    },
                  ].map((item) => {
                    const isChecked = (formData.medicalConditionsMedications as any)?.[item.key] || false;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => {
                          setFormData((prev) => {
                            const current = { ...prev.medicalConditionsMedications };
                            if (item.key === 'noneOfAbove') {
                              return {
                                ...prev,
                                medicalConditionsMedications: {
                                  onHormonalBirthControl: false,
                                  hasThyroidCondition: false,
                                  hasElevatedProlactin: false,
                                  hasRecentAcuteStressOrWeightLoss: false,
                                  noneOfAbove: true,
                                  notSureOrPreferNotToSay: false,
                                },
                                medicalHistory: {
                                  ...prev.medicalHistory,
                                  onHormonalContraception: 'no',
                                },
                              };
                            }
                            const updated = {
                              ...current,
                              noneOfAbove: false,
                              [item.key]: !isChecked,
                            };
                            return {
                              ...prev,
                              medicalConditionsMedications: updated,
                              medicalHistory: {
                                ...prev.medicalHistory,
                                onHormonalContraception: updated.onHormonalBirthControl ? 'yes' : 'no',
                              },
                            };
                          });
                        }}
                        className={`w-full p-3.5 rounded-2xl text-xs border text-left transition-all cursor-pointer flex items-start justify-between gap-3 ${isChecked
                          ? 'border-[#7654B5] bg-[#EDE4FA] text-[#7654B5] shadow-2xs'
                          : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#D5C7C9]'
                          }`}
                      >
                        <div>
                          <div className="font-bold">{item.label}</div>
                          <div className="text-[11px] text-[#675A72] mt-0.5">{item.desc}</div>
                        </div>
                        <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 ${isChecked ? 'bg-[#7654B5] border-[#7654B5] text-white' : 'border-[#C3B4BA] bg-white'
                          }`}>
                          {isChecked && <Check className="w-3 h-3" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Navigation */}
              <div className="pt-4 flex items-center justify-between border-t border-[#E4DCEB]">
                <button
                  onClick={() => setCurrentStep(3)}
                  className="px-4 py-2.5 rounded-xl border border-[#E4DCEB] text-xs font-semibold text-[#675A72] hover:bg-[#FAF8F5] flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <button
                  onClick={() => setCurrentStep(5)}
                  className="px-6 py-2.5 rounded-xl bg-[#7654B5] text-white text-xs font-semibold shadow-xs hover:bg-[#65449F] flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Next: Daily Habits</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: AREA E — LIFESTYLE & WELLBEING (Q17 - Q20) */}
          {currentStep === 5 && (
            <div className="p-5 sm:p-6 rounded-[10px] bg-white border border-[#E4DCEB] space-y-6">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FAF8F5] text-[11px] font-bold text-[#675A72] uppercase tracking-wider">
                  Part 5 · Daily Habits
                </div>
                <h2 className="text-2xl font-bold text-[#30243D]">
                  Sleep, Movement, Stress & Food
                </h2>
                <p className="text-xs text-[#675A72]">
                  Questions 17 to 20 help us suggest practical lifestyle habits tailored to your daily life.
                </p>
              </div>

              {/* Scientific Distinction Banner */}
              <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E4DCEB] flex items-start gap-3">
                <Info className="w-4 h-4 text-[#7654B5] shrink-0 mt-0.5" />
                <div className="text-xs text-[#675A72] leading-relaxed">
                  <span className="font-bold text-[#30243D]">Good to know: </span>
                  Daily habits like sleep, exercise, and food support your overall energy and hormone balance, but they <strong>do not cause or diagnose PCOS</strong>. Your answers here simply help us provide supportive wellness tips and do not add any points to your PCOS screening score.
                </div>
              </div>

              {/* Q17: Sleep Hours & Quality */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-[#30243D]">
                    17a. On average, how many hours do you usually sleep each night?
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { label: 'Less than 6 hours', val: 'under_6' },
                      { label: '6 to 7 hours', val: '6_to_7' },
                      { label: '7 to 8.5 hours (recommended)', val: '7_to_8_5' },
                      { label: 'More than 9 hours', val: 'over_9' },
                    ].map((opt) => (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, sleepHoursHabit: opt.val as any }))}
                        className={`p-3 rounded-xl text-xs border text-center transition-all cursor-pointer ${formData.sleepHoursHabit === opt.val
                          ? 'border-[#7654B5] bg-[#EDE4FA] text-[#7654B5] font-semibold text-[#7654B5]'
                          : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#D5C7C9]'
                          }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-[#30243D]">
                    17b. How would you describe the quality of your sleep?
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      { label: 'Deep and restful — wake up feeling energized', val: 'restful' },
                      { label: 'Fair — occasional waking or takes a while to fall asleep', val: 'fair' },
                      { label: 'Restless — frequently wake up, toss and turn, or insomnia', val: 'frequently_disrupted' },
                    ].map((opt) => (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, sleepQualityHabit: opt.val as any }))}
                        className={`p-3 rounded-xl text-xs border text-center transition-all cursor-pointer ${formData.sleepQualityHabit === opt.val
                          ? 'border-[#7654B5] bg-[#EDE4FA] text-[#7654B5] font-semibold text-[#7654B5]'
                          : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#D5C7C9]'
                          }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Q18: Stress Level */}
              <div className="space-y-2 pt-2 border-t border-[#E4DCEB]">
                <label className="block text-xs font-bold text-[#30243D]">
                  18. How would you describe your typical daily stress level?
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { label: 'Low — mostly calm and manageable', val: 'low_manageable' },
                    { label: 'Moderate — normal everyday ups and downs', val: 'moderate' },
                    { label: 'High — frequently stressed or overwhelmed', val: 'high_persistent' },
                    { label: 'Very high — constant, severe stress', val: 'severe_chronic' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, stressLevelCurrent: opt.val as any }))}
                      className={`p-3 rounded-xl text-xs border text-center transition-all cursor-pointer ${formData.stressLevelCurrent === opt.val
                        ? 'border-[#7654B5] bg-[#EDE4FA] text-[#7654B5] font-semibold text-[#7654B5]'
                        : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#D5C7C9]'
                        }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Q19: Physical Activity */}
              <div className="space-y-2 pt-2 border-t border-[#E4DCEB]">
                <label className="block text-xs font-bold text-[#30243D]">
                  19. How much exercise or physical activity do you usually get in a week?
                </label>
                <div className="space-y-2">
                  {[
                    { label: 'Very little — mostly sitting, less than 30 minutes of exercise a week', val: 'sedentary_under_30m' },
                    { label: 'Light activity 1–2 days a week (casual walking, gentle stretching, or yoga)', val: 'light_1_2_days' },
                    { label: 'Moderate exercise 3–4 days a week (brisk walking, swimming, gym, or cycling)', val: 'moderate_3_4_days' },
                    { label: 'Very active 5+ days a week (regular workouts, strength training, or sports)', val: 'active_5_plus_days' },
                    { label: 'Prefer not to answer', val: 'prefer_not_to_say' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, physicalActivityLevel: opt.val as any }))}
                      className={`w-full p-3 rounded-xl text-xs font-medium border text-left transition-all cursor-pointer ${formData.physicalActivityLevel === opt.val
                        ? 'border-[#7654B5] bg-[#EDE4FA] text-[#7654B5] font-semibold text-[#7654B5]'
                        : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#D5C7C9]'
                        }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Q20: Dietary Pattern */}
              <div className="space-y-2 pt-2 border-t border-[#E4DCEB]">
                <label className="block text-xs font-bold text-[#30243D]">
                  20. How would you describe the way you usually eat?
                </label>
                <div className="space-y-2">
                  {[
                    { label: 'Balanced meals (vegetables, proteins, whole grains, and healthy fats)', val: 'balanced_whole_foods' },
                    { label: 'Low-sugar or Mediterranean style (olive oil, nuts, beans, veggies, and fish)', val: 'mediterranean_low_gi' },
                    { label: 'Plant-based (vegetarian or vegan)', val: 'plant_based' },
                    { label: 'Convenience foods, sweets, sugary snacks, or frequently skipped meals', val: 'frequent_processed_skipped' },
                    { label: 'Specific dietary needs (such as gluten-free or dairy-free)', val: 'specific_restrictions' },
                    { label: 'No set routine / Prefer not to say', val: 'prefer_not_to_say' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, eatingPattern: opt.val as any }))}
                      className={`w-full p-3 rounded-xl text-xs font-medium border text-left transition-all cursor-pointer ${formData.eatingPattern === opt.val
                        ? 'border-[#7654B5] bg-[#EDE4FA] text-[#7654B5] font-semibold text-[#7654B5]'
                        : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#D5C7C9]'
                        }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Navigation */}
              <div className="pt-4 flex items-center justify-between border-t border-[#E4DCEB]">
                <button
                  onClick={() => setCurrentStep(4)}
                  className="px-4 py-2.5 rounded-xl border border-[#E4DCEB] text-xs font-semibold text-[#675A72] hover:bg-[#FAF8F5] flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <button
                  onClick={() => setCurrentStep(6)}
                  className="px-6 py-2.5 rounded-xl bg-[#7654B5] text-white text-xs font-semibold shadow-xs hover:bg-[#65449F] flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Review Assessment</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 6: REVIEW STEP BEFORE SUBMISSION */}
          {currentStep === 6 && (
            <div className="p-5 sm:p-6 rounded-[10px] bg-white border border-[#E4DCEB] space-y-6 animate-in fade-in">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E7F3EF] text-[11px] font-bold text-[#204F43] uppercase tracking-wider">
                  Step 6 of 6 · Review Your Answers
                </div>
                <h2 className="text-2xl font-bold text-[#30243D]">
                  Review Your Answers
                </h2>
                <p className="text-xs text-[#675A72]">
                  Take a quick look at your answers below to make sure everything looks right before seeing your results.
                </p>
              </div>

              {/* Section Summary Cards with Edit Shortcuts */}
              <div className="space-y-4">

                {/* Card 1: Profile & Measurements */}
                <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E4DCEB] flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#675A72]">Part 1 · About You</span>
                    <div className="text-xs font-bold text-[#30243D]">
                      Age: {formData.age > 0 ? formData.age : 'Not specified'} · First period: {formData.menarcheStatus === 'not_started' ? 'Not started' : formData.menarcheStatus === 'not_sure' ? 'Not sure' : formData.menarcheAge > 0 ? formData.menarcheAge + ' yrs' : 'Not specified'} · BMI: {formData.heightCm > 0 && formData.weightKg > 0 ? `${bmiProfile.bmiValue} (${bmiProfile.category})` : 'Pending measurements'}
                    </div>
                    <div className="text-[11px] text-[#675A72]">
                      Recent weight: {formData.weightChangeRecentMonths ? formData.weightChangeRecentMonths.replace(/_/g, ' ') : 'Not selected'}
                    </div>
                  </div>
                  <button
                    onClick={() => setCurrentStep(1)}
                    className="px-3 py-1.5 rounded-lg border border-[#E4DCEB] bg-white text-xs text-[#7654B5] font-bold hover:bg-[#EDE4FA] flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                </div>

                {/* Card 2: Menstrual Patterns */}
                <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E4DCEB] flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#675A72]">Part 2 · Your Period</span>
                    <div className="text-xs font-bold text-[#30243D]">
                      Regularity: {formData.cycleRegularity ? formData.cycleRegularity.replace(/_/g, ' ') : 'Not selected'} · Length: {formData.cycleLengthDays > 0 ? `${formData.cycleLengthDays} days` : 'Not specified'}
                    </div>
                    <div className="text-[11px] text-[#675A72]">
                      Gaps: {formData.missedPeriodsGaps ? formData.missedPeriodsGaps.replace(/_/g, ' ') : 'Not selected'} · Trend: {formData.patternsChangedOverTime ? formData.patternsChangedOverTime.replace(/_/g, ' ') : 'Not selected'}
                    </div>
                  </div>
                  <button
                    onClick={() => setCurrentStep(2)}
                    className="px-3 py-1.5 rounded-lg border border-[#E4DCEB] bg-white text-xs text-[#7654B5] font-bold hover:bg-[#EDE4FA] flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                </div>

                {/* Card 3: Relevant Symptoms */}
                <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E4DCEB] flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#675A72]">Part 3 · Skin & Hair Signs</span>
                    <div className="text-xs font-bold text-[#30243D]">
                      Acne: {formData.acneExperience ? formData.acneExperience.replace(/_/g, ' ') : 'Not selected'} · Unwanted hair: {formData.facialBodyHair ? formData.facialBodyHair.replace(/_/g, ' ') : 'Not selected'}
                    </div>
                    <div className="text-[11px] text-[#675A72]">
                      Hair thinning: {formData.scalpThinning ? formData.scalpThinning.replace(/_/g, ' ') : 'Not selected'} · Prior check: {formData.priorPCOSEvaluation ? formData.priorPCOSEvaluation.replace(/_/g, ' ') : 'Not selected'}
                    </div>
                  </div>
                  <button
                    onClick={() => setCurrentStep(3)}
                    className="px-3 py-1.5 rounded-lg border border-[#E4DCEB] bg-white text-xs text-[#7654B5] font-bold hover:bg-[#EDE4FA] flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                </div>

                {/* Card 4: Medical & Family History */}
                <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E4DCEB] flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#675A72]">Part 4 · Health & Family</span>
                    <div className="text-xs font-bold text-[#30243D]">
                      Blood sugar history: {formData.bloodGlucoseMetabolic ? formData.bloodGlucoseMetabolic.replace(/_/g, ' ') : 'Not selected'}
                    </div>
                    <div className="text-[11px] text-[#675A72]">
                      Family: {formData.familyPCOSDiabetes ? formData.familyPCOSDiabetes.replace(/_/g, ' ') : 'Not selected'}
                    </div>
                  </div>
                  <button
                    onClick={() => setCurrentStep(4)}
                    className="px-3 py-1.5 rounded-lg border border-[#E4DCEB] bg-white text-xs text-[#7654B5] font-bold hover:bg-[#EDE4FA] flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                </div>

                {/* Card 5: Lifestyle & Wellbeing */}
                <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E4DCEB] flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#675A72]">Part 5 · Daily Habits (Zero Score Impact)</span>
                    <div className="text-xs font-bold text-[#30243D]">
                      Sleep: {formData.sleepHoursHabit ? formData.sleepHoursHabit.replace(/_/g, ' ') + ' hrs' : 'Not selected'} ({formData.sleepQualityHabit ? formData.sleepQualityHabit : 'Not specified'}) · Stress: {formData.stressLevelCurrent ? formData.stressLevelCurrent : 'Not selected'}
                    </div>
                    <div className="text-[11px] text-[#675A72]">
                      Activity: {formData.physicalActivityLevel ? formData.physicalActivityLevel.replace(/_/g, ' ') : 'Not selected'} · Eating: {formData.eatingPattern ? formData.eatingPattern.replace(/_/g, ' ') : 'Not selected'}
                    </div>
                  </div>
                  <button
                    onClick={() => setCurrentStep(5)}
                    className="px-3 py-1.5 rounded-lg border border-[#E4DCEB] bg-white text-xs text-[#7654B5] font-bold hover:bg-[#EDE4FA] flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                </div>
              </div>

              {/* Mandatory Disclaimer Acknowledgement */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#EDE4FA] border border-[#E4DCEB] space-y-3">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#7654B5] shrink-0 mt-0.5" />
                  <div className="space-y-1 text-xs">
                    <div className="font-bold text-[#30243D]">Mandatory Medical Disclaimer</div>
                    <p className="text-[#675A72] leading-relaxed">
                      {MANDATORY_ASSESSMENT_DISCLAIMER}
                    </p>
                  </div>
                </div>

                <label className="flex items-center gap-2.5 pt-2 border-t border-[#E4DCEB] cursor-pointer text-xs font-semibold text-[#30243D]">
                  <input
                    type="checkbox"
                    checked={acknowledgedDisclaimer}
                    onChange={(e) => setAcknowledgedDisclaimer(e.target.checked)}
                    className="w-4 h-4 rounded border-[#C3B4BA] text-[#7654B5] focus:ring-[#7654B5]"
                  />
                  <span>I understand this assessment provides helpful educational guidance and does not replace a doctor's diagnosis.</span>
                </label>
              </div>

              {submitError && (
                <div
                  ref={errorBannerRef}
                  role="alert"
                  tabIndex={-1}
                  className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium flex items-center gap-2 focus:outline-none"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              {/* Final Action Controls */}
              <div className="pt-4 flex items-center justify-between border-t border-[#E4DCEB]">
                <button
                  onClick={() => setCurrentStep(5)}
                  className="px-4 py-2.5 rounded-xl border border-[#E4DCEB] text-xs font-semibold text-[#30243D] hover:bg-[#FAF8F5] flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Previous Step</span>
                </button>

                <button
                  onClick={handleSubmitAssessment}
                  disabled={!acknowledgedDisclaimer}
                  className={`px-8 py-3 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${acknowledgedDisclaimer
                    ? 'bg-[#7654B5] text-white hover:bg-[#65449F]'
                    : 'bg-[#E4DCEB] text-[#675A72] cursor-not-allowed opacity-70'
                    }`}
                >
                  <span>Submit & Generate Results</span>
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
