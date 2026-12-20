import React, { useState, useMemo } from 'react';
import { AppScreen, UserProfile } from '../types';
import { IndianFoodItem, INDIAN_FOOD_ITEMS, ALL_REGIONS } from '../data/foodsData';
import { isFoodAllergySafe } from '../data/dietEngine';
import { FoodCard } from './FoodCard';
import { AllergyGatePanel } from './AllergyGatePanel';
import { Search, MapPin, ShoppingBag, Leaf, Flame, ShieldAlert, Info, ExternalLink } from 'lucide-react';

interface FoodFinderProps {
  setScreen: (screen: AppScreen) => void;
  userProfile?: UserProfile;
  onUpdateAllergyPreferences?: (prefs: {
    allergies: string[];
    dietPreference?: 'All' | 'Veg' | 'Non-veg' | 'Eggetarian';
  }) => void;
}

type DiningGoal = 'all' | 'high_protein' | 'high_fiber' | 'low_calorie' | 'eco_friendly' | 'quick_bites';

export const FoodFinder: React.FC<FoodFinderProps> = ({
  setScreen,
  userProfile,
  onUpdateAllergyPreferences,
}) => {
  const [selectedGoal, setSelectedGoal] = useState<DiningGoal>('all');
  const [selectedRegion, setSelectedRegion] = useState<string>('All');
  const [userCity, setUserCity] = useState<string>('Bangalore');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const activeAllergies = userProfile?.allergies || [];
  const allergiesConfirmed = Boolean(userProfile?.dietaryPreferencesConfirmed);

  const diningGoals = [
    { id: 'all', label: 'All Healthy Dishes', desc: 'Browse all 753 curated Indian foods' },
    { id: 'high_protein', label: 'High Protein (≥15g)', desc: 'Lean dal, paneer, sprouts, chicken & fish' },
    { id: 'high_fiber', label: 'High Fiber (≥10g)', desc: 'Stabilize post-meal blood glucose' },
    { id: 'low_calorie', label: 'Light Bites (<150 kcal)', desc: 'Fresh salads, clear soups & infusions' },
    { id: 'eco_friendly', label: 'Eco-Friendly (<0.3 kg CO₂e)', desc: 'Climate-conscious plant meals' },
    { id: 'quick_bites', label: 'Evening Snacks & Chaats', desc: 'Makhana, cutlets, vadas & chaats' }
  ];

  const filteredFoods = useMemo(() => {
    return INDIAN_FOOD_ITEMS.filter((f) => {
      // Hard allergy exclusion
      if (!isFoodAllergySafe(f, activeAllergies).isSafe) {
        return false;
      }

      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        if (!f.name.toLowerCase().includes(q) && !f.ingredients.toLowerCase().includes(q)) {
          return false;
        }
      }

      // Region
      if (selectedRegion !== 'All' && !f.region.includes(selectedRegion)) {
        return false;
      }

      // Goal
      if (selectedGoal === 'high_protein' && f.proteinGrams < 15) return false;
      if (selectedGoal === 'high_fiber' && f.fiberGrams < 10) return false;
      if (selectedGoal === 'low_calorie' && f.calories >= 150) return false;
      if (selectedGoal === 'eco_friendly' && f.carbonFootprintKgCO2e > 0.3) return false;
      if (selectedGoal === 'quick_bites' && !f.mealTypes.includes('Snacks') && !['6', '11'].includes(f.associativity)) return false;

      return true;
    });
  }, [selectedGoal, selectedRegion, searchQuery, activeAllergies]);

  return (
    <div className="min-h-[calc(100vh-80px)] p-4 sm:p-6 bg-[#FAF8F5]">
      <div className="max-w-7xl mx-auto space-y-5">

        {/* HEADER */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 rounded-[10px] border border-[#E4DCEB]">
          <div className="space-y-1">
            <div className="text-xs font-medium text-[#503080]">
              Smart Indian Dining &amp; Takeaway Companion
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-[#30243D]">
              Healthy Food Discovery &amp; Direct Ordering
            </h1>
            <p className="text-sm text-[#675A72] max-w-2xl leading-relaxed">
              Find nutritious dishes from our verified healthy Indian foods dataset and discover nearby restaurants serving them on Swiggy and Zomato.
            </p>
          </div>

          {/* Quick city selector */}
          <div className="flex items-center gap-2 bg-[#FAF8F5] p-2.5 rounded-lg border border-[#E4DCEB] shrink-0">
            <MapPin className="w-4 h-4 text-[#7654B5]" />
            <div className="text-xs">
              <span className="block text-[10px] text-[#675A72] font-semibold">City for Delivery:</span>
              <input
                type="text"
                value={userCity}
                onChange={(e) => setUserCity(e.target.value)}
                placeholder="e.g. Bangalore, Delhi..."
                className="bg-transparent font-semibold text-[#30243D] focus:outline-none w-28 text-xs"
              />
            </div>
          </div>
        </div>

        {/* MANDATORY ALLERGY CHECK / ACTIVE EXCLUSIONS BAR */}
        <AllergyGatePanel
          allergies={activeAllergies}
          confirmed={allergiesConfirmed}
          contextTitle="food discovery and restaurant dish options"
          onSave={(prefs) => {
            onUpdateAllergyPreferences?.({ allergies: prefs.allergies });
          }}
        />

        {allergiesConfirmed && (
          <>
            {/* NUTRITION & RESTAURANT DISCLAIMER BANNER */}
            <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-xs text-amber-900 flex items-start gap-3">
              <Info className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
              <div className="leading-relaxed">
                <strong>Important ordering distinction:</strong> HerLytics displays reference home-cooked healthy nutrition. Restaurant dishes ordered through Swiggy and Zomato may differ in cooking oils, portion sizes, calories, sodium, and allergens. Buttons initiate a targeted food search for comparable dishes.
              </div>
            </div>

            {/* GOAL SELECTOR CARDS */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {diningGoals.map((goal) => {
                const isSelected = selectedGoal === goal.id;
                return (
                  <button
                    key={goal.id}
                    onClick={() => setSelectedGoal(goal.id as any)}
                    className={`p-3 rounded-2xl text-left border transition-all flex flex-col justify-between ${isSelected
                      ? 'bg-[#7654B5] text-white border-[#7654B5] shadow-xs'
                      : 'bg-white text-[#675A72] border-[#E4DCEB] hover:border-[#D97A88]'
                      }`}
                  >
                    <div>
                      <span className="block font-bold text-xs">{goal.label}</span>
                      <span
                        className={`block text-[10px] mt-0.5 line-clamp-1 ${isSelected ? 'text-white/80' : 'text-[#675A72]'
                          }`}
                      >
                        {goal.desc}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* SEARCH & REGION CONTROLS */}
            <div className="bg-white p-5 rounded-[10px] border border-[#E4DCEB] shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#675A72]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by food name or ingredients (e.g. palak paneer, khichdi, soup)..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#E4DCEB] bg-[#FAF8F5] text-xs text-[#30243D] focus:bg-white focus:outline-none focus:border-[#7654B5]"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
                <span className="text-[11px] font-bold text-[#675A72] pr-1">Region:</span>
                {['All', ...ALL_REGIONS].map((r) => (
                  <button
                    key={r}
                    onClick={() => setSelectedRegion(r)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 ${selectedRegion === r
                      ? 'bg-[#675A72] text-white shadow-xs'
                      : 'bg-[#FAF8F5] text-[#675A72] hover:bg-[#E4DCEB]'
                      }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* ACTIVE RESULTS SUMMARY */}
            <div className="flex items-center justify-between text-xs text-[#675A72] px-1">
              <span>
                Found <strong>{filteredFoods.length}</strong> eligible dishes matching your filters
              </span>
              <span className="text-[11px]">
                Targeting delivery in: <strong className="text-[#30243D]">{userCity || 'Any location'}</strong>
              </span>
            </div>

            {/* FOOD CARDS GRID */}
            {filteredFoods.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
                {filteredFoods.map((food) => (
                  <FoodCard key={food.id} food={food} userCity={userCity} />
                ))}
              </div>
            ) : (
              <div className="p-12 text-center bg-white rounded-[10px] border border-[#E4DCEB] space-y-3">
                <p className="text-lg font-bold text-[#30243D]">
                  No dishes found matching this combination.
                </p>
                <p className="text-xs text-[#675A72]">
                  Try choosing "All Healthy Dishes" or clearing the search box.
                </p>
                <button
                  onClick={() => {
                    setSelectedGoal('all');
                    setSelectedRegion('All');
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 rounded-xl bg-[#7654B5] text-white text-xs font-bold"
                >
                  Reset Filters
                </button>
              </div>
            )}
          </>
        )}

      </div>
    </div>
  );
};
