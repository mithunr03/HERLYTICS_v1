import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { AssessmentDataInput } from '../types/assessment.types';

class SymptomsDto {
  @IsBoolean() acne!: boolean;
  @IsBoolean() facialHair!: boolean;
  @IsBoolean() hairLoss!: boolean;
  @IsBoolean() weightGain!: boolean;
  @IsBoolean() moodSwings!: boolean;
  @IsBoolean() fatigue!: boolean;
  @IsBoolean() pelvicPain!: boolean;
  @IsBoolean() darkPatches!: boolean;
}

class AndrogenLevelsDto {
  @IsIn(['none', 'mild', 'moderate', 'significant', 'not_sure'])
  facialHairSeverity!: 'none' | 'mild' | 'moderate' | 'significant' | 'not_sure';

  @IsIn(['none', 'mild_occasional', 'persistent_cystic', 'not_sure'])
  acneSeverity!: 'none' | 'mild_occasional' | 'persistent_cystic' | 'not_sure';

  @IsIn(['none', 'mild_part', 'noticeable_diffuse', 'not_sure'])
  hairThinningSeverity!: 'none' | 'mild_part' | 'noticeable_diffuse' | 'not_sure';
}

class MedicalConditionsMedicationsDto {
  @IsBoolean()
  onHormonalBirthControl!: boolean;

  @IsOptional()
  @IsIn([
    'combined_pill',
    'progestin_minipill',
    'hormonal_iud',
    'implant_injection',
    'other_not_sure',
  ])
  birthControlType?:
    | 'combined_pill'
    | 'progestin_minipill'
    | 'hormonal_iud'
    | 'implant_injection'
    | 'other_not_sure';

  @IsBoolean() hasThyroidCondition!: boolean;
  @IsBoolean() hasElevatedProlactin!: boolean;
  @IsBoolean() hasRecentAcuteStressOrWeightLoss!: boolean;
  @IsBoolean() noneOfAbove!: boolean;
  @IsBoolean() notSureOrPreferNotToSay!: boolean;
}

class MetabolicHealthDto {
  @IsIn([
    'normal',
    'prediabetes',
    'diabetes',
    'gestational',
    'never_tested',
    'not_sure',
  ])
  glucoseHistory!:
    | 'normal'
    | 'prediabetes'
    | 'diabetes'
    | 'gestational'
    | 'never_tested'
    | 'not_sure';

  @IsIn(['yes', 'no', 'not_sure'])
  darkenedSkinFolds!: 'yes' | 'no' | 'not_sure';

  @IsIn(['normal', 'elevated', 'never_tested', 'not_sure'])
  bloodPressureOrLipids!: 'normal' | 'elevated' | 'never_tested' | 'not_sure';
}

class FamilyHistoryDetailsDto {
  @IsIn(['yes', 'no', 'not_sure']) familyPCOS!: 'yes' | 'no' | 'not_sure';
  @IsIn(['yes', 'no', 'not_sure']) familyType2Diabetes!: 'yes' | 'no' | 'not_sure';
  @IsIn(['yes', 'no', 'not_sure']) familyCardiovascular!: 'yes' | 'no' | 'not_sure';
}

class HealthBackgroundDto {
  @IsBoolean() familyPCOS!: boolean;
  @IsBoolean() familyDiabetes!: boolean;
  @IsBoolean() familyThyroid!: boolean;
  @IsBoolean() previousClinicalCheck!: boolean;
}

class MedicalHistoryDto {
  @IsIn(['yes', 'no', 'not_sure'])
  onHormonalContraception!: 'yes' | 'no' | 'not_sure';

  @IsOptional()
  @IsIn([
    'combined_pill',
    'progestin_only',
    'hormonal_iud',
    'implant',
    'other',
    'none',
  ])
  contraceptionType?:
    | 'combined_pill'
    | 'progestin_only'
    | 'hormonal_iud'
    | 'implant'
    | 'other'
    | 'none';

  @IsOptional()
  @IsIn(['contraception', 'manage_symptoms', 'both'])
  contraceptionReason?: 'contraception' | 'manage_symptoms' | 'both';

  @IsIn(['none', 'hypothyroid', 'hyperthyroid', 'not_sure'])
  thyroidCondition!: 'none' | 'hypothyroid' | 'hyperthyroid' | 'not_sure';

  @IsIn(['yes', 'no', 'not_sure'])
  elevatedProlactin!: 'yes' | 'no' | 'not_sure';

  @IsBoolean()
  extremeStressOrWeightChange!: boolean;
}

class LifestyleDto {
  @IsNumber() @Min(0) @Max(24) sleepHours!: number;
  @IsNumber() @Min(0) @Max(20) waterLiters!: number;

  @IsIn(['never', '1-2_times', '3-4_times', '5+_times'])
  exerciseFrequency!: 'never' | '1-2_times' | '3-4_times' | '5+_times';

