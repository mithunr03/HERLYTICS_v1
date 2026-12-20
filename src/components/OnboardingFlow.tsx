import React, { useState } from 'react';
import { AppScreen, UserProfile } from '../types';
import { BrandLogo } from './BrandLogo';
import { profileApi } from '../lib/api';
import { ArrowRight, ArrowLeft, Check } from 'lucide-react';

interface OnboardingFlowProps {
  userProfile: UserProfile;
  setProfile: React.Dispatch<React.SetStateAction<UserProfile>>;
  setScreen: (screen: AppScreen) => void;
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({ userProfile, setProfile, setScreen }) => {
  const [step, setStep] = useState(1);
  const totalSteps = 4;

  const [selectedGoals, setSelectedGoals] = useState<string[]>(userProfile.goals);
  const [age, setAge] = useState(userProfile.age || 26);
  const [sleepHours, setSleepHours] = useState(7);
  const [stressLevel, setStressLevel] = useState<'low' | 'moderate' | 'high'>('moderate');

  const availableGoals = [
    'Cycle Regularity & Tracking',
    'Hormonal Balance & Energy',
    'PCOS & Metabolic Awareness',
    'Better Sleep & Stress Control',
    'Personalized Nutrition & Recipes',
    'Fertility & Ovulation Insights',
  ];

  const toggleGoal = (goal: string) => {
    if (selectedGoals.includes(goal)) {
      setSelectedGoals(selectedGoals.filter((g) => g !== goal));
    } else {
      setSelectedGoals([...selectedGoals, goal]);
    }
  };

  const handleNext = async () => {
    if (step < totalSteps) {
      setStep(step + 1);
    } else {
      try {
        const updated = await profileApi.update({
          age,
          goals: selectedGoals,
          onboarded: true,
        });
        setProfile(updated);
      } catch {
        setProfile((prev) => ({
          ...prev,
          age,
          goals: selectedGoals,
          onboarded: true,
        }));
      }
      setScreen('assessment');
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] flex items-center justify-center p-4 sm:p-6 bg-[#FAF8F5]">
      <div className="w-full max-w-2xl bg-white rounded-[12px] border border-[#E4DCEB] p-6 sm:p-8 space-y-6">

        {/* Progress Bar & Header */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-medium text-[#675A72]">
            <span>Onboarding</span>
            <span>Step {step} of {totalSteps}</span>
          </div>

          <div className="w-full h-1.5 rounded-full bg-[#F5F0FA] overflow-hidden">
            <div
              className="h-full bg-[#7654B5] transition-all duration-300"
              style={{ width: `${(step / totalSteps) * 100}%` }}
            />
          </div>

          <p className="text-xs text-[#675A72]">
            This helps us personalize your wellness insights safely and privately.
          </p>
        </div>

        {/* STEP 1: Let's get to know you */}
        {step === 1 && (
          <div className="space-y-5">
            <div className="space-y-1.5">
              <h2 className="text-2xl font-semibold text-[#30243D]">
                Let's get to know you
              </h2>
              <p className="text-sm text-[#675A72]">
                How old are you, {userProfile.name.split(' ')[0]}?
              </p>
            </div>

            <div className="space-y-3 max-w-md">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-[#30243D]">Your Age (Years)</label>
                <input
                  type="number"
                  min={12}
                  max={90}
                  value={age}
                  onChange={(e) => setAge(parseInt(e.target.value) || 26)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DCEB] bg-white text-sm font-medium text-[#30243D] focus:outline-none focus:border-[#7654B5]"
                />
              </div>

              <p className="text-xs text-[#675A72]">
                Cycle dynamics and metabolic baselines adjust naturally across different age brackets.
              </p>
            </div>
          </div>
        )}

        {/* STEP 2: Wellness Goals */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="space-y-1.5">
              <h2 className="text-2xl font-semibold text-[#30243D]">
                What are your wellness goals?
              </h2>
              <p className="text-sm text-[#675A72]">
                Select all that feel important to you today.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {availableGoals.map((goal) => {
                const isSelected = selectedGoals.includes(goal);
                return (
                  <button
                    key={goal}
                    onClick={() => toggleGoal(goal)}
                    className={`p-3.5 rounded-lg border text-left text-sm font-medium transition-colors flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? 'border-[#7654B5] bg-[#EDE4FA]/60 text-[#30243D]'
                        : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#C8B8D8]'
                    }`}
                  >
                    <span>{goal}</span>
                    <div
                      className={`w-4 h-4 rounded-full flex items-center justify-center border transition-colors ${
                        isSelected ? 'bg-[#7654B5] border-[#7654B5] text-white' : 'border-[#C8B8D8]'
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 3: Lifestyle Baseline */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="space-y-1.5">
              <h2 className="text-2xl font-semibold text-[#30243D]">
                Tell us about your lifestyle
              </h2>
              <p className="text-sm text-[#675A72]">
                Simple daily habits support hormonal balance.
              </p>
            </div>

            <div className="space-y-5">
              {/* Sleep Slider */}
              <div className="space-y-2.5">
                <div className="flex justify-between items-center text-sm font-medium text-[#30243D]">
                  <span>Average Nightly Sleep</span>
                  <span className="text-[#7654B5] font-semibold tabular-nums">{sleepHours} Hours</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={11}
                  step={0.5}
                  value={sleepHours}
                  onChange={(e) => setSleepHours(parseFloat(e.target.value))}
                  className="w-full accent-[#7654B5]"
                />
              </div>

              {/* Stress Level Chips */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-[#30243D]">Perceived Daily Stress</label>
                <div className="grid grid-cols-3 gap-3">
                  {(['low', 'moderate', 'high'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setStressLevel(lvl)}
                      className={`py-2.5 rounded-lg border text-sm font-medium capitalize transition-colors cursor-pointer ${
                        stressLevel === lvl
                          ? 'border-[#7654B5] bg-[#EDE4FA]/60 text-[#30243D]'
                          : 'border-[#E4DCEB] bg-white text-[#675A72] hover:border-[#C8B8D8]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Ready Confirmation */}
        {step === 4 && (
          <div className="space-y-5 text-center">
            <div className="flex justify-center">
              <BrandLogo variant="mark" size="lg" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-2xl font-semibold text-[#30243D]">
                Your wellness profile is ready
              </h2>
              <p className="text-sm text-[#675A72] max-w-md mx-auto">
                Next, complete our multi-step wellness assessment to unlock your personalized risk insight and diet recommendations.
              </p>
            </div>

            <div className="p-4 rounded-[10px] bg-[#FAF8F5] border border-[#E4DCEB] text-left text-sm space-y-1">
              <div className="font-semibold text-[#30243D]">
                Prepared for {userProfile.name}
              </div>
              <p className="text-xs text-[#675A72]">
                Focus areas: {selectedGoals.slice(0, 3).join(' · ')}
              </p>
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="pt-4 flex items-center justify-between border-t border-[#E4DCEB]">
          {step > 1 ? (
            <button
              onClick={handleBack}
              className="px-4 py-2 rounded-lg border border-[#E4DCEB] text-sm font-medium text-[#30243D] hover:bg-[#FAF8F5] flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
          ) : <div />}

          <button
            onClick={handleNext}
            className="px-5 py-2.5 rounded-lg bg-[#7654B5] text-white font-semibold text-sm hover:bg-[#65449F] flex items-center gap-2 cursor-pointer"
          >
            <span>{step === totalSteps ? 'Take Wellness Assessment' : 'Continue'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
};
