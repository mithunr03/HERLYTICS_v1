import React, { Suspense, lazy } from 'react';
import butterflyFallback from '../assets/herlytics-butterfly.png';
import { AppScreen } from '../types';
import { BrandLogo } from './BrandLogo';
import {
  Activity,
  ArrowRight,
  Calendar,
  ClipboardCheck,
  ShieldCheck,
  Utensils,
} from 'lucide-react';

const Butterfly3DScene = lazy(() =>
  import('./Butterfly3DScene').then((m) => ({ default: m.Butterfly3DScene })),
);

interface LandingPageProps {
  setScreen: (screen: AppScreen) => void;
}

const StaticButterflyFallback: React.FC = () => (
  <div
    className="relative isolate h-full w-full overflow-hidden rounded-[24px] border border-[#E4DCEB] bg-gradient-to-br from-[#FBF5FB] via-[#F2E9FB] to-[#E6DAFA] flex items-center justify-center p-8"
    role="img"
    aria-label="Lavender butterfly with both pairs of wings fully visible"
  >
    <img
      src={butterflyFallback}
      alt="Lavender butterfly with both pairs of wings fully visible"
      className="h-full max-h-[270px] w-full object-contain"
    />
  </div>
);

export const LandingPage: React.FC<LandingPageProps> = ({ setScreen }) => {
  const tools = [
    {
      title: 'Wellness screening',
      description:
        'A guided 20-question PCOD/PCOS symptom check aligned with the 2023 International Guideline.',
      icon: ClipboardCheck,
      actionLabel: 'Start screening',
    },
    {
      title: 'Cycle tracking',
      description:
        'Log period dates, flow intensity, and symptoms to see cycle patterns and estimates clearly.',
      icon: Calendar,
      actionLabel: 'Track your cycle',
    },
    {
      title: 'Habit tracking',
      description:
        'Check in daily on water, sleep, activity, weight, and mood at a calm, sustainable pace.',
      icon: Activity,
      actionLabel: 'Build daily habits',
    },
    {
      title: 'Nutrition',
      description:
        'Browse hormone-supportive Indian meal plans, recipes, and allergen-filtered food options.',
      icon: Utensils,
      actionLabel: 'Explore nutrition',
    },
  ];

  const quotes = [
    'Understanding your patterns takes patience — every small observation helps you feel more grounded in your body.',
    'Your cycle is unique to you. Tracking it with kindness turns uncertainty into clarity.',
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#30243D]">
      {/* HERO SECTION */}
      <section className="py-10 sm:py-14 lg:py-16 px-4 sm:px-6 lg:px-8 max-w-[1200px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Messaging & Primary Account Actions */}
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EDE4FA] border border-[#D8BBFF] text-xs font-medium text-[#503080]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#7654B5]" />
              <span>PCOD &amp; Cycle Wellness Companion</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight text-[#30243D] leading-[1.15]">
              Understand your cycle. Feel more in control.
            </h1>

            <p className="text-base text-[#675A72] max-w-xl leading-relaxed">
              HerLytics brings together menstrual cycle tracking, structured PCOD/PCOS symptom screening, and supportive daily habits in one calm, private space.
            </p>

            <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={() => setScreen('signup')}
                className="h-11 px-6 rounded-xl bg-[#7654B5] text-white font-semibold text-sm hover:bg-[#65449F] transition-colors inline-flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-[#7654B5] focus:ring-offset-2 cursor-pointer"
              >
                <span>Get started</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setScreen('login')}
                className="h-11 px-6 rounded-xl bg-white text-[#30243D] font-semibold text-sm border border-[#E4DCEB] hover:bg-[#F5F0FA] hover:border-[#D8BBFF] transition-colors focus:outline-none focus:ring-2 focus:ring-[#7654B5] focus:ring-offset-2 cursor-pointer"
              >
                Sign in
              </button>
            </div>
          </div>

          {/* Right Column: Interactive 3D Butterfly Scene */}
          <div className="lg:col-span-6">
            <div className="h-[300px] sm:h-[380px] lg:h-[430px] w-full">
              <Suspense fallback={<StaticButterflyFallback />}>
                <Butterfly3DScene className="h-full w-full" />
              </Suspense>
            </div>
          </div>
        </div>
      </section>

      {/* WELLNESS TOOLS */}
      <section
        aria-labelledby="wellness-tools-heading"
        className="py-12 bg-white border-y border-[#E4DCEB]"
      >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="space-y-1">
            <h2
              id="wellness-tools-heading"
              className="text-2xl font-semibold text-[#30243D]"
            >
              Thoughtful tools for everyday clarity
            </h2>
            <p className="text-sm text-[#675A72]">
              Designed to help you notice patterns and prepare for healthcare conversations.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {tools.map((tool) => {
              const Icon = tool.icon;
              return (
                <div
                  key={tool.title}
                  className="p-5 rounded-xl bg-[#FAF8F5] border border-[#E4DCEB] flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="w-9 h-9 rounded-lg bg-[#EDE4FA] text-[#7654B5] flex items-center justify-center">
                      <Icon className="w-[18px] h-[18px]" strokeWidth={1.75} />
                    </div>
                    <h3 className="font-semibold text-base text-[#30243D]">
                      {tool.title}
                    </h3>
                    <p className="text-sm text-[#675A72] leading-relaxed">
                      {tool.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setScreen('signup')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#65449F] hover:text-[#30243D] self-start rounded focus:outline-none focus:ring-2 focus:ring-[#7654B5] cursor-pointer"
                  >
                    <span>{tool.actionLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* REASSURING QUOTES */}
      <section
        aria-label="Supportive reflections"
        className="py-10 px-4 sm:px-6 lg:px-8 max-w-[1200px] mx-auto"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {quotes.map((quote) => (
            <blockquote
              key={quote}
              className="p-5 rounded-xl bg-white border border-[#E4DCEB] border-l-2 border-l-[#7654B5] text-sm text-[#30243D] leading-relaxed"
            >
              “{quote}”
            </blockquote>
          ))}
        </div>
      </section>

      {/* HEALTH DISCLAIMER & FOOTER */}
      <footer className="border-t border-[#E4DCEB] bg-white text-xs text-[#675A72]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
          <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E4DCEB] text-xs text-[#675A72] leading-relaxed">
            <strong className="font-semibold text-[#30243D]">
              Health Disclaimer:{' '}
            </strong>
            HerLytics provides symptom-based predictions for educational purposes only. It does not diagnose PCOD or PCOS. Consult a qualified healthcare professional for diagnosis.
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-1">
            <BrandLogo variant="horizontal" size="sm" />
            <div className="text-[11px] text-[#675A72]">
              © 2026 HerLytics. Preventive women&apos;s health companion.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
