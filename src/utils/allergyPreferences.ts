export interface StoredNutritionPreferences {
  allergies: string[];
  dietaryPreferencesConfirmed: boolean;
  dietPreference: 'All' | 'Veg' | 'Non-veg' | 'Eggetarian';
}

export const COMMON_ALLERGENS: { id: string; label: string; examples: string }[] = [
  { id: 'dairy', label: 'Milk / Dairy', examples: 'milk, paneer, curd, ghee, butter, cheese' },
  { id: 'soy', label: 'Soy', examples: 'soya, tofu, edamame, soyabean' },
  { id: 'nut', label: 'Tree Nuts', examples: 'almonds, walnuts, cashews, pistachios' },
  { id: 'peanut', label: 'Peanuts', examples: 'peanuts, groundnuts, peanut butter' },
  { id: 'gluten', label: 'Wheat / Gluten', examples: 'atta, wheat, maida, roti, semolina, oats' },
  { id: 'egg', label: 'Eggs', examples: 'eggs, omelette, mayonnaise' },
  { id: 'fish', label: 'Fish', examples: 'salmon, rohu, katla, mackerel, tuna' },
  { id: 'shellfish', label: 'Shellfish', examples: 'prawns, shrimp, crab, lobster' },
];

function getStorageKey(email?: string): string {
  const normalized = (email || 'guest').trim().toLowerCase() || 'guest';
  return `herlytics_nutrition_prefs_${normalized}`;
}

export function loadNutritionPreferences(email?: string): StoredNutritionPreferences {
  try {
    const raw = localStorage.getItem(getStorageKey(email));
    if (!raw) {
      return {
        allergies: [],
        dietaryPreferencesConfirmed: false,
        dietPreference: 'Veg',
      };
    }
    const parsed = JSON.parse(raw) as Partial<StoredNutritionPreferences>;
    return {
      allergies: Array.isArray(parsed.allergies) ? parsed.allergies : [],
      dietaryPreferencesConfirmed: Boolean(parsed.dietaryPreferencesConfirmed),
      dietPreference: parsed.dietPreference || 'Veg',
    };
  } catch {
    return {
      allergies: [],
      dietaryPreferencesConfirmed: false,
      dietPreference: 'Veg',
    };
  }
}

export function saveNutritionPreferences(
  email: string | undefined,
  prefs: StoredNutritionPreferences
): void {
  try {
    localStorage.setItem(getStorageKey(email), JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

export function formatAllergenLabel(id: string): string {
  const found = COMMON_ALLERGENS.find((a) => a.id === id.toLowerCase().trim());
  if (found) return found.label;
  return id
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
