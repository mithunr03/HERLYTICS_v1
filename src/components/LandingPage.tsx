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
    <div className="min-h-screen bg-[#FAF8F6] text-[#292329]">
      {/* HERO SECTION */}
      <section className="py-14 lg:py-24 px-4 sm:px-6 lg:px-8 max-w-[1320px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#F7E9EE] border border-[#E9E1E3] text-xs font-medium text-[#6F2D45]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#8B3A56]" />
              <span>Evidence-Informed Women&apos;s Preventive Health</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[#292329] leading-[1.18]">
              Clearer hormonal insights, built for everyday decisions.
            </h1>

            <p className="text-base text-[#6E6269] max-w-2xl leading-relaxed">
              HerLytics combines structured PCOS symptom screening, cycle
              tracking, and hormone-supportive nutrition in a private,
              non-diagnostic workspace designed for clarity.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                onClick={() => setScreen('signup')}
                className="px-6 py-3 rounded-lg bg-[#8B3A56] text-white font-semibold text-sm hover:bg-[#6F2D45] transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Create Free Account</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => setScreen('login')}
                className="px-6 py-3 rounded-lg bg-white text-[#292329] font-semibold text-sm border border-[#E9E1E3] hover:bg-[#F7E9EE] transition-colors cursor-pointer"
              >
                Sign In
              </button>
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#6E6269]">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#8B3A56]" /> Encrypted
                server storage
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#8B3A56]" /> 2023 Monash
                guideline aligned
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#8B3A56]" /> Full data
                export &amp; deletion
              </span>
            </div>
          </div>

          {/* Right Column: Restrained Clinical Summary Preview */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-xl border border-[#E9E1E3] p-6 space-y-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-[#E9E1E3] pb-4">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6269]">
                    Example Screening Output
                  </div>
                  <div className="text-sm font-semibold text-[#292329] mt-0.5">
                    Structured Clinical Context
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-md bg-[#F7E9EE] text-[#6F2D45] text-[11px] font-medium border border-[#E9E1E3]">
                  Non-Diagnostic
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-[#FAF8F6] border border-[#E9E1E3] space-y-1">
                  <div className="text-[11px] font-medium text-[#6E6269]">
                    Wellness Score
                  </div>
                  <div className="text-2xl font-semibold text-[#292329] tabular-nums">
                    84 <span className="text-xs text-[#6E6269]">/ 100</span>
                  </div>
                  <div className="text-[11px] text-[#6E6269] font-medium">
                    Daily rhythm index
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-[#FAF8F6] border border-[#E9E1E3] space-y-1">
                  <div className="text-[11px] font-medium text-[#6E6269]">
                    Risk Screening
                  </div>
                  <div className="text-2xl font-semibold text-[#292329] tabular-nums">
                    28 <span className="text-xs text-[#6E6269]">/ 100</span>
                  </div>
                  <div className="text-[11px] text-[#8B3A56] font-medium">
                    Lower estimated risk
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-xs text-[#6E6269]">
                <div className="flex items-center justify-between py-2 border-b border-[#E9E1E3]">
                  <span>Ovulatory Pattern Weighting</span>
                  <span className="font-semibold text-[#292329] tabular-nums">
                    0–40 pts
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-[#E9E1E3]">
                  <span>Clinical Androgen Signs</span>
                  <span className="font-semibold text-[#292329] tabular-nums">
                    0–40 pts
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span>Lifestyle Habits (Guidance Only)</span>
                  <span className="font-semibold text-[#8B3A56] tabular-nums">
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
        className="py-16 bg-white border-y border-[#E9E1E3]"
      >
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#8B3A56]">
              Platform Architecture
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#292329]">
              Four integrated tools for preventive clarity
            </h2>
            <p className="text-sm text-[#6E6269]">
              Built around transparent scoring, longitudinal cycle logging, and
              evidence-informed nutrition.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-6 rounded-xl bg-[#FAF8F6] border border-[#E9E1E3] space-y-3">
              <ClipboardCheck className="w-5 h-5 text-[#8B3A56]" />
              <h3 className="font-semibold text-sm text-[#292329]">
                Guided Risk Screening
              </h3>
              <p className="text-xs text-[#6E6269] leading-relaxed">
                20-question screening aligned with the 2023 International PCOS
                Guideline, with downloadable PDF summaries for your doctor.
              </p>
            </div>

            <div className="p-6 rounded-xl bg-[#FAF8F6] border border-[#E9E1E3] space-y-3">
              <Calendar className="w-5 h-5 text-[#8B3A56]" />
              <h3 className="font-semibold text-sm text-[#292329]">
                Cycle &amp; Ovulation Log
              </h3>
              <p className="text-xs text-[#6E6269] leading-relaxed">
                Record period dates, flow intensity, mood, and symptoms with
                transparent cycle-length and fertile window estimates.
              </p>
            </div>

            <div className="p-6 rounded-xl bg-[#FAF8F6] border border-[#E9E1E3] space-y-3">
              <Utensils className="w-5 h-5 text-[#8B3A56]" />
              <h3 className="font-semibold text-sm text-[#292329]">
                Calibrated Nutrition
              </h3>
              <p className="text-xs text-[#6E6269] leading-relaxed">
                Explore curated hormone-supportive recipes and a 753-item
                regional Indian food library with allergen and macro filters.
              </p>
            </div>

            <div className="p-6 rounded-xl bg-[#FAF8F6] border border-[#E9E1E3] space-y-3">
              <BookOpen className="w-5 h-5 text-[#8B3A56]" />
              <h3 className="font-semibold text-sm text-[#292329]">
                Evidence Hub &amp; Vitality
              </h3>
              <p className="text-xs text-[#6E6269] leading-relaxed">
                Track sleep and hydration patterns alongside plain-language
                guides on cycle physiology and metabolic health.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* NON-DIAGNOSTIC COMMITMENT */}
      <section className="py-14 px-4 sm:px-6 lg:px-8 max-w-[1320px] mx-auto">
        <div className="p-6 sm:p-8 rounded-xl bg-[#F7E9EE]/60 border border-[#E9E1E3] flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4 max-w-3xl">
            <Activity className="w-5 h-5 text-[#8B3A56] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-[#292329]">
                Awareness and Preparation, Not Medical Diagnosis
              </h3>
              <p className="text-xs sm:text-sm text-[#6E6269] leading-relaxed">
                HerLytics provides educational screening indicators and habit
                tracking to help you prepare for clinical conversations. Always
                consult a qualified healthcare professional for medical
                diagnosis or treatment.
              </p>
            </div>
          </div>

          <button
            onClick={() => setScreen('signup')}
            className="px-5 py-2.5 rounded-lg bg-[#8B3A56] text-white text-xs font-semibold hover:bg-[#6F2D45] transition-colors shrink-0 cursor-pointer"
          >
            Start Assessment
          </button>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="py-8 border-t border-[#E9E1E3] bg-white text-xs text-[#6E6269]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandLogo variant="horizontal" size="sm" />
          <div className="text-[11px] text-[#6E6269]">
            © 2026 HerLytics. Preventive women&apos;s health companion.
          </div>
        </div>
      </footer>
    </div>
  );
};
