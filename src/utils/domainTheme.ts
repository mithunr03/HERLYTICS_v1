import { AppScreen, RiskPredictionResult } from '../types';

export type DomainKey =
  | 'dashboard'
  | 'wellness'
  | 'risk'
  | 'hydration'
  | 'cycle'
  | 'nutrition'
  | 'education'
  | 'account';

export interface DomainStyle {
  text: string;
  softBg: string;
  border: string;
  solidBg: string;
  solidHover: string;
  iconText: string;
  mutedIconText: string;
  ring: string;
}

export const DOMAIN_STYLES: Record<DomainKey, DomainStyle> = {
  dashboard: {
    text: 'text-[#612F40]',
    softBg: 'bg-[#F7EEF1]',
    border: 'border-[#E5CED6]',
    solidBg: 'bg-[#7A3E52]',
    solidHover: 'hover:bg-[#612F40]',
    iconText: 'text-[#7A3E52]',
    mutedIconText: 'text-[#9A7481]',
    ring: 'focus-visible:outline-[#7A3E52]',
  },
  wellness: {
    text: 'text-[#225447]',
    softBg: 'bg-[#EEF5F2]',
    border: 'border-[#CFE0D8]',
    solidBg: 'bg-[#2E6F5E]',
    solidHover: 'hover:bg-[#225447]',
    iconText: 'text-[#2E6F5E]',
    mutedIconText: 'text-[#6D9B8E]',
    ring: 'focus-visible:outline-[#2E6F5E]',
  },
  risk: {
    text: 'text-[#92400E]',
    softBg: 'bg-[#FEF5EA]',
    border: 'border-[#F5D9B8]',
    solidBg: 'bg-[#B45309]',
    solidHover: 'hover:bg-[#92400E]',
    iconText: 'text-[#B45309]',
    mutedIconText: 'text-[#C68B59]',
    ring: 'focus-visible:outline-[#B45309]',
  },
  hydration: {
    text: 'text-[#1E4E8C]',
    softBg: 'bg-[#EDF5FC]',
    border: 'border-[#CBE0F5]',
    solidBg: 'bg-[#2B6CB0]',
    solidHover: 'hover:bg-[#1E4E8C]',
    iconText: 'text-[#2B6CB0]',
    mutedIconText: 'text-[#6C99C9]',
    ring: 'focus-visible:outline-[#2B6CB0]',
  },
  cycle: {
    text: 'text-[#8F3550]',
    softBg: 'bg-[#FDF0F4]',
    border: 'border-[#F2D5DF]',
    solidBg: 'bg-[#B84A6A]',
    solidHover: 'hover:bg-[#8F3550]',
    iconText: 'text-[#B84A6A]',
    mutedIconText: 'text-[#C48296]',
    ring: 'focus-visible:outline-[#B84A6A]',
  },
  nutrition: {
    text: 'text-[#8F4F14]',
    softBg: 'bg-[#FDF4EA]',
    border: 'border-[#F3DEC5]',
    solidBg: 'bg-[#B4691E]',
    solidHover: 'hover:bg-[#8F4F14]',
    iconText: 'text-[#B4691E]',
    mutedIconText: 'text-[#C59360]',
    ring: 'focus-visible:outline-[#B4691E]',
  },
  education: {
    text: 'text-[#48386E]',
    softBg: 'bg-[#F3F0FA]',
    border: 'border-[#DED7F0]',
    solidBg: 'bg-[#5E4B8B]',
    solidHover: 'hover:bg-[#48386E]',
    iconText: 'text-[#5E4B8B]',
    mutedIconText: 'text-[#9184B3]',
    ring: 'focus-visible:outline-[#5E4B8B]',
  },
  account: {
    text: 'text-[#3F373B]',
    softBg: 'bg-[#F4F1F2]',
    border: 'border-[#E3DDE0]',
    solidBg: 'bg-[#5E5459]',
    solidHover: 'hover:bg-[#3F373B]',
    iconText: 'text-[#5E5459]',
    mutedIconText: 'text-[#8A8085]',
    ring: 'focus-visible:outline-[#5E5459]',
  },
};

export function getScreenDomain(screen: AppScreen): DomainKey {
  switch (screen) {
    case 'assessment':
    case 'risk_result':
      return 'risk';
    case 'cycle':
      return 'cycle';
    case 'lifestyle':
      return 'wellness';
    case 'nutrition':
    case 'recipes':
    case 'food_finder':
      return 'nutrition';
    case 'education':
      return 'education';
    case 'profile':
      return 'account';
    default:
      return 'dashboard';
  }
}

export interface RiskVisualTone {
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  barColor: string;
  accentText: string;
  label: string;
}

/**
 * Maps real screening category / score to a calm, non-alarming visual tone.
 * Red is strictly reserved for elevated / clinical consultation recommended states.
 */
export function getRiskVisualTone(
  riskResult?: Partial<RiskPredictionResult>,
  hasCompletedAssessment?: boolean
): RiskVisualTone {
  if (!hasCompletedAssessment) {
    return {
      badgeBg: 'bg-[#F4F1EE]',
      badgeBorder: 'border-[#E8E2DE]',
      badgeText: 'text-[#635B60]',
      barColor: 'bg-[#9E9599]',
      accentText: 'text-[#635B60]',
      label: 'Pending',
    };
  }

  const category = riskResult?.screeningCategory;
  const score = riskResult?.numericScreeningScore ?? riskResult?.scorePercentage ?? 0;

  if (category === 'clinical_evaluation_recommended' || score >= 60) {
    return {
      badgeBg: 'bg-[#FDF1F1]',
      badgeBorder: 'border-[#EED2D2]',
      badgeText: 'text-[#8A2C2C]',
      barColor: 'bg-[#B84242]',
      accentText: 'text-[#A63A3A]',
      label: 'Clinical Consultation Recommended',
    };
  }

  if (category === 'discuss_with_doctor' || score >= 30) {
    return {
      badgeBg: 'bg-[#FEF5EA]',
      badgeBorder: 'border-[#F5D9B8]',
      badgeText: 'text-[#92400E]',
      barColor: 'bg-[#D97706]',
      accentText: 'text-[#B45309]',
      label: 'Discussion Advised',
    };
  }

  if (category === 'established_diagnosis') {
    return {
      badgeBg: 'bg-[#F3F0FA]',
      badgeBorder: 'border-[#DED7F0]',
      badgeText: 'text-[#48386E]',
      barColor: 'bg-[#5E4B8B]',
      accentText: 'text-[#5E4B8B]',
      label: 'Established Diagnosis — Active Care',
    };
  }

  return {
    badgeBg: 'bg-[#EEF5F2]',
    badgeBorder: 'border-[#CFE0D8]',
    badgeText: 'text-[#225447]',
    barColor: 'bg-[#3B8470]',
    accentText: 'text-[#2E6F5E]',
    label: 'Routine / Lower Screening Range',
  };
}
