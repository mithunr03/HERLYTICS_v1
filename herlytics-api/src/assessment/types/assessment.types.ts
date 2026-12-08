export type AppScreenTarget =
  | 'cycle'
  | 'nutrition'
  | 'education'
  | 'risk_result';

export type ScreeningCategoryType =
  | 'routine_monitoring'
  | 'discuss_with_doctor'
  | 'clinical_evaluation_recommended'
  | 'established_diagnosis';

export interface NextStepAction {
  title: string;
  badge: string;
  detail: string;
  screenTarget: AppScreenTarget;
  iconName: string;
}

export interface ScoreBreakdownItem {
  domain: string;
  score: number;
  maxScore: number;
  contributingFactors: string[];
  rationale: string;
}

export interface AssessmentDataInput {
  age: number;
  ageGroup?: '<18' | '18-24' | '25-29' | '30-34' | '35-39' | '40+';
  menarcheAge: number;
  menarcheStatus?: 'started' | 'not_started' | 'not_sure';
  yearsSinceMenarche?: number;
  heightCm: number;
  weightKg: number;
  weightChangeRecentMonths:
    | 'stable'
    | 'gain_unintentional'
    | 'loss_unintentional'
    | 'intentional'
    | 'not_sure';
  bmi: number;
  bmiCategory?: string;
  bmiAdolescentNote?: string;

  cycleRegularity:
    | 'regular'
    | 'somewhat_irregular'
    | 'frequent_missed'
    | 'unpredictable_absent'
    | 'not_sure';
  cycleLengthDays: number;
  cycleLengthCategory?:
    | 'normal_21_35'
    | 'short_under_21'
    | 'long_36_45'
    | 'very_long_46_90'
    | 'absent_over_90'
    | 'varies_widely'
    | 'not_sure';
  missedPeriodsGaps:
    | 'no_gaps_over_35'
    | 'gaps_35_to_90'
    | 'absent_over_90'
    | 'contraception_stops_bleeding'
    | 'not_sure';
  patternsChangedOverTime:
    | 'always_regular'
    | 'always_irregular'
    | 'was_regular_now_irregular'
    | 'was_irregular_now_regular'
    | 'not_sure';
  bleedingDurationDays?: number;
  bleedingFlow?: 'light' | 'moderate' | 'heavy' | 'very_heavy';
  periodsPerYear?: '<4' | '4-8' | '9-12' | 'not_sure';

  acneExperience:
    | 'none_occasional'
    | 'mild_period'
    | 'moderate_jawline'
    | 'severe_cystic'
    | 'prefer_not_to_say';
  acneDuration?:
    | 'under_6_months'
    | '6_to_12_months'
    | 'over_1_year'
    | 'since_adolescence';
  facialBodyHair:
    | 'none_peach_fuzz'
    | 'mild_few_hairs'
    | 'moderate_chin_chest_abdomen'
    | 'significant_frequent_removal'
    | 'prefer_not_to_say';
  hairProgression?: 'gradual_years' | 'sudden_months' | 'not_sure';
  scalpThinning:
    | 'none_normal'
    | 'mild_widening_part'
    | 'noticeable_crown_diffuse'
    | 'significant_shedding'
    | 'not_sure';
  scalpThinningDuration?:
    | 'persistent_over_6mo'
    | 'recent_under_6mo'
    | 'not_sure';
  priorPCOSEvaluation:
    | 'none'
    | 'evaluated_no_diagnosis'
    | 'formally_diagnosed_pcos'
    | 'evaluated_other_condition'
    | 'not_sure';
  pcosDiagnosisStatus?:
    | 'recent_under_2yr'
    | 'over_2yr'
    | 'in_active_care'
    | 'not_in_care';

  symptoms?: {
    acne: boolean;
    facialHair: boolean;
    hairLoss: boolean;
    weightGain: boolean;
    moodSwings: boolean;
    fatigue: boolean;
    pelvicPain: boolean;
    darkPatches: boolean;
  };
  androgenLevels?: {
    facialHairSeverity:
      | 'none'
      | 'mild'
      | 'moderate'
      | 'significant'
      | 'not_sure';
    acneSeverity: 'none' | 'mild_occasional' | 'persistent_cystic' | 'not_sure';
    hairThinningSeverity:
      | 'none'
      | 'mild_part'
      | 'noticeable_diffuse'
      | 'not_sure';
  };

  bloodGlucoseMetabolic:
    | 'normal_tested'
    | 'prediabetes_impaired_glucose'
    | 'type_2_diabetes'
    | 'gestational_diabetes'
    | 'elevated_bp_lipids'
    | 'never_tested_not_sure'
    | 'prefer_not_to_say';
  familyPCOSDiabetes:
    | 'first_degree_pcos'
    | 'family_type2_diabetes'
    | 'both_pcos_and_diabetes'
    | 'neither'
    | 'not_sure';
  medicalConditionsMedications: {
    onHormonalBirthControl: boolean;
    birthControlType?:
      | 'combined_pill'
      | 'progestin_minipill'
      | 'hormonal_iud'
      | 'implant_injection'
      | 'other_not_sure';
    hasThyroidCondition: boolean;
    hasElevatedProlactin: boolean;
    hasRecentAcuteStressOrWeightLoss: boolean;
    noneOfAbove: boolean;
    notSureOrPreferNotToSay: boolean;
  };