  @IsIn(['low', 'moderate', 'high', 'severe'])
  stressLevel!: 'low' | 'moderate' | 'high' | 'severe';

  @IsIn(['low', 'moderate', 'high'])
  sugarIntake!: 'low' | 'moderate' | 'high';
}

class LifestyleWellbeingDto {
  @IsIn(['restful', 'fair', 'frequently_disrupted'])
  sleepQuality!: 'restful' | 'fair' | 'frequently_disrupted';

  @IsIn(['whole_foods', 'balanced', 'frequent_processed', 'not_sure'])
  dietaryFocus!: 'whole_foods' | 'balanced' | 'frequent_processed' | 'not_sure';
}

export class SubmitAssessmentDto implements AssessmentDataInput {
  @IsInt()
  @Min(10)
  @Max(80)
  age!: number;

  @IsOptional()
  @IsIn(['<18', '18-24', '25-29', '30-34', '35-39', '40+'])
  ageGroup?: '<18' | '18-24' | '25-29' | '30-34' | '35-39' | '40+';

  @IsInt()
  @Min(0)
  @Max(30)
  menarcheAge!: number;

  @IsOptional()
  @IsIn(['started', 'not_started', 'not_sure'])
  menarcheStatus?: 'started' | 'not_started' | 'not_sure';

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(70)
  yearsSinceMenarche?: number;

  @IsNumber()
  @Min(100)
  @Max(250)
  heightCm!: number;

  @IsNumber()
  @Min(20)
  @Max(400)
  weightKg!: number;

  @IsIn([
    'stable',
    'gain_unintentional',
    'loss_unintentional',
    'intentional',
    'not_sure',
  ])
  weightChangeRecentMonths!:
    | 'stable'
    | 'gain_unintentional'
    | 'loss_unintentional'
    | 'intentional'
    | 'not_sure';

  @IsNumber()
  @Min(0)
  @Max(100)
  bmi!: number;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  bmiCategory?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  bmiAdolescentNote?: string;

  @IsIn([
    'regular',
    'somewhat_irregular',
    'frequent_missed',
    'unpredictable_absent',
    'not_sure',
  ])
  cycleRegularity!:
    | 'regular'
    | 'somewhat_irregular'
    | 'frequent_missed'
    | 'unpredictable_absent'
    | 'not_sure';

  @IsInt()
  @Min(0)
  @Max(365)
  cycleLengthDays!: number;

  @IsOptional()
  @IsIn([
    'normal_21_35',
    'short_under_21',
    'long_36_45',
    'very_long_46_90',
    'absent_over_90',
    'varies_widely',
    'not_sure',
  ])
  cycleLengthCategory?:
    | 'normal_21_35'
    | 'short_under_21'
    | 'long_36_45'
    | 'very_long_46_90'
    | 'absent_over_90'
    | 'varies_widely'
    | 'not_sure';

  @IsIn([
    'no_gaps_over_35',
    'gaps_35_to_90',
    'absent_over_90',
    'contraception_stops_bleeding',
    'not_sure',
  ])
  missedPeriodsGaps!:
    | 'no_gaps_over_35'
    | 'gaps_35_to_90'
    | 'absent_over_90'
    | 'contraception_stops_bleeding'
    | 'not_sure';

  @IsIn([
    'always_regular',
    'always_irregular',
    'was_regular_now_irregular',
    'was_irregular_now_regular',
    'not_sure',
  ])
  patternsChangedOverTime!:
    | 'always_regular'
    | 'always_irregular'
    | 'was_regular_now_irregular'
    | 'was_irregular_now_regular'
    | 'not_sure';

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(60)
  bleedingDurationDays?: number;

  @IsOptional()
  @IsIn(['light', 'moderate', 'heavy', 'very_heavy'])
  bleedingFlow?: 'light' | 'moderate' | 'heavy' | 'very_heavy';

  @IsOptional()
  @IsIn(['<4', '4-8', '9-12', 'not_sure'])
  periodsPerYear?: '<4' | '4-8' | '9-12' | 'not_sure';

  @IsIn([
    'none_occasional',
    'mild_period',
    'moderate_jawline',
    'severe_cystic',
    'prefer_not_to_say',
  ])
  acneExperience!:
    | 'none_occasional'
    | 'mild_period'
    | 'moderate_jawline'
    | 'severe_cystic'
    | 'prefer_not_to_say';

  @IsOptional()
  @IsIn([
    'under_6_months',
    '6_to_12_months',
    'over_1_year',
    'since_adolescence',
  ])
  acneDuration?:
    | 'under_6_months'
    | '6_to_12_months'
    | 'over_1_year'
    | 'since_adolescence';

  @IsIn([
    'none_peach_fuzz',
    'mild_few_hairs',
    'moderate_chin_chest_abdomen',
    'significant_frequent_removal',
    'prefer_not_to_say',
  ])
  facialBodyHair!:
    | 'none_peach_fuzz'
    | 'mild_few_hairs'
    | 'moderate_chin_chest_abdomen'
    | 'significant_frequent_removal'
    | 'prefer_not_to_say';

