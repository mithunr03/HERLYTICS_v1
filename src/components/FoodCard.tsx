import React, { useState, useRef } from 'react';
import { IndianFoodItem } from '../data/foodsData';
import { getOrderingLinks, openProviderLink } from '../utils/orderingLinks';
import { Flame, Leaf, AlertTriangle, ChevronRight, ShoppingBag, ExternalLink, Info } from 'lucide-react';
import { FoodPreparationDialog } from './FoodPreparationDialog';

interface FoodCardProps {
  food: IndianFoodItem;
  portionMultiplier?: number;
  onPortionChange?: (newMultiplier: number) => void;
  showMealControls?: boolean;
  onAddToMealPlan?: (slot: 'breakfast' | 'mid_morning' | 'lunch' | 'evening_snack' | 'dinner') => void;
  userCity?: string;
}

export const FoodCard: React.FC<FoodCardProps> = ({
  food,
  portionMultiplier = 1.0,
  onPortionChange,
  showMealControls = false,
  onAddToMealPlan,
  userCity
}) => {
  const [showRecipe, setShowRecipe] = useState(false);
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const recipeTriggerRef = useRef<HTMLButtonElement>(null);

  const handleCloseRecipe = () => {
    setShowRecipe(false);
    requestAnimationFrame(() => {
      recipeTriggerRef.current?.focus();
    });
  };

  const ordering = getOrderingLinks(food.name, food.cleanSearchName, userCity);

  // Scaled nutrient values
  const currentCalories = Math.round(food.calories * portionMultiplier);
  const currentProtein = parseFloat((food.proteinGrams * portionMultiplier).toFixed(1));
  const currentCarbs = parseFloat((food.carbsGrams * portionMultiplier).toFixed(1));
  const currentFat = parseFloat((food.fatGrams * portionMultiplier).toFixed(1));
  const currentFiber = parseFloat((food.fiberGrams * portionMultiplier).toFixed(1));
  const currentWeight = Math.round(food.totalWeightGrams * portionMultiplier);
  const currentCarbon = parseFloat((food.carbonFootprintKgCO2e * portionMultiplier).toFixed(3));

  const hasAllergies = food.allergens.length > 0 && !food.allergens.includes('no-allergies');

  return (
    <div className="bg-white rounded-[10px] border border-[#E4DCEB] p-5 space-y-4 flex flex-col justify-between">
      <div className="space-y-3">
        {/* TOP BADGES */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${food.category === 'Veg'
                ? 'bg-[#EDE4FA] text-[#65449F] border border-[#E4DCEB]'
                : food.category === 'Non-veg'
                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}
            >
              {food.category}
            </span>

            {food.region.map((r, i) => (
              <span key={i} className="px-2.5 py-0.5 rounded-full bg-[#FAF8F5] text-[#675A72] text-[10px] font-medium border border-[#E4DCEB]">
                {r}
              </span>
            ))}

            <span className="px-2.5 py-0.5 rounded-full bg-[#F4EBE8] text-[#675A72] text-[10px] font-medium">
              {food.associativityCategory}
            </span>
          </div>

          {/* Carbon Footprint Pill */}
          {food.carbonFootprintKgCO2e > 0 && (
            <span
              title="Carbon footprint in kg CO2 equivalent"
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FAF8F5] text-[#675A72] text-[10px] font-semibold border border-[#E4DCEB]"
            >
              <Leaf className="w-3 h-3 text-[#7654B5]" />
              <span>{currentCarbon} kg CO₂e</span>
            </span>
          )}
        </div>

        {/* FOOD TITLE & SERVING */}
        <div>
          <h3 className="text-lg font-bold text-[#30243D] leading-tight">
            {food.name}
          </h3>
          <p className="text-xs text-[#675A72] mt-0.5">
            Listed serving: <strong className="text-[#675A72]">{food.serving}</strong> ({currentWeight}g)
          </p>
        </div>

        {/* DUPLICATE NOTE / VARIATION FLAG */}
        {food.isDuplicateName && (
          <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 shrink-0 text-amber-600" />
            <span>{food.duplicateNote}</span>
          </div>
        )}

        {/* NUTRITION METRICS GRID */}
        <div className="grid grid-cols-5 gap-2 p-3 rounded-2xl bg-[#FAF8F5] text-center">
          <div>
            <span className="block text-[10px] text-[#675A72] uppercase tracking-wider font-semibold">Energy</span>
            <span className="font-bold text-xs text-[#7654B5] flex items-center justify-center gap-0.5">
              <Flame className="w-3 h-3" />
              {currentCalories}
            </span>
            <span className="text-[9px] text-[#675A72]">kcal</span>
          </div>
          <div>
            <span className="block text-[10px] text-[#675A72] uppercase tracking-wider font-semibold">Protein</span>
            <span className="font-bold text-xs text-[#30243D]">{currentProtein}g</span>
          </div>
          <div>
            <span className="block text-[10px] text-[#675A72] uppercase tracking-wider font-semibold">Carbs</span>
            <span className="font-bold text-xs text-[#30243D]">{currentCarbs}g</span>
          </div>
          <div>
            <span className="block text-[10px] text-[#675A72] uppercase tracking-wider font-semibold">Fat</span>
            <span className="font-bold text-xs text-[#30243D]">{currentFat}g</span>
          </div>
          <div>
            <span className="block text-[10px] text-[#675A72] uppercase tracking-wider font-semibold">Fiber</span>
            <span className="font-bold text-xs text-[#65449F]">{currentFiber}g</span>
          </div>
        </div>

        {/* ALLERGENS BAR */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="font-semibold text-[#675A72]">Allergy Info:</span>
          {hasAllergies ? (
            food.allergens.map((alg, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-semibold"
              >
                <AlertTriangle className="w-3 h-3 text-rose-500" />
                <span>{alg}</span>
              </span>
            ))
          ) : food.allergens && food.allergens.length > 0 ? (
            <span className="px-2 py-0.5 rounded-md bg-[#FAF8F5] text-[#675A72] border border-[#E4DCEB] text-[10px] font-semibold">
              No listed allergens (verify ingredients below)
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold">
              Allergen status unverified — check ingredients
            </span>
          )}
        </div>

        {/* INDIVIDUAL RECIPE POPUP TRIGGER */}
        <div>
          <button
            ref={recipeTriggerRef}
            type="button"
            aria-haspopup="dialog"
            aria-expanded={showRecipe}
            onClick={() => setShowRecipe(true)}
            className="flex items-center justify-between w-full text-xs text-[#675A72] hover:text-[#7654B5] py-2 border-t border-[#E4DCEB] transition-colors cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-[#7654B5]"
          >
            <span className="font-semibold">View recipe &amp; steps</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#7654B5]" />
          </button>
          {showRecipe && (
            <FoodPreparationDialog
              food={food}
              portionMultiplier={portionMultiplier}
              onClose={handleCloseRecipe}
            />
          )}
        </div>
      </div>

      {/* PORTION ADJUSTER & ORDERING BUTTONS */}
      <div className="pt-3 border-t border-[#E4DCEB] space-y-3">
        {onPortionChange && (
          <div className="flex items-center justify-between text-xs bg-[#FAF8F5] p-2 rounded-xl">
            <span className="font-semibold text-[#675A72]">Adjust Portion:</span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onPortionChange(Math.max(0.5, portionMultiplier - 0.5))}
                className="w-6 h-6 rounded-lg bg-white border border-[#E4DCEB] font-bold text-[#675A72] hover:bg-[#E4DCEB]"
              >
                -
              </button>
              <span className="w-10 text-center font-bold text-[#30243D]">
                {portionMultiplier}x
              </span>
              <button
                onClick={() => onPortionChange(portionMultiplier + 0.5)}
                className="w-6 h-6 rounded-lg bg-white border border-[#E4DCEB] font-bold text-[#675A72] hover:bg-[#E4DCEB]"
              >
                +
              </button>
            </div>
          </div>
        )}

        {/* SWIGGY & ZOMATO DIRECT BUYING BUTTONS */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-[#675A72]">
            <span className="font-bold uppercase tracking-wider text-[10px]">Order Comparable Dish:</span>
            <button
              onClick={() => setShowDisclaimer(!showDisclaimer)}
              className="text-[#7654B5] hover:underline flex items-center gap-0.5 text-[10px]"
            >
              <Info className="w-3 h-3" />
              <span>Nutrition note</span>
            </button>
          </div>

          {showDisclaimer && (
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[10px] text-amber-900 leading-relaxed animate-in fade-in">
              <strong>Important distinction:</strong> HerLytics displays reference home-cooked healthy nutrition. Restaurant dishes ordered through Swiggy/Zomato may differ in oils, portion sizes, calories, and allergens.
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            {/* SWIGGY BUTTON */}
            <button
              type="button"
              onClick={() => openProviderLink(ordering.swiggyUrl, 'Swiggy')}
              title={`Find "${ordering.searchQuery}" on Swiggy`}
              className="w-full py-2 px-3 rounded-lg bg-[#FC8019] hover:bg-[#E86E08] text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Buy on Swiggy</span>
              <ExternalLink className="w-3 h-3 opacity-80 shrink-0" />
            </button>

            {/* ZOMATO BUTTON */}
            <button
              type="button"
              onClick={() => openProviderLink(ordering.zomatoUrl, 'Zomato')}
              title={`Find "${ordering.searchQuery}" on Zomato`}
              className="w-full py-2 px-3 rounded-lg bg-[#E23744] hover:bg-[#CB202D] text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Buy on Zomato</span>
              <ExternalLink className="w-3 h-3 opacity-80 shrink-0" />
            </button>
          </div>
        </div>

        {/* MEAL SLOT SELECTOR (if in Food Finder or Recipe Library mode) */}
        {showMealControls && onAddToMealPlan && (
          <div className="pt-2 flex items-center justify-between gap-1 border-t border-[#E4DCEB]">
            <span className="text-[10px] font-semibold text-[#675A72]">Add to Plan:</span>
            <div className="flex gap-1">
              {(['breakfast', 'lunch', 'dinner', 'evening_snack'] as const).map((slot) => (
                <button
                  key={slot}
                  onClick={() => onAddToMealPlan(slot)}
                  className="px-2 py-1 rounded-lg bg-[#FAF8F5] text-[#675A72] text-[10px] font-semibold hover:bg-[#7654B5] hover:text-white transition-colors"
                >
                  {slot === 'evening_snack' ? 'Snack' : slot.charAt(0).toUpperCase() + slot.slice(1)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
