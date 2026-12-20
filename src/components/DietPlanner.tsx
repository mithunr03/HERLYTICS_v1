import React, { useState, useEffect } from 'react';
import { AppScreen, UserProfile } from '../types';
import {
  DailyMealPlan,
  generatePersonalizedMealPlan,
  saveMealPlanToStorage,
  loadMealPlanFromStorage,
  UserNutritionProfile,
  calculateSlotTotals
} from '../data/dietEngine';
import { FoodCard } from './FoodCard';
import { AllergyGatePanel } from './AllergyGatePanel';
import { ALL_REGIONS, ALL_ALLERGENS } from '../data/foodsData';
import { downloadDietChartPdf, openPrintableDietChart } from '../utils/dietChartPdf';
import {
  Download,
  Printer,
  RotateCw,
  Filter,
  Flame,
  ShieldAlert,
  Leaf,
  Info,
  Calendar,
  ChevronRight,
  ExternalLink,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

interface DietPlannerProps {
  setScreen: (screen: AppScreen) => void;
  userProfile?: UserProfile;
  onUpdateAllergyPreferences?: (prefs: {
    allergies: string[];
    dietPreference?: 'All' | 'Veg' | 'Non-veg' | 'Eggetarian';
  }) => void;
}

export const DietPlanner: React.FC<DietPlannerProps> = ({
  setScreen,
  userProfile,
  onUpdateAllergyPreferences,
}) => {
  // Try to prefill from userProfile or assessment draft
  const initialAge = userProfile?.age || 26;
  const initialHeight = userProfile?.heightCm || 162;
  const initialWeight = userProfile?.weightKg || 60;

  const [dietPreference, setDietPreference] = useState<'All' | 'Veg' | 'Non-veg' | 'Eggetarian'>(
    userProfile?.dietPreference || 'Veg'
  );
  const [regionPreference, setRegionPreference] = useState<'All' | 'North' | 'South' | 'East' | 'West' | 'Continental'>('All');
  const [selectedAllergies, setSelectedAllergies] = useState<string[]>(
    userProfile?.allergies || []
  );
  const [activityLevel, setActivityLevel] = useState<'sedentary' | 'light' | 'moderate' | 'active'>('moderate');
  const [userCity, setUserCity] = useState<string>('');

  const [mealPlan, setMealPlan] = useState<DailyMealPlan | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'breakfast' | 'mid_morning' | 'lunch' | 'evening_snack' | 'dinner'>('all');
  const [showConfig, setShowConfig] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pdfSuccess, setPdfSuccess] = useState<string | null>(null);

  // Initialize or load meal plan
  useEffect(() => {
    const saved = loadMealPlanFromStorage();
    if (saved) {
      setMealPlan(saved);
      if (saved.profileSnapshot) {
        setDietPreference(saved.profileSnapshot.dietPreference || 'Veg');
        setRegionPreference(saved.profileSnapshot.regionPreference || 'All');
        setSelectedAllergies(saved.profileSnapshot.allergies || []);
        setActivityLevel(saved.profileSnapshot.activityLevel || 'moderate');
      }
    } else {
      generateNewPlan();
    }
  }, []);

  const generateNewPlan = (
    overrideDiet = dietPreference,
    overrideRegion = regionPreference,
    overrideAllergies = selectedAllergies
  ) => {
    const profile: UserNutritionProfile = {
      age: initialAge,
      heightCm: initialHeight,
      weightKg: initialWeight,
      activityLevel,
      dietPreference: overrideDiet,
      regionPreference: overrideRegion,
      allergies: overrideAllergies,
      goal: 'hormone_support'
    };

    const newPlan = generatePersonalizedMealPlan(profile);
    setMealPlan(newPlan);
    saveMealPlanToStorage(newPlan);
  };

  const toggleAllergy = (allergy: string) => {
    const updated = selectedAllergies.includes(allergy)
      ? selectedAllergies.filter((a) => a !== allergy)
      : [...selectedAllergies, allergy];
    setSelectedAllergies(updated);
    generateNewPlan(dietPreference, regionPreference, updated);
  };

  const handlePortionChange = (slotId: string, itemIndex: number, newMultiplier: number) => {
    if (!mealPlan) return;
    const updatedMeals = mealPlan.meals.map((slot) => {
      if (slot.slotId !== slotId) return slot;

      const updatedItems = slot.items.map((item, idx) => {
        if (idx !== itemIndex) return item;
        const food = item.food;
        return {
          ...item,
          portionMultiplier: newMultiplier,
          calculatedCalories: Math.round(food.calories * newMultiplier),
          calculatedProtein: parseFloat((food.proteinGrams * newMultiplier).toFixed(1)),
          calculatedCarbs: parseFloat((food.carbsGrams * newMultiplier).toFixed(1)),
          calculatedFat: parseFloat((food.fatGrams * newMultiplier).toFixed(1)),
          calculatedFiber: parseFloat((food.fiberGrams * newMultiplier).toFixed(1)),
          calculatedCarbon: parseFloat((food.carbonFootprintKgCO2e * newMultiplier).toFixed(4))
        };
      });

      return {
        ...slot,
        items: updatedItems,
        slotTotals: calculateSlotTotals(updatedItems)
      };
    });

    const newDailyTotals = updatedMeals.reduce(
      (acc, m) => ({
        calories: acc.calories + m.slotTotals.calories,
        proteinGrams: parseFloat((acc.proteinGrams + m.slotTotals.proteinGrams).toFixed(1)),
        carbsGrams: parseFloat((acc.carbsGrams + m.slotTotals.carbsGrams).toFixed(1)),
        fatGrams: parseFloat((acc.fatGrams + m.slotTotals.fatGrams).toFixed(1)),
        fiberGrams: parseFloat((acc.fiberGrams + m.slotTotals.fiberGrams).toFixed(1)),
        carbonFootprintKgCO2e: parseFloat((acc.carbonFootprintKgCO2e + m.slotTotals.carbonFootprintKgCO2e).toFixed(4))
      }),
      {
        calories: 0,
        proteinGrams: 0,
        carbsGrams: 0,
        fatGrams: 0,
        fiberGrams: 0,
        carbonFootprintKgCO2e: 0
      }
    );

    const updatedPlan: DailyMealPlan = {
      ...mealPlan,
      meals: updatedMeals,
      dailyTotals: newDailyTotals
    };

    setMealPlan(updatedPlan);
    saveMealPlanToStorage(updatedPlan);
  };

  const handleDownloadPdf = async () => {
    if (!mealPlan || pdfLoading) return;
    setPdfLoading(true);
    setPdfError(null);
    setPdfSuccess(null);
    try {
      const filename = await downloadDietChartPdf(mealPlan, userProfile);
      setPdfSuccess(`Downloaded ${filename}`);
    } catch (err) {
      setPdfError(
        err instanceof Error
          ? err.message
          : 'Unable to generate your Diet Chart PDF right now. Please try again.'
      );
    } finally {
      setPdfLoading(false);
    }
  };

  const handlePrintReport = () => {
    if (!mealPlan) return;
    openPrintableDietChart(mealPlan, userProfile);
  };

  if (!mealPlan) {
    return (
      <div className="min-h-[calc(100vh-80px)] p-8 bg-[#FAF8F5] flex items-center justify-center">
        <div className="text-center space-y-3">
          <RotateCw className="w-8 h-8 text-[#7654B5] animate-spin mx-auto" />
          <p className="text-sm text-[#675A72]">Building your personalized Indian nutrition plan...</p>
        </div>
      </div>
    );
  }

  const allergiesConfirmed = Boolean(userProfile?.dietaryPreferencesConfirmed);
  const hasSafeMeals = mealPlan.meals.some((m) => m.items.length > 0);
  const displayedMeals =
    activeTab === 'all' ? mealPlan.meals : mealPlan.meals.filter((m) => m.slotId === activeTab);

  return (
    <div className="p-4 sm:p-6 bg-[#FAF8F5]">
      <div className="max-w-7xl mx-auto space-y-5">

        {/* HEADER SECTION */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 rounded-[10px] border border-[#E4DCEB]">
          <div className="space-y-1">
            <div className="text-xs font-medium text-[#503080]">
              Healthy Indian Foods Dataset · 753 Real Dishes
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-[#30243D]">
              Personalized Indian Diet Plan
            </h1>
            <p className="text-sm text-[#675A72] max-w-2xl leading-relaxed">
              Curated from verified regional Indian recipes to support steady energy, low-glycemic response, and hormone balance. Every dish can be discovered and ordered directly on Swiggy and Zomato.
            </p>
          </div>

          {allergiesConfirmed && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowConfig(!showConfig)}
                className="px-4 py-2.5 rounded-xl bg-[#FAF8F5] hover:bg-[#F5F0FA] text-[#30243D] border border-[#E4DCEB] text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Filter className="w-4 h-4 text-[#675A72]" />
                <span>{showConfig ? 'Hide Filters' : 'Personalize Filters'}</span>
              </button>

              <button
                type="button"
                onClick={() => generateNewPlan()}
                className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#F5F0FA] text-[#503080] border border-[#D8BBFF] text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCw className="w-4 h-4" />
                <span>Regenerate Plan</span>
              </button>

              <button
                type="button"
                onClick={handlePrintReport}
                disabled={!hasSafeMeals}
                className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#FAF8F5] disabled:opacity-50 text-[#30243D] border border-[#E4DCEB] text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-[#675A72]" />
                <span>Print Report</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={pdfLoading || !hasSafeMeals}
                className="px-5 py-2.5 rounded-xl bg-[#503080] hover:bg-[#503080] disabled:opacity-60 text-white text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer"
              >
                {pdfLoading ? (
                  <RotateCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>{pdfLoading ? 'Generating PDF...' : 'Download PDF'}</span>
              </button>
            </div>
          )}
        </div>

        {/* MANDATORY ALLERGY CHECK / ACTIVE EXCLUSIONS BAR */}
        <AllergyGatePanel
          allergies={selectedAllergies}
          dietPreference={dietPreference}
          confirmed={allergiesConfirmed}
          showDietPreference={true}
          contextTitle="personalized meal plans and diet reports"
          onSave={(prefs) => {
            const nextDiet = prefs.dietPreference || dietPreference;
            setSelectedAllergies(prefs.allergies);
            setDietPreference(nextDiet);
            onUpdateAllergyPreferences?.({
              allergies: prefs.allergies,
              dietPreference: nextDiet,
            });
            generateNewPlan(nextDiet, regionPreference, prefs.allergies);
          }}
        />

        {!allergiesConfirmed ? null : !hasSafeMeals ? (
          <div className="p-8 rounded-2xl bg-white border border-[#E4DCEB] text-center space-y-3">
            <ShieldAlert className="w-8 h-8 text-[#7654B5] mx-auto" />
            <h2 className="text-lg font-semibold text-[#30243D]">
              No Safe Meal Matches Found
            </h2>
            <p className="text-sm text-[#675A72] max-w-xl mx-auto">
              Every dish in our verified Indian food dataset matched one or more of your excluded allergens or dietary filters. Update your allergy or diet preferences above, or consult a registered clinical dietitian for a custom meal plan.
            </p>
          </div>
        ) : (
          <>

            {pdfError && (
              <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{pdfError}</span>
              </div>
            )}

            {pdfSuccess && (
              <div role="status" className="p-4 rounded-xl bg-[#EDE4FA] border border-[#E4DCEB] text-xs text-[#65449F] font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#7654B5]" />
                <span>{pdfSuccess}</span>
              </div>
            )}

            {/* PERSONALIZATION CONTROLS DRAWER */}
            {showConfig && (
              <div className="bg-white p-6 rounded-3xl border border-[#E4DCEB] space-y-5 animate-in fade-in shadow-xs">
                <div className="flex items-center justify-between pb-3 border-b border-[#FAF8F5]">
                  <h3 className="text-lg font-bold text-[#30243D]">
                    Dietary Preferences & Allergy Restrictions
                  </h3>
                  <span className="text-xs text-[#675A72]">
                    Changes automatically recalculate your meal plan
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Diet Preference */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[#675A72] uppercase tracking-wider block">
                      Diet Category
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['Veg', 'Eggetarian', 'Non-veg', 'All'] as const).map((d) => (
                        <button
                          key={d}
                          onClick={() => {
                            setDietPreference(d);
                            generateNewPlan(d, regionPreference, selectedAllergies);
                          }}
                          className={`py-2 px-3 rounded-xl text-xs font-semibold transition-all text-center ${dietPreference === d
                            ? 'bg-[#7654B5] text-white shadow-xs'
                            : 'bg-[#FAF8F5] text-[#675A72] hover:bg-[#E4DCEB]'
                            }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Regional Preference */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[#675A72] uppercase tracking-wider block">
                      Preferred Region / Cuisine
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {['All', ...ALL_REGIONS].map((r) => (
                        <button
                          key={r}
                          onClick={() => {
                            setRegionPreference(r as any);
                            generateNewPlan(dietPreference, r as any, selectedAllergies);
                          }}
                          className={`py-2 px-2 rounded-xl text-[11px] font-semibold transition-all text-center ${regionPreference === r
                            ? 'bg-[#675A72] text-white shadow-xs'
                            : 'bg-[#FAF8F5] text-[#675A72] hover:bg-[#E4DCEB]'
                            }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Optional City for Ordering */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[#675A72] uppercase tracking-wider block">
                      Delivery City (Optional for Zomato)
                    </label>
                    <input
                      type="text"
                      value={userCity}
                      onChange={(e) => setUserCity(e.target.value)}
                      placeholder="e.g. Bangalore, Delhi, Mumbai, Chennai"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4DCEB] text-xs bg-[#FAF8F5] text-[#30243D] focus:bg-white focus:outline-none focus:border-[#7654B5]"
                    />
                    <p className="text-[10px] text-[#675A72]">
                      Used only to refine external search destination without tracking location.
                    </p>
                  </div>
                </div>

                {/* ALLERGY HARD EXCLUSIONS */}
                <div className="space-y-2 pt-2 border-t border-[#FAF8F5]">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#675A72]">
                    <ShieldAlert className="w-4 h-4 text-rose-500" />
                    <span>Allergy Hard Exclusions (Excludes allergen tags & ingredients)</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ALL_ALLERGENS.map((allergy) => {
                      const isSelected = selectedAllergies.includes(allergy);
                      return (
                        <button
                          key={allergy}
                          onClick={() => toggleAllergy(allergy)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all capitalize ${isSelected
                            ? 'bg-rose-600 text-white shadow-xs'
                            : 'bg-[#FAF8F5] text-[#675A72] hover:bg-[#E4DCEB] border border-[#E4DCEB]'
                            }`}
                        >
                          {isSelected ? `✕ Excluded: ${allergy}` : `+ ${allergy}`}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ENERGY REQUIREMENTS & WEIGHT-NEUTRAL GUIDANCE BANNER */}
            <div className="bg-gradient-to-r from-[#FAF0ED] via-white to-[#F7F2F6] p-6 rounded-3xl border border-[#E4DCEB] shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="space-y-1.5 max-w-3xl">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-white text-[#7654B5] text-[11px] font-bold border border-[#E4DCEB]">
                    Mifflin-St Jeor Energy Estimation
                  </span>
                  <span className="text-xs text-[#675A72]">
                    {initialAge} yrs • {initialHeight} cm • {initialWeight} kg ({mealPlan.energyRequirement.bmiCategory})
                  </span>
                </div>
                <p className="text-xs text-[#675A72] leading-relaxed">
                  {mealPlan.energyRequirement.clinicalGuidanceNote}
                </p>
                <p className="text-[11px] text-[#675A72] italic">
                  {mealPlan.energyRequirement.weightNeutralityStatement}
                </p>
              </div>

              <div className="flex items-center gap-4 bg-white p-4 rounded-2xl border border-[#E4DCEB] shrink-0">
                <div className="text-center pr-4 border-r border-[#FAF8F5]">
                  <span className="block text-[10px] text-[#675A72] uppercase font-semibold">Daily Energy Needs</span>
                  <span className="text-lg font-bold text-[#30243D]">{mealPlan.energyRequirement.tdee}</span>
                  <span className="text-[10px] text-[#675A72]"> kcal</span>
                </div>
                <div className="text-center">
                  <span className="block text-[10px] text-[#675A72] uppercase font-semibold">Plan Target</span>
                  <span className="text-lg font-bold text-[#7654B5]">{mealPlan.energyRequirement.mealPlanTargetCalories}</span>
                  <span className="text-[10px] text-[#675A72]"> kcal</span>
                </div>
              </div>
            </div>

            {/* ENERGY REQUIREMENTS & WEIGHT-NEUTRAL GUIDANCE BANNER */}
            <div className="bg-white p-5 rounded-[10px] border border-[#E4DCEB] flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
              <div className="space-y-1.5 max-w-3xl">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-white text-[#7654B5] text-[11px] font-bold border border-[#E4DCEB]">
                    Mifflin-St Jeor Energy Estimation
                  </span>
                  <span className="text-xs text-[#675A72]">
                    {initialAge} yrs • {initialHeight} cm • {initialWeight} kg ({mealPlan.energyRequirement.bmiCategory})
                  </span>
                </div>
                <p className="text-xs text-[#675A72] leading-relaxed">
                  {mealPlan.energyRequirement.clinicalGuidanceNote}
                </p>
                <p className="text-[11px] text-[#675A72] italic">
                  {mealPlan.energyRequirement.weightNeutralityStatement}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
                <div className="p-3.5 rounded-2xl bg-[#EDE4FA] text-center">
                  <span className="block text-[10px] text-[#675A72] uppercase font-bold tracking-wider">Total Energy</span>
                  <span className="text-xl font-bold text-[#7654B5]">{mealPlan.dailyTotals.calories}</span>
                  <span className="text-xs text-[#675A72]"> kcal</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#FAF8F5] text-center">
                  <span className="block text-[10px] text-[#675A72] uppercase font-bold tracking-wider">Protein</span>
                  <span className="text-xl font-bold text-[#30243D]">{mealPlan.dailyTotals.proteinGrams}g</span>
                  <span className="text-[10px] text-[#675A72] block">Satiety & repair</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#FAF8F5] text-center">
                  <span className="block text-[10px] text-[#675A72] uppercase font-bold tracking-wider">Carbs</span>
                  <span className="text-xl font-bold text-[#30243D]">{mealPlan.dailyTotals.carbsGrams}g</span>
                  <span className="text-[10px] text-[#675A72] block">Slow-release energy</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#FAF8F5] text-center">
                  <span className="block text-[10px] text-[#675A72] uppercase font-bold tracking-wider">Healthy Fats</span>
                  <span className="text-xl font-bold text-[#30243D]">{mealPlan.dailyTotals.fatGrams}g</span>
                  <span className="text-[10px] text-[#675A72] block">Hormone precursors</span>
                </div>

                <div className="p-3.5 rounded-xl bg-[#EDE4FA] text-center col-span-2 sm:col-span-1 border border-[#E4DCEB]">
                  <span className="block text-[10px] text-[#65449F] uppercase font-bold tracking-wider">Dietary Fiber</span>
                  <span className="text-xl font-bold text-[#65449F]">{mealPlan.dailyTotals.fiberGrams}g</span>
                  <span className="text-[10px] text-[#675A72] block">Glycemic stabilization</span>
                </div>
              </div>
            </div>

            {/* MEAL TABS */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {[
                { id: 'all', label: 'All 5 Meals' },
                { id: 'breakfast', label: '1. Breakfast' },
                { id: 'mid_morning', label: '2. Mid-Morning' },
                { id: 'lunch', label: '3. Lunch' },
                { id: 'evening_snack', label: '4. Evening Snack' },
                { id: 'dinner', label: '5. Dinner' }
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id as any)}
                  className={`px-4 py-2 rounded-2xl text-xs font-semibold whitespace-nowrap transition-all ${activeTab === t.id
                    ? 'bg-[#7654B5] text-white shadow-xs'
                    : 'bg-white text-[#675A72] border border-[#E4DCEB] hover:border-[#D97A88]'
                    }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* MEAL SECTIONS */}
            <div className="space-y-8">
              {displayedMeals.map((slot) => (
                <div key={slot.slotId} className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#E4DCEB]">
                    <div>
                      <h3 className="text-2xl font-bold text-[#30243D]">
                        {slot.title}
                      </h3>
                      <p className="text-xs text-[#675A72]">
                        Recommended timing: {slot.recommendedTime}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs font-semibold text-[#675A72] bg-white px-3 py-1.5 rounded-full border border-[#E4DCEB]">
                      <span className="flex items-center gap-1 text-[#7654B5]">
                        <Flame className="w-3.5 h-3.5" />
                        <span>{slot.slotTotals.calories} kcal</span>
                      </span>
                      <span>•</span>
                      <span>{slot.slotTotals.proteinGrams}g Protein</span>
                      <span>•</span>
                      <span>{slot.slotTotals.fiberGrams}g Fiber</span>
                    </div>
                  </div>

                  {/* MEAL ITEMS GRID */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
                    {slot.items.map((item, itemIdx) => (
                      <FoodCard
                        key={`${item.food.id}-${itemIdx}`}
                        food={item.food}
                        portionMultiplier={item.portionMultiplier}
                        onPortionChange={(newMult) => handlePortionChange(slot.slotId, itemIdx, newMult)}
                        userCity={userCity}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* BOTTOM EXPLORE ACTION BAR */}
            <div className="p-6 rounded-3xl bg-white border border-[#E4DCEB] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h4 className="text-lg font-bold text-[#30243D]">
                  Looking for alternative healthy Indian dishes?
                </h4>
                <p className="text-xs text-[#675A72]">
                  Search through all 753 curated Indian foods by region, ingredients, or nutrients in the Recipe Library.
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  onClick={() => setScreen('food_finder')}
                  className="px-4 py-2.5 rounded-2xl bg-[#FAF8F5] text-[#675A72] hover:bg-[#E4DCEB] text-xs font-bold border border-[#E4DCEB] transition-all"
                >
                  Food Discovery
                </button>
                <button
                  onClick={() => setScreen('recipes')}
                  className="px-5 py-2.5 rounded-2xl bg-[#675A72] hover:bg-[#30243D] text-white text-xs font-bold transition-all flex items-center gap-1.5"
                >
                  <span>Explore All 753 Recipes</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        )}

      </div>
    </div>
  );
};
