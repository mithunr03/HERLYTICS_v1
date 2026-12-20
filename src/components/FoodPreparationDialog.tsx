import { useEffect, useRef } from 'react';
import { X, Flame, AlertTriangle, Utensils, Clock } from 'lucide-react';
import type { IndianFoodItem } from '../data/foodsData';
import { getFoodPreparation } from '../utils/foodPreparation';

interface FoodPreparationDialogProps {
  food: IndianFoodItem;
  portionMultiplier?: number;
  onClose: () => void;
}

export function FoodPreparationDialog({
  food,
  portionMultiplier = 1.0,
  onClose,
}: FoodPreparationDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    if (!dialog.open) {
      dialog.showModal();
    }

    return () => {
      document.body.style.overflow = prevOverflow;
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  const currentCalories = Math.round(food.calories * portionMultiplier);
  const currentProtein = parseFloat((food.proteinGrams * portionMultiplier).toFixed(1));
  const currentCarbs = parseFloat((food.carbsGrams * portionMultiplier).toFixed(1));
  const currentFat = parseFloat((food.fatGrams * portionMultiplier).toFixed(1));
  const currentFiber = parseFloat((food.fiberGrams * portionMultiplier).toFixed(1));
  const currentWeight = Math.round(food.totalWeightGrams * portionMultiplier);

  const hasAllergies =
    food.allergens.length > 0 && !food.allergens.includes('no-allergies');
  const steps = getFoodPreparation(food);
  const isDishSpecific = food.id === 'food-040';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`recipe-title-${food.id}`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          onClose();
        }
      }}
      className="m-auto w-[94vw] max-w-[900px] max-h-[88vh] overflow-y-auto rounded-[16px] border border-[#E4DCEB] bg-white p-0 text-[#30243D] shadow-lg backdrop:bg-[#30243D]/35"
    >
      {/* HEADER */}
      <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm border-b border-[#E4DCEB] px-6 py-5 sm:px-8 flex items-start justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EDE4FA] text-[#503080] text-[11px] font-semibold">
              <Utensils className="w-3 h-3 text-[#7654B5]" />
              <span>Recipe &amp; Preparation Guide</span>
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                food.category === 'Veg'
                  ? 'bg-[#DAF5F2] text-[#23645F] border-[#B8E5DF]'
                  : food.category === 'Non-veg'
                    ? 'bg-[#FCE2ED] text-[#833655] border-[#F2C3D7]'
                    : 'bg-[#FEF5EA] text-[#92400E] border-[#F5D9B8]'
              }`}
            >
              {food.category}
            </span>
            {food.region.map((r) => (
              <span
                key={r}
                className="px-2.5 py-0.5 rounded-full bg-[#FAF8F5] text-[#675A72] border border-[#E4DCEB] text-[11px] font-medium"
              >
                {r}
              </span>
            ))}
          </div>

          <h2
            id={`recipe-title-${food.id}`}
            className="text-xl sm:text-2xl font-bold text-[#30243D] tracking-tight leading-snug"
          >
            {food.name}
          </h2>

          <p className="text-xs sm:text-sm text-[#675A72]">
            Serving size:{' '}
            <strong className="text-[#30243D]">
              {portionMultiplier !== 1.0 ? `${portionMultiplier}× ` : ''}
              {food.serving}
            </strong>{' '}
            ({currentWeight}g)
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close recipe popup"
          className="shrink-0 rounded-xl bg-[#F5F0FA] hover:bg-[#EDE4FA] border border-[#E4DCEB] p-2.5 text-[#675A72] hover:text-[#30243D] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7654B5]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="p-6 sm:p-8 space-y-6">
        {/* NUTRITION SUMMARY TILES */}
        <section aria-label="Nutrition summary">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="p-3.5 rounded-2xl bg-[#F5F0FA] border border-[#E4DCEB] text-center">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#675A72]">
                Calories
              </span>
              <span className="mt-0.5 inline-flex items-center justify-center gap-1 text-base font-bold text-[#7654B5] tabular-nums">
                <Flame className="w-3.5 h-3.5" />
                {currentCalories}
              </span>
              <span className="block text-[10px] text-[#756A7E]">kcal</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E4DCEB] text-center">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#675A72]">
                Protein
              </span>
              <span className="mt-0.5 block text-base font-bold text-[#30243D] tabular-nums">
                {currentProtein}g
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E4DCEB] text-center">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#675A72]">
                Carbs
              </span>
              <span className="mt-0.5 block text-base font-bold text-[#30243D] tabular-nums">
                {currentCarbs}g
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E4DCEB] text-center">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#675A72]">
                Fat
              </span>
              <span className="mt-0.5 block text-base font-bold text-[#30243D] tabular-nums">
                {currentFat}g
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#DAF5F2] border border-[#B8E5DF] text-center col-span-2 sm:col-span-1">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#23645F]">
                Fiber
              </span>
              <span className="mt-0.5 block text-base font-bold text-[#23645F] tabular-nums">
                {currentFiber}g
              </span>
            </div>
          </div>
        </section>

        {/* TWO-COLUMN MAIN CONTENT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Ingredients & Allergy Information */}
          <div className="lg:col-span-5 space-y-4">
            <section className="p-5 rounded-2xl bg-[#FAF8F5] border border-[#E4DCEB] space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[#30243D]">
                Ingredients &amp; Quantities
              </h3>
              {food.parsedIngredients && food.parsedIngredients.length > 0 ? (
                <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#675A72] leading-relaxed">
                  {food.parsedIngredients.map((ingredient, index) => (
                    <li key={index}>{ingredient}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#675A72]">
                  {food.ingredients || 'Ingredient quantities are not specified in the dataset.'}
                </p>
              )}
            </section>

            <section className="p-5 rounded-2xl bg-[#F5F0FA] border border-[#E4DCEB] space-y-2.5">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[#30243D]">
                Allergy Information
              </h3>
              {hasAllergies ? (
                <div className="flex flex-wrap gap-1.5">
                  {food.allergens.map((alg, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FCE2ED] text-[#833655] border border-[#F2C3D7] text-xs font-semibold"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>{alg}</span>
                    </span>
                  ))}
                </div>
              ) : food.allergens && food.allergens.length > 0 ? (
                <p className="text-xs text-[#675A72] leading-relaxed">
                  No major declared allergens listed. Always verify individual ingredients above for personal sensitivities.
                </p>
              ) : (
                <p className="text-xs text-[#92400E] bg-[#FEF5EA] border border-[#F5D9B8] rounded-xl p-2.5 leading-relaxed">
                  Allergen status is unverified in dataset metadata—review the ingredient list above carefully.
                </p>
              )}
            </section>
          </div>

          {/* Right Column: Step-by-Step Preparation */}
          <section className="lg:col-span-7 p-5 sm:p-6 rounded-2xl bg-white border border-[#E4DCEB] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4DCEB]">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#7654B5]" />
                <h3 className="text-base font-semibold text-[#30243D]">
                  Step-by-Step Preparation
                </h3>
              </div>
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-[#EDE4FA] text-[#503080]">
                {isDishSpecific ? 'Dish-specific guide' : 'Suggested method'}
              </span>
            </div>

            {!isDishSpecific && (
              <p className="text-xs text-[#675A72] bg-[#FAF8F5] border border-[#E4DCEB] rounded-lg p-3 leading-relaxed">
                Suggested preparation method based on dish type. The reference dataset lists ingredients without verified cooking times, so adjust heat and timing to your kitchen equipment.
              </p>
            )}

            <ol className="space-y-3">
              {steps.map((step, index) => (
                <li
                  key={index}
                  className="flex items-start gap-3 text-sm leading-relaxed text-[#675A72]"
                >
                  <span className="w-6 h-6 rounded-full bg-[#EDE4FA] text-[#503080] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    {index + 1}
                  </span>
                  <span className="text-[#30243D]">{step}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </dialog>
  );
}
