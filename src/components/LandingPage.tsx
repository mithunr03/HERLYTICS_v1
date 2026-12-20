import React from 'react';
import { AppScreen } from '../types';
import { BrandLogo } from './BrandLogo';
import {
  ShieldCheck,
  ArrowRight,
  Calendar,
  Utensils,
  BookOpen,
  Activity,
  CheckCircle2,
  ClipboardCheck,
} from 'lucide-react';

interface LandingPageProps {
  setScreen: (screen: AppScreen) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ setScreen }) => {
  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#30243D]">
      {/* HERO SECTION */}
      <section className="py-14 lg:py-24 px-4 sm:px-6 lg:px-8 max-w-[1320px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#EDE4FA] border border-[#E4DCEB] text-xs font-medium text-[#65449F]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#7654B5]" />
              <span>Evidence-Informed Women&apos;s Preventive Health</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[40px] font-semibold tracking-tight text-[#30243D] leading-[1.15]">
              Clearer hormonal insights, built for everyday decisions.
            </h1>

            <p className="text-base text-[#675A72] max-w-2xl leading-relaxed">
              HerLytics combines structured PCOS symptom screening, cycle
              tracking, and hormone-supportive nutrition in a private,
              non-diagnostic workspace designed for clarity.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                onClick={() => setScreen('signup')}
                className="px-5 py-2.5 rounded-lg bg-[#7654B5] text-white font-semibold text-sm hover:bg-[#65449F] transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Create Free Account</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => setScreen('login')}
                className="px-5 py-2.5 rounded-lg bg-white text-[#30243D] font-semibold text-sm border border-[#E4DCEB] hover:bg-[#EDE4FA] transition-colors cursor-pointer"
              >
                Sign In
              </button>
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#675A72]">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#7654B5]" /> Encrypted
                server storage
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#7654B5]" /> 2023 Monash
                guideline aligned
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#7654B5]" /> Full data
                export &amp; deletion
              </span>
            </div>
          </div>

          {/* Right Column: Restrained Clinical Summary Preview */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-[10px] border border-[#E4DCEB] p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E4DCEB] pb-3">
                <div>
                  <div className="text-xs font-medium text-[#675A72]">
                    Example Screening Output
                  </div>
                  <div className="text-base font-semibold text-[#30243D] mt-0.5">
                    Structured Clinical Context
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-md bg-[#EDE4FA] text-[#65449F] text-xs font-medium border border-[#E4DCEB]">
                  Non-Diagnostic
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-[#FAF8F5] border border-[#E4DCEB] space-y-1">
                  <div className="text-[11px] font-medium text-[#675A72]">
                    Wellness Score
                  </div>
                  <div className="text-2xl font-semibold text-[#30243D] tabular-nums">
                    84 <span className="text-xs text-[#675A72]">/ 100</span>
                  </div>
                  <div className="text-[11px] text-[#675A72] font-medium">
                    Daily rhythm index
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-[#FAF8F5] border border-[#E4DCEB] space-y-1">
                  <div className="text-[11px] font-medium text-[#675A72]">
                    Risk Screening
                  </div>
                  <div className="text-2xl font-semibold text-[#30243D] tabular-nums">
                    28 <span className="text-xs text-[#675A72]">/ 100</span>
                  </div>
                  <div className="text-[11px] text-[#7654B5] font-medium">
                    Lower estimated risk
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-xs text-[#675A72]">
                <div className="flex items-center justify-between py-2 border-b border-[#E4DCEB]">
                  <span>Ovulatory Pattern Weighting</span>
                  <span className="font-semibold text-[#30243D] tabular-nums">
                    0–40 pts
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-[#E4DCEB]">
                  <span>Clinical Androgen Signs</span>
                  <span className="font-semibold text-[#30243D] tabular-nums">
                    0–40 pts
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span>Lifestyle Habits (Guidance Only)</span>
                  <span className="font-semibold text-[#7654B5] tabular-nums">
                    0 pts
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CORE CAPABILITIES */}
      <section
        id="trust-section"
        className="py-12 bg-white border-y border-[#E4DCEB]"
      >
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-8">
          <div className="max-w-2xl space-y-1.5">
            <span className="text-xs font-semibold text-[#7654B5]">
              Platform Architecture
            </span>
            <h2 className="text-2xl font-semibold text-[#30243D]">
              Four integrated tools for preventive clarity
            </h2>
            <p className="text-sm text-[#675A72]">
              Built around transparent scoring, longitudinal cycle logging, and
              evidence-informed nutrition.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="p-5 rounded-[10px] bg-[#FAF8F5] border border-[#E4DCEB] space-y-2.5">
              <ClipboardCheck className="w-[18px] h-[18px] text-[#7654B5]" />
              <h3 className="font-semibold text-base text-[#30243D]">
                Guided Risk Screening
              </h3>
              <p className="text-sm text-[#675A72] leading-relaxed">
                20-question screening aligned with the 2023 International PCOS
                Guideline, with downloadable PDF summaries for your doctor.
              </p>
            </div>

            <div className="p-5 rounded-[10px] bg-[#FAF8F5] border border-[#E4DCEB] space-y-2.5">
              <Calendar className="w-[18px] h-[18px] text-[#7654B5]" />
              <h3 className="font-semibold text-base text-[#30243D]">
                Cycle &amp; Ovulation Log
              </h3>
              <p className="text-sm text-[#675A72] leading-relaxed">
                Record period dates, flow intensity, mood, and symptoms with
                transparent cycle-length and fertile window estimates.
              </p>
            </div>

            <div className="p-5 rounded-[10px] bg-[#FAF8F5] border border-[#E4DCEB] space-y-2.5">
              <Utensils className="w-[18px] h-[18px] text-[#7654B5]" />
              <h3 className="font-semibold text-base text-[#30243D]">
                Calibrated Nutrition
              </h3>
              <p className="text-sm text-[#675A72] leading-relaxed">
                Explore curated hormone-supportive recipes and a 753-item
                regional Indian food library with allergen and macro filters.
              </p>
            </div>

            <div className="p-5 rounded-[10px] bg-[#FAF8F5] border border-[#E4DCEB] space-y-2.5">
              <BookOpen className="w-[18px] h-[18px] text-[#7654B5]" />
              <h3 className="font-semibold text-base text-[#30243D]">
                Evidence Hub &amp; Vitality
              </h3>
              <p className="text-sm text-[#675A72] leading-relaxed">
                Track sleep and hydration patterns alongside plain-language
                guides on cycle physiology and metabolic health.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* NON-DIAGNOSTIC COMMITMENT */}
      <section className="py-12 px-4 sm:px-6 max-w-[1320px] mx-auto">
        <div className="p-5 sm:p-6 rounded-[10px] bg-[#EDE4FA]/60 border border-[#E4DCEB] flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start gap-4 max-w-3xl">
            <Activity className="w-5 h-5 text-[#7654B5] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-[#30243D]">
                Awareness and Preparation, Not Medical Diagnosis
              </h3>
              <p className="text-xs sm:text-sm text-[#675A72] leading-relaxed">
                HerLytics provides educational screening indicators and habit
                tracking to help you prepare for clinical conversations. Always
                consult a qualified healthcare professional for medical
                diagnosis or treatment.
              </p>
            </div>
          </div>

          <button
            onClick={() => setScreen('signup')}
            className="px-5 py-2.5 rounded-lg bg-[#7654B5] text-white text-xs font-semibold hover:bg-[#65449F] transition-colors shrink-0 cursor-pointer"
          >
            Start Assessment
          </button>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="py-8 border-t border-[#E4DCEB] bg-white text-xs text-[#675A72]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandLogo variant="horizontal" size="sm" />
          <div className="text-[11px] text-[#675A72]">
            © 2026 HerLytics. Preventive women&apos;s health companion.
          </div>
        </div>
      </footer>
    </div>
  );
};
