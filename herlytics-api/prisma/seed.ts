import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const SEED_RECIPES = [
  {
    id: 'rec-1',
    title: 'Avocado & Sprouted Chickpea Buddha Bowl',
    category: 'PCOS Friendly',
    prepTime: '20 mins',
    calories: 380,
    proteinGrams: 14,
    carbsGrams: 42,
    fatGrams: 18,
    image:
      'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80',
    tags: ['PCOS Friendly', 'High Fiber', 'Vegan', 'Anti-inflammatory'],
    healthBenefits:
      'Rich in healthy monounsaturated fats and bioavailable zinc to support insulin sensitivity and skin clarity.',
    ingredients: [
      '1 cup sprouted chickpeas (boiled)',
      '1/2 ripe avocado, sliced',
      '1/2 cup cooked quinoa',
      '1 cup fresh baby spinach & arugula',
      '1 tbsp toasted pumpkin & sunflower seeds',
      'Dressing: Lemon juice, extra virgin olive oil, tahini, pinch of turmeric & pink salt',
    ],
    instructions: [
      'Rinse sprouted chickpeas and steam or lightly sauté in 1 tsp olive oil for 3 minutes.',
      'Arrange baby spinach and arugula as the base in a warm bowl.',
      'Add cooked quinoa, sprouted chickpeas, and sliced avocado side by side.',
      'Whisk lemon juice, tahini, olive oil, turmeric, salt, and 1 tbsp warm water into a smooth dressing.',
      'Drizzle dressing over the bowl and garnish with toasted pumpkin and sunflower seeds.',
    ],
  },
  {
    id: 'rec-2',
    title: 'Golden Turmeric & Golden Seed Hormone Smoothie',
    category: 'Hormone Balance',
    prepTime: '8 mins',
    calories: 290,
    proteinGrams: 12,
    carbsGrams: 32,
    fatGrams: 13,
    image:
      'https://images.unsplash.com/photo-1610970881699-44a5587cabec?auto=format&fit=crop&w=800&q=80',
    tags: ['Hormone Balance', 'Anti-inflammatory', 'Quick & Easy'],
    healthBenefits:
      'Curcumin supports hepatic estrogen clearance while chia and flaxseeds aid healthy luteal phase progesterone balance.',
    ingredients: [
      '1 cup unsweetened almond or coconut milk',
      '1/2 frozen banana or 1/2 cup frozen cauliflower florets',
      '1/2 tsp fresh grated turmeric (or organic turmeric powder)',
      '1/4 tsp organic cinnamon',
      '1 tbsp ground flaxseeds',
      '1 tbsp plant protein or collagen powder',
      '1 pinch fresh black pepper (enhances curcumin absorption)',
    ],
    instructions: [
      'Add unsweetened almond milk and frozen fruit/cauliflower to a high-speed blender.',
      'Add turmeric, cinnamon, ground flaxseed, plant protein, and a pinch of black pepper.',
      'Blend on high for 60 seconds until creamy and golden.',
      'Pour into a chilled glass and top with extra ground flaxseeds.',
    ],
  },
  {
    id: 'rec-3',
    title: 'Herb-Crusted Baked Salmon with Roasted Asparagus',
    category: 'Anti-inflammatory',
    prepTime: '25 mins',
    calories: 450,
    proteinGrams: 36,
    carbsGrams: 12,
    fatGrams: 28,
    image:
      'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=800&q=80',
    tags: ['Anti-inflammatory', 'High Protein', 'PCOS Friendly'],
    healthBenefits:
      'Loaded with potent Omega-3 DHA/EPA that calms systemic follicular inflammation and promotes calm mood.',
    ingredients: [
      '180g wild-caught salmon fillet',
      '1 bundle fresh asparagus, woody ends trimmed',
      '1 tbsp extra virgin olive oil',
      '1 tbsp minced fresh dill and parsley',
      '1 clove garlic, minced',
      'Lemon wedges for serving',
    ],
    instructions: [
      'Preheat oven to 200°C (400°F) and line a baking sheet with parchment paper.',
      'Mix olive oil, minced garlic, fresh herbs, salt, and black pepper in a small bowl.',
      'Place salmon fillet and asparagus on the baking sheet and brush evenly with the herb mixture.',
      'Bake for 12 to 15 minutes until salmon flakes easily with a fork.',
      'Serve warm with a squeeze of fresh lemon juice.',
    ],
  },
  {
    id: 'rec-4',
    title: 'Spiced Lentil & Berry Antioxidant Bowl',
    category: 'High Protein',
    prepTime: '15 mins',
    calories: 340,
    proteinGrams: 18,
    carbsGrams: 48,
    fatGrams: 8,
    image:
      'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
    tags: ['High Protein', 'Vegetarian', 'Anti-inflammatory'],
    healthBenefits:
      'High in bioavailable iron and polyphenol antioxidants that combat cellular oxidative stress during your cycle.',
    ingredients: [
      '1 cup cooked brown lentils',
      '1/2 cup fresh wild blueberries or raspberries',
      '1/2 cup diced cucumbers & cherry tomatoes',
      '2 tbsp crumbled feta or vegan almond cheese',
      '1 tbsp pumpkin seeds',
      'Dressing: Apple cider vinegar & extra virgin olive oil',
    ],
    instructions: [
      'In a salad bowl, toss cooked lentils with apple cider vinegar and olive oil.',
      'Add cucumbers, cherry tomatoes, and fresh berries.',
      'Top with crumbled cheese and pumpkin seeds.',
      'Serve cold or at room temperature.',
    ],
  },
];

async function main() {
  for (const recipe of SEED_RECIPES) {
    await prisma.recipe.upsert({
      where: { id: recipe.id },
      update: {
        title: recipe.title,
        category: recipe.category,
        prepTime: recipe.prepTime,
        calories: recipe.calories,
        proteinGrams: recipe.proteinGrams,
        carbsGrams: recipe.carbsGrams,
        fatGrams: recipe.fatGrams,
        image: recipe.image,
        tags: recipe.tags,
        ingredients: recipe.ingredients,
        instructions: recipe.instructions,
        healthBenefits: recipe.healthBenefits,
      },
      create: recipe,
    });
  }
  console.log(`Seeded ${SEED_RECIPES.length} recipes.`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
