import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { AppScreen, Recipe, UserProfile } from '../types';
import { IndianFoodItem, INDIAN_FOOD_ITEMS, ALL_REGIONS, ALL_MEAL_TYPES, ALL_ALLERGENS } from '../data/foodsData';
import { isFoodAllergySafe, isRecipeAllergySafe } from '../data/dietEngine';
import { FoodCard } from './FoodCard';
import { AllergyGatePanel } from './AllergyGatePanel';
import { getOrderingLinks, openProviderLink } from '../utils/orderingLinks';
import { nutritionApi } from '../lib/api';
import {
  Search,
  Filter,
  Flame,
  ArrowUpDown,
  X,
  ShoppingBag,
  ExternalLink,
  Leaf,
  ShieldAlert,
  ChevronRight,
  Info,
  Heart,
  Clock
} from 'lucide-react';

interface RecipeLibraryProps {
  setScreen: (screen: AppScreen) => void;
  userProfile?: UserProfile;
  onUpdateAllergyPreferences?: (prefs: {
    allergies: string[];
    dietPreference?: 'All' | 'Veg' | 'Non-veg' | 'Eggetarian';
  }) => void;
}

export const RecipeLibrary: React.FC<RecipeLibraryProps> = ({
  setScreen,
  userProfile,
  onUpdateAllergyPreferences,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedMealType, setSelectedMealType] = useState<string>('All');
  const [selectedAllergies, setSelectedAllergies] = useState<string[]>(
    userProfile?.allergies || []
  );
  const allergiesConfirmed = Boolean(userProfile?.dietaryPreferencesConfirmed);
  const [sortBy, setSortBy] = useState<'default' | 'calories_asc' | 'calories_desc' | 'protein_desc' | 'fiber_desc' | 'carbon_asc'>('default');

  const [activeFood, setActiveFood] = useState<IndianFoodItem | null>(null);
  const [userCity, setUserCity] = useState<string>('');

  // Backend-persisted Curated PCOS Recipes & Favorites
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [recipePage, setRecipePage] = useState(1);
  const [recipeTotalPages, setRecipeTotalPages] = useState(1);
  const [recipeSearch, setRecipeSearch] = useState('');
  const [recipeCategory, setRecipeCategory] = useState('All');
  const [recipesLoading, setRecipesLoading] = useState(true);
  const [activeRecipe, setActiveRecipe] = useState<Recipe | null>(null);

  const loadRecipes = useCallback(async () => {
    setRecipesLoading(true);
    try {
      const res = await nutritionApi.listRecipes({
        page: recipePage,
        limit: 4,
        search: recipeSearch.trim() || undefined,
        category: recipeCategory,
      });
      setRecipes(res.items);
      setRecipeTotalPages(res.totalPages);
    } catch {
      setRecipes([]);
    } finally {
      setRecipesLoading(false);
    }
  }, [recipePage, recipeSearch, recipeCategory]);

  useEffect(() => {
    void loadRecipes();
  }, [loadRecipes]);

  const handleToggleFavorite = async (recipe: Recipe) => {
    try {
      if (recipe.isFavorite) {
        await nutritionApi.removeFavorite(recipe.id);
      } else {
        await nutritionApi.addFavorite(recipe.id);
      }
      setRecipes((prev) =>
        prev.map((r) =>
          r.id === recipe.id ? { ...r, isFavorite: !recipe.isFavorite } : r,
        ),
      );
      if (activeRecipe?.id === recipe.id) {
        setActiveRecipe({ ...activeRecipe, isFavorite: !recipe.isFavorite });
      }
    } catch {
      // ignore if not authenticated
    }
  };

  const handleOpenRecipeDetail = async (recipe: Recipe) => {
    setActiveRecipe(recipe);
    try {
      const fresh = await nutritionApi.getRecipe(recipe.id);
      setActiveRecipe(fresh);
    } catch {
      // keep existing recipe snapshot
    }
  };

  const toggleAllergy = (allergy: string) => {
    setSelectedAllergies((prev) =>
      prev.includes(allergy) ? prev.filter((a) => a !== allergy) : [...prev, allergy]
    );
  };

  const filteredFoods = useMemo(() => {
    let result = INDIAN_FOOD_ITEMS.filter((f) => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = f.name.toLowerCase().includes(q);
        const matchesIngredients = f.ingredients.toLowerCase().includes(q);
        const matchesCategory = f.associativityCategory.toLowerCase().includes(q);
        if (!matchesName && !matchesIngredients && !matchesCategory) return false;
      }

      // Region
      if (selectedRegion !== 'All' && !f.region.includes(selectedRegion)) {
        return false;
      }

      // Category
      if (selectedCategory !== 'All' && f.category !== selectedCategory) {
        return false;
      }

      // Meal Type
      if (selectedMealType !== 'All' && !f.mealTypes.includes(selectedMealType)) {
        return false;
      }

      // Allergy exclusions (hard exclusion across allergens + ingredient variants)
      const combinedAllergies = Array.from(
        new Set([...(userProfile?.allergies || []), ...selectedAllergies])
      );
      if (!isFoodAllergySafe(f, combinedAllergies).isSafe) {
        return false;
      }

      return true;
    });

    // Sorting
    if (sortBy === 'calories_asc') {
      result.sort((a, b) => a.calories - b.calories);
    } else if (sortBy === 'calories_desc') {
      result.sort((a, b) => b.calories - a.calories);
    } else if (sortBy === 'protein_desc') {
      result.sort((a, b) => b.proteinGrams - a.proteinGrams);
    } else if (sortBy === 'fiber_desc') {
      result.sort((a, b) => b.fiberGrams - a.fiberGrams);
    } else if (sortBy === 'carbon_asc') {
      result.sort((a, b) => a.carbonFootprintKgCO2e - b.carbonFootprintKgCO2e);
    }

    return result;
  }, [searchQuery, selectedRegion, selectedCategory, selectedMealType, selectedAllergies, userProfile?.allergies, sortBy]);

  const safeRecipes = useMemo(() => {
    const combinedAllergies = Array.from(
      new Set([...(userProfile?.allergies || []), ...selectedAllergies])
    );
    return recipes.filter((r) => isRecipeAllergySafe(r, combinedAllergies).isSafe);
  }, [recipes, selectedAllergies, userProfile?.allergies]);

  // Find relevant alternatives when modal is open
  const relatedAlternatives = useMemo(() => {
    if (!activeFood) return [];
    return INDIAN_FOOD_ITEMS.filter(
      (f) =>
        f.id !== activeFood.id &&
        f.category === activeFood.category &&
        f.associativity === activeFood.associativity
    ).slice(0, 3);
  }, [activeFood]);

  return (
    <div className="min-h-[calc(100vh-80px)] p-4 sm:p-6 bg-[#FAF8F5]">
      <div className="max-w-7xl mx-auto space-y-5">

        {/* HEADER */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 rounded-[10px] border border-[#E4DCEB]">
          <div className="space-y-1">
            <div className="text-xs font-medium text-[#503080]">
              Healthy Indian Food Dataset · 753 Records
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-[#30243D]">
              Indian Recipe & Food Library
            </h1>
            <p className="text-sm text-[#675A72] max-w-2xl leading-relaxed">
              Explore authentic regional Indian dishes with laboratory-calibrated nutrition, ingredients, carbon footprints, and direct buying links for Swiggy & Zomato.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setScreen('nutrition')}
              className="px-4 py-2 rounded-lg bg-[#7654B5] hover:bg-[#65449F] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Open Diet Planner
            </button>
          </div>
        </div>

        {/* MANDATORY ALLERGY CHECK / ACTIVE EXCLUSIONS BAR */}
        <AllergyGatePanel
          allergies={userProfile?.allergies || selectedAllergies}
          confirmed={allergiesConfirmed}
          contextTitle="recipes and Indian food recommendations"
          onSave={(prefs) => {
            setSelectedAllergies(prefs.allergies);
            onUpdateAllergyPreferences?.({ allergies: prefs.allergies });
          }}
        />

        {allergiesConfirmed && (
          <>
            {/* CURATED PCOS RECIPES (BACKEND-PERSISTED & FAVORITABLE) */}
            <div className="bg-white p-6 rounded-3xl border border-[#E4DCEB] shadow-xs space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-[#30243D]">
                    Curated PCOS &amp; Hormone-Balance Recipes
                  </h2>
                  <p className="text-xs text-[#675A72]">
                    Save your favorite recipes to your profile for quick meal planning.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={recipeSearch}
                    onChange={(e) => {
                      setRecipePage(1);
                      setRecipeSearch(e.target.value);
                    }}
                    placeholder="Search curated recipes..."
                    className="px-3 py-2 rounded-xl border border-[#E4DCEB] bg-[#FAF8F5] text-xs text-[#30243D] focus:outline-none focus:border-[#7654B5]"
                  />
                  {['All', 'PCOS Friendly', 'Hormone Balance', 'Anti-inflammatory', 'High Protein'].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setRecipePage(1);
                        setRecipeCategory(cat);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition-all cursor-pointer ${recipeCategory === cat
                        ? 'bg-[#7654B5] text-white border-[#7654B5]'
                        : 'bg-[#FAF8F5] text-[#675A72] border-[#E4DCEB]'
                        }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {recipesLoading ? (
                <p className="text-xs text-[#675A72]">Loading curated recipes...</p>
              ) : recipes.length === 0 ? (
                <p className="text-xs text-[#675A72]">
                  Sign in and seed the database to browse saved curated recipes.
                </p>
              ) : safeRecipes.length === 0 ? (
                <p className="text-xs text-[#675A72]">
                  No curated recipes matched your current allergy exclusions. Update your allergy preferences above or consult a registered dietitian for tailored options.
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {safeRecipes.map((recipe) => (
                      <div
                        key={recipe.id}
                        className="rounded-2xl border border-[#E4DCEB] bg-[#FAF8F5] overflow-hidden flex flex-col justify-between"
                      >
                        <div>
                          <div className="relative h-36">
                            <img
                              src={recipe.image}
                              alt={recipe.title}
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => void handleToggleFavorite(recipe)}
                              aria-label={recipe.isFavorite ? 'Remove favorite' : 'Save favorite'}
                              className={`absolute top-2.5 right-2.5 p-2 rounded-full bg-white/90 shadow-xs transition-colors cursor-pointer ${recipe.isFavorite ? 'text-[#7654B5]' : 'text-[#675A72]'
                                }`}
                            >
                              <Heart
                                className="w-4 h-4"
                                fill={recipe.isFavorite ? 'currentColor' : 'none'}
                              />
                            </button>
                          </div>
                          <div className="p-4 space-y-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7654B5]">
                              {recipe.category}
                            </span>
                            <h3 className="text-sm font-bold text-[#30243D] line-clamp-2">
                              {recipe.title}
                            </h3>
                            <div className="flex items-center gap-3 text-[11px] text-[#675A72]">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" /> {recipe.prepTime}
                              </span>
                              <span>{recipe.calories} kcal · {recipe.proteinGrams}g P</span>
                            </div>
                          </div>
                        </div>
                        <div className="px-4 pb-4">
                          <button
                            type="button"
                            onClick={() => void handleOpenRecipeDetail(recipe)}
                            className="w-full py-2 rounded-xl bg-white border border-[#E4DCEB] text-xs font-semibold text-[#30243D] hover:border-[#7654B5] transition-colors cursor-pointer"
                          >
                            View Recipe
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {recipeTotalPages > 1 && (
                    <div className="flex items-center justify-end gap-2 pt-2 text-xs">
                      <button
                        type="button"
                        disabled={recipePage <= 1}
                        onClick={() => setRecipePage((p) => Math.max(1, p - 1))}
                        className="px-3 py-1.5 rounded-xl border border-[#E4DCEB] disabled:opacity-50 cursor-pointer"
                      >
                        Previous
                      </button>
                      <span className="text-[#675A72]">
                        Page {recipePage} of {recipeTotalPages}
                      </span>
                      <button
                        type="button"
                        disabled={recipePage >= recipeTotalPages}
                        onClick={() => setRecipePage((p) => Math.min(recipeTotalPages, p + 1))}
                        className="px-3 py-1.5 rounded-xl border border-[#E4DCEB] disabled:opacity-50 cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* SEARCH & FILTERS BAR */}
            <div className="bg-white p-6 rounded-3xl border border-[#E4DCEB] shadow-xs space-y-4">
              <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                {/* Search Input */}
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#675A72]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search food name, ingredients (e.g. cauliflower, dal, chicken, millets)..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#E4DCEB] bg-[#FAF8F5] text-xs text-[#30243D] focus:bg-white focus:outline-none focus:border-[#7654B5]"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#675A72] hover:text-[#30243D]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Sort Dropdown */}
                <div className="flex items-center gap-2 shrink-0">
                  <ArrowUpDown className="w-4 h-4 text-[#675A72]" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="px-3 py-2.5 rounded-2xl border border-[#E4DCEB] bg-[#FAF8F5] text-xs text-[#675A72] font-semibold focus:bg-white focus:outline-none focus:border-[#7654B5]"
                  >
                    <option value="default">Default Order</option>
                    <option value="calories_asc">Calories (Lowest first)</option>
                    <option value="calories_desc">Calories (Highest first)</option>
                    <option value="protein_desc">Protein (Highest first)</option>
                    <option value="fiber_desc">Fiber (Highest first)</option>
                    <option value="carbon_asc">Carbon Footprint (Lowest first)</option>
                  </select>
                </div>
              </div>

              {/* FILTER PILLS */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[#FAF8F5]">
                {/* Region */}
                <div className="space-y-1.5">
                  <span className="text-[10px] uppercase font-bold text-[#675A72] tracking-wider block">
                    Region
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {['All', ...ALL_REGIONS].map((r) => (
                      <button
                        key={r}
                        onClick={() => setSelectedRegion(r)}
                        className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all ${selectedRegion === r
                          ? 'bg-[#7654B5] text-white shadow-xs'
                          : 'bg-[#FAF8F5] text-[#675A72] hover:bg-[#E4DCEB]'
                          }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dietary Category */}
                <div className="space-y-1.5">
                  <span className="text-[10px] uppercase font-bold text-[#675A72] tracking-wider block">
                    Dietary Category
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {['All', 'Veg', 'Eggetarian', 'Non-veg'].map((c) => (
                      <button
                        key={c}
                        onClick={() => setSelectedCategory(c)}
                        className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all ${selectedCategory === c
                          ? 'bg-[#675A72] text-white shadow-xs'
                          : 'bg-[#FAF8F5] text-[#675A72] hover:bg-[#E4DCEB]'
                          }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Meal Course */}
                <div className="space-y-1.5">
                  <span className="text-[10px] uppercase font-bold text-[#675A72] tracking-wider block">
                    Meal Course
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {['All', 'Breakfast', 'Lunch', 'Dinner', 'Snacks', 'Beverages'].map((m) => (
                      <button
                        key={m}
                        onClick={() => setSelectedMealType(m)}
                        className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all ${selectedMealType === m
                          ? 'bg-[#7654B5] text-white shadow-xs'
                          : 'bg-[#FAF8F5] text-[#675A72] hover:bg-[#E4DCEB]'
                          }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* ALLERGEN EXCLUSIONS */}
              <div className="pt-2 border-t border-[#FAF8F5] space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#675A72]">
                  <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />
                  <span>Filter Out Allergens:</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_ALLERGENS.map((alg) => {
                    const isSelected = selectedAllergies.includes(alg);
                    return (
                      <button
                        key={alg}
                        onClick={() => toggleAllergy(alg)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all capitalize ${isSelected
                          ? 'bg-rose-600 text-white shadow-xs'
                          : 'bg-[#FAF8F5] text-[#675A72] hover:bg-[#E4DCEB]'
                          }`}
                      >
                        {isSelected ? `✕ ${alg}` : `+ ${alg}`}
                      </button>
                    );
                  })}
                  {selectedAllergies.length > 0 && (
                    <button
                      onClick={() => setSelectedAllergies([])}
                      className="px-2 py-1 text-[11px] text-[#675A72] hover:text-[#30243D] underline"
                    >
                      Clear all
                    </button>
                  )}
                </div>
              </div>

              {/* ACTIVE COUNT & DISCLAIMER */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-[#675A72] pt-1">
                <span>
                  Showing <strong>{filteredFoods.length}</strong> matching Indian healthy food records
                </span>
                <span className="italic text-[11px]">
                  Every card includes verified direct search redirects to Swiggy & Zomato
                </span>
              </div>
            </div>

            {/* FOOD CARDS GRID */}
            {filteredFoods.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
                {filteredFoods.map((food) => (
                  <FoodCard key={food.id} food={food} userCity={userCity} />
                ))}
              </div>
            ) : (
              <div className="p-12 text-center bg-white rounded-3xl border border-[#E4DCEB] space-y-4">
                <Info className="w-10 h-10 text-[#675A72] mx-auto opacity-40" />
                <h3 className="text-xl font-bold text-[#30243D]">
                  No dishes found matching your criteria
                </h3>
                <p className="text-xs text-[#675A72] max-w-md mx-auto">
                  Try loosening your search terms or clearing some of the allergen exclusions.
                </p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedRegion('All');
                    setSelectedCategory('All');
                    setSelectedMealType('All');
                    setSelectedAllergies([]);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#7654B5] text-white text-xs font-bold hover:bg-[#65449F] transition-colors"
                >
                  Reset All Filters
                </button>
              </div>
            )}
          </>
        )}

      </div>

      {/* CURATED RECIPE DETAIL MODAL */}
      {activeRecipe && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-[16px] max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-5 border border-[#E4DCEB] shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#7654B5]">
                  {activeRecipe.category} · {activeRecipe.prepTime}
                </span>
                <h3 className="text-2xl font-bold text-[#30243D]">
                  {activeRecipe.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveRecipe(null)}
                className="p-2 rounded-xl bg-[#FAF8F5] text-[#675A72] hover:text-[#30243D] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <img
              src={activeRecipe.image}
              alt={activeRecipe.title}
              className="w-full h-52 object-cover rounded-2xl"
            />

            <p className="text-xs text-[#675A72] leading-relaxed bg-[#FAF8F5] p-4 rounded-2xl">
              {activeRecipe.healthBenefits}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
              <div className="space-y-2">
                <h4 className="font-bold text-[#30243D]">Ingredients</h4>
                <ul className="space-y-1.5 text-[#675A72] list-disc pl-4">
                  {activeRecipe.ingredients.map((ing, i) => (
                    <li key={i}>{ing}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2">
                <h4 className="font-bold text-[#30243D]">Instructions</h4>
                <ol className="space-y-1.5 text-[#675A72] list-decimal pl-4">
                  {activeRecipe.instructions.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