  @IsOptional()
  @IsIn(['gradual_years', 'sudden_months', 'not_sure'])
  hairProgression?: 'gradual_years' | 'sudden_months' | 'not_sure';

  @IsIn([
    'none_normal',
    'mild_widening_part',
    'noticeable_crown_diffuse',
    'significant_shedding',
    'not_sure',
  ])
  scalpThinning!:
    | 'none_normal'
    | 'mild_widening_part'
    | 'noticeable_crown_diffuse'
    | 'significant_shedding'
    | 'not_sure';

  @IsOptional()
  @IsIn(['persistent_over_6mo', 'recent_under_6mo', 'not_sure'])
  scalpThinningDuration?: 'persistent_over_6mo' | 'recent_under_6mo' | 'not_sure';

  @IsIn([
    'none',
    'evaluated_no_diagnosis',
    'formally_diagnosed_pcos',
    'evaluated_other_condition',
    'not_sure',
  ])
  priorPCOSEvaluation!:
    | 'none'
    | 'evaluated_no_diagnosis'
    | 'formally_diagnosed_pcos'
    | 'evaluated_other_condition'
    | 'not_sure';

  @IsOptional()
  @IsIn(['recent_under_2yr', 'over_2yr', 'in_active_care', 'not_in_care'])
  pcosDiagnosisStatus?:
    | 'recent_under_2yr'
    | 'over_2yr'
    | 'in_active_care'
    | 'not_in_care';

  @IsOptional()
  @ValidateNested()
  @Type(() => SymptomsDto)
  symptoms?: SymptomsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => AndrogenLevelsDto)
  androgenLevels?: AndrogenLevelsDto;

  @IsIn([
    'normal_tested',
    'prediabetes_impaired_glucose',
    'type_2_diabetes',
    'gestational_diabetes',
    'elevated_bp_lipids',
    'never_tested_not_sure',
    'prefer_not_to_say',
  ])
  bloodGlucoseMetabolic!:
    | 'normal_tested'
    | 'prediabetes_impaired_glucose'
    | 'type_2_diabetes'
    | 'gestational_diabetes'
    | 'elevated_bp_lipids'
    | 'never_tested_not_sure'
    | 'prefer_not_to_say';

  @IsIn([
    'first_degree_pcos',
    'family_type2_diabetes',
    'both_pcos_and_diabetes',
    'neither',
    'not_sure',
  ])
  familyPCOSDiabetes!:
    | 'first_degree_pcos'
    | 'family_type2_diabetes'
    | 'both_pcos_and_diabetes'
    | 'neither'
    | 'not_sure';

  @ValidateNested()
  @Type(() => MedicalConditionsMedicationsDto)
  medicalConditionsMedications!: MedicalConditionsMedicationsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => MetabolicHealthDto)
  metabolicHealth?: MetabolicHealthDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => FamilyHistoryDetailsDto)
  familyHistoryDetails?: FamilyHistoryDetailsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => HealthBackgroundDto)
  healthBackground?: HealthBackgroundDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => MedicalHistoryDto)
  medicalHistory?: MedicalHistoryDto;

  @IsIn(['under_6', '6_to_7', '7_to_8_5', 'over_9'])
  sleepHoursHabit!: 'under_6' | '6_to_7' | '7_to_8_5' | 'over_9';

  @IsIn(['restful', 'fair', 'frequently_disrupted'])
  sleepQualityHabit!: 'restful' | 'fair' | 'frequently_disrupted';

  @IsIn(['low_manageable', 'moderate', 'high_persistent', 'severe_chronic'])
  stressLevelCurrent!:
    | 'low_manageable'
    | 'moderate'
    | 'high_persistent'
    | 'severe_chronic';

  @IsIn([
    'sedentary_under_30m',
    'light_1_2_days',
    'moderate_3_4_days',
    'active_5_plus_days',
    'prefer_not_to_say',
  ])
  physicalActivityLevel!:
    | 'sedentary_under_30m'
    | 'light_1_2_days'
    | 'moderate_3_4_days'
    | 'active_5_plus_days'
    | 'prefer_not_to_say';

  @IsIn([
    'balanced_whole_foods',
    'mediterranean_low_gi',
    'plant_based',
    'frequent_processed_skipped',
    'specific_restrictions',
    'no_pattern',
    'prefer_not_to_say',
  ])
  eatingPattern!:
    | 'balanced_whole_foods'
    | 'mediterranean_low_gi'
    | 'plant_based'
    | 'frequent_processed_skipped'
    | 'specific_restrictions'
    | 'no_pattern'
    | 'prefer_not_to_say';

  @IsOptional()
  @IsString()
  @MaxLength(500)
  eatingRestrictionsNotes?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => LifestyleDto)
  lifestyle?: LifestyleDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => LifestyleWellbeingDto)
  lifestyleWellbeing?: LifestyleWellbeingDto;
}