  metabolicHealth?: {
    glucoseHistory:
      | 'normal'
      | 'prediabetes'
      | 'diabetes'
      | 'gestational'
      | 'never_tested'
      | 'not_sure';
    darkenedSkinFolds: 'yes' | 'no' | 'not_sure';
    bloodPressureOrLipids: 'normal' | 'elevated' | 'never_tested' | 'not_sure';
  };
  familyHistoryDetails?: {
    familyPCOS: 'yes' | 'no' | 'not_sure';
    familyType2Diabetes: 'yes' | 'no' | 'not_sure';
    familyCardiovascular: 'yes' | 'no' | 'not_sure';
  };
  healthBackground?: {
    familyPCOS: boolean;
    familyDiabetes: boolean;
    familyThyroid: boolean;
    previousClinicalCheck: boolean;
  };
  medicalHistory?: {
    onHormonalContraception: 'yes' | 'no' | 'not_sure';
    contraceptionType?:
      | 'combined_pill'
      | 'progestin_only'
      | 'hormonal_iud'
      | 'implant'
      | 'other'
      | 'none';
    contraceptionReason?: 'contraception' | 'manage_symptoms' | 'both';
    thyroidCondition: 'none' | 'hypothyroid' | 'hyperthyroid' | 'not_sure';
    elevatedProlactin: 'yes' | 'no' | 'not_sure';
    extremeStressOrWeightChange: boolean;
  };

  sleepHoursHabit: 'under_6' | '6_to_7' | '7_to_8_5' | 'over_9';
  sleepQualityHabit: 'restful' | 'fair' | 'frequently_disrupted';
  stressLevelCurrent:
    | 'low_manageable'
    | 'moderate'
    | 'high_persistent'
    | 'severe_chronic';
  physicalActivityLevel:
    | 'sedentary_under_30m'
    | 'light_1_2_days'
    | 'moderate_3_4_days'
    | 'active_5_plus_days'
    | 'prefer_not_to_say';
  eatingPattern:
    | 'balanced_whole_foods'
    | 'mediterranean_low_gi'
    | 'plant_based'
    | 'frequent_processed_skipped'
    | 'specific_restrictions'
    | 'no_pattern'
    | 'prefer_not_to_say';
  eatingRestrictionsNotes?: string;

  lifestyle?: {
    sleepHours: number;
    waterLiters: number;
    exerciseFrequency: 'never' | '1-2_times' | '3-4_times' | '5+_times';
    stressLevel: 'low' | 'moderate' | 'high' | 'severe';
    sugarIntake: 'low' | 'moderate' | 'high';
  };
  lifestyleWellbeing?: {
    sleepQuality: 'restful' | 'fair' | 'frequently_disrupted';
    dietaryFocus: 'whole_foods' | 'balanced' | 'frequent_processed' | 'not_sure';
  };
}

export interface RiskPredictionResultOutput {
  scorePercentage: number;
  numericScreeningScore: number;
  riskCategory:
    | 'Lower estimated risk'
    | 'Moderate estimated risk'
    | 'Elevated estimated risk';
  screeningCategory: ScreeningCategoryType;
  categoryTitle: string;
  categorySubtitle: string;
  summary: string;
  keyFactors: string[];
  recommendations: {
    nutrition: string[];
    lifestyle: string[];
    medical: string[];
  };
  timestamp: string;
  lastUpdatedTimestamp: string;
  isLatestSavedResponses: boolean;

  scoreBreakdown: {
    ovulatory: ScoreBreakdownItem;
    androgen: ScoreBreakdownItem;
    metabolic: ScoreBreakdownItem;
    lifestyle: ScoreBreakdownItem;
    totalScore: number;
    maxTotalScore: number;
  };

  scoringMethodology: {
    framework: string;
    ovulatoryPoints: number;
    androgenPoints: number;
    metabolicPoints: number;
    lifestylePoints: number;
    totalClinicalScore: number;
    guidelineIndexScale: string;
    missingDataNote: string;
    confounderNotes: string[];
    adolescentNote?: string;
    weightNeutralityDeclaration: string;
  };

  reportedAnswersSummary: {
    ageAndMenarche: string;
    bmiSummary: string;
    cyclePatternSummary: string;
    androgenSymptomsSummary: string;
    medicalMetabolicSummary: string;
    lifestyleSummary: string;
  };

  factorsToDiscuss: {
    category: string;
    observation: string;
    suggestedQuestions: string[];
  }[];

  lifestyleWellnessOverview: {
    sleepSummary: string;
    stressSummary: string;
    activitySummary: string;
    nutritionSummary: string;
    distinctionNote: string;
  };

  featureConnections: {
    cycleTracker: NextStepAction;
    nutritionPlanner: NextStepAction;
    lifestyleEducation: NextStepAction;
    clinicalEvaluation: NextStepAction;
  };

  screeningSummary: {
    cyclePatternStatus: string;
    androgenStatus: string;
    metabolicStatus: string;
    confoundingFactors: string[];
  };

  evaluationGuidance: {
    recommendationLevel:
      | 'routine_monitoring'
      | 'discuss_with_doctor'
      | 'clinical_evaluation_recommended';
    guidanceTitle: string;
    guidanceExplanation: string;
    suggestedDoctorQuestions: string[];
    relevantClinicalTests: string[];
  };

  personalizedRecommendations: {
    nutritionFocus: string[];
    lifestyleFocus: string[];
    trackingPlan: string[];
    educationalTopicIds: string[];
  };

  disclaimer: string;
}
