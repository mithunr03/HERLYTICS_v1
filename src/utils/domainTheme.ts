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
    text: 'text-[#503080]',
    softBg: 'bg-[#EDE4FA]',
    border: 'border-[#C8B8D8]',
    solidBg: 'bg-[#7654B5]',
    solidHover: 'hover:bg-[#65449F]',
    iconText: 'text-[#7654B5]',
    mutedIconText: 'text-[#756A7E]',
    ring: 'focus-visible:outline-[#7654B5]',
  },
  wellness: {
    text: 'text-[#23645F]',
    softBg: 'bg-[#DAF5F2]',
    border: 'border-[#B8E5DF]',
    solidBg: 'bg-[#23645F]',
    solidHover: 'hover:bg-[#1B4E4A]',
    iconText: 'text-[#23645F]',
    mutedIconText: 'text-[#4C8A84]',
    ring: 'focus-visible:outline-[#23645F]',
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
    softBg: 'bg-[#EDF6FF]',
    border: 'border-[#C8E7FF]',
    solidBg: 'bg-[#2B6CB0]',
    solidHover: 'hover:bg-[#1E4E8C]',
    iconText: 'text-[#2B6CB0]',
    mutedIconText: 'text-[#5A93CC]',
    ring: 'focus-visible:outline-[#7654B5]',
  },
  cycle: {
    text: 'text-[#833655]',
    softBg: 'bg-[#FCE2ED]',
    border: 'border-[#F2C3D7]',
    solidBg: 'bg-[#833655]',
    solidHover: 'hover:bg-[#6B2A44]',
    iconText: 'text-[#833655]',
    mutedIconText: 'text-[#B06C88]',
    ring: 'focus-visible:outline-[#7654B5]',
  },
  nutrition: {
    text: 'text-[#503080]',
    softBg: 'bg-[#F5F0FA]',
    border: 'border-[#D8BBFF]',
    solidBg: 'bg-[#7654B5]',
    solidHover: 'hover:bg-[#65449F]',
    iconText: 'text-[#7654B5]',
    mutedIconText: 'text-[#756A7E]',
    ring: 'focus-visible:outline-[#7654B5]',
  },
  education: {
    text: 'text-[#45458B]',
    softBg: 'bg-[#E7E7FF]',
    border: 'border-[#D0D1FF]',
    solidBg: 'bg-[#45458B]',
    solidHover: 'hover:bg-[#363670]',
    iconText: 'text-[#45458B]',
    mutedIconText: 'text-[#7272B5]',
    ring: 'focus-visible:outline-[#7654B5]',
  },
  account: {
    text: 'text-[#30243D]',
    softBg: 'bg-[#F5F0FA]',
    border: 'border-[#E4DCEB]',
    solidBg: 'bg-[#7654B5]',
    solidHover: 'hover:bg-[#65449F]',
    iconText: 'text-[#675A72]',
    mutedIconText: 'text-[#756A7E]',
    ring: 'focus-visible:outline-[#7654B5]',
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

export function getRiskVisualTone(
  riskResult?: Partial<RiskPredictionResult>,
  hasCompletedAssessment?: boolean
): RiskVisualTone {
  if (!hasCompletedAssessment) {
    return {
      badgeBg: 'bg-[#F5F0FA]',
      badgeBorder: 'border-[#E4DCEB]',
      badgeText: 'text-[#675A72]',
      barColor: 'bg-[#C8B8D8]',
      accentText: 'text-[#675A72]',
      label: 'Pending',
    };
  }

  const category = riskResult?.screeningCategory;
  const score = riskResult?.numericScreeningScore ?? riskResult?.scorePercentage ?? 0;

  if (category === 'clinical_evaluation_recommended' || score >= 60) {
    return {
      badgeBg: 'bg-[#FDF0F0]',
      badgeBorder: 'border-[#F0C8C8]',
      badgeText: 'text-[#992B2B]',
      barColor: 'bg-[#B83B3B]',
      accentText: 'text-[#992B2B]',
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
      badgeBg: 'bg-[#E7E7FF]',
      badgeBorder: 'border-[#D0D1FF]',
      badgeText: 'text-[#45458B]',
      barColor: 'bg-[#45458B]',
      accentText: 'text-[#45458B]',
      label: 'Established Diagnosis — Active Care',
    };
  }

  return {
    badgeBg: 'bg-[#DAF5F2]',
    badgeBorder: 'border-[#B8E5DF]',
    badgeText: 'text-[#23645F]',
    barColor: 'bg-[#23645F]',
    accentText: 'text-[#23645F]',
    label: 'Routine / Lower Screening Range',
  };
}
