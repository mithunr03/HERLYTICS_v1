import type { IndianFoodItem } from '../data/foodsData';

/**
 * The food dataset contains ingredients, but no cooking instructions.
 * These are suggested methods, grouped by the dish name and preparation style.
 */
export function getFoodPreparation(food: IndianFoodItem): string[] {
  if (food.id === 'food-040') return [
    'Wash the lettuce, cabbage, carrot, cucumber and capsicum under running water. Pat the lettuce dry. Shred the cabbage, grate the carrot and dice the cucumber, capsicum and onion.',
    'Finely mince the ginger and garlic. Rub them onto the chicken with a small pinch of the listed salt.',
    'Heat a nonstick pan over medium heat. Cook the chicken, turning as needed, until the thickest part reaches 74°C (165°F). Transfer to a clean board and rest for a few minutes.',
    'Slice the cooked chicken into bite-sized strips. Combine the lettuce, cabbage, carrot, cucumber, capsicum and onion in a bowl.',
    'Add the chicken and toss gently. Taste before adding any more salt. The source ingredient list does not specify sesame or dressing; add sesame only if desired and suitable for your allergies.',
    'Serve immediately, or refrigerate the cooked chicken and vegetables separately until ready to assemble.',
  ];
  const name = food.name.toLowerCase();
  const ingredients = food.parsedIngredients.join(', ').toLowerCase();
  const has = (pattern: RegExp) => pattern.test(name);
  const protein = /chicken|prawn|fish|salmon|mutton|meat|turkey|pork/.test(ingredients);
  const cookProtein = /chicken|turkey/.test(ingredients)
    ? 'Cook the poultry separately until its thickest part reaches 74°C (165°F). Rest briefly, then cut into bite-sized pieces.'
    : 'Cook any raw meat or seafood separately until safely cooked through, then cut into bite-sized pieces.';

  if (has(/salad|slaw/)) {
    return [
      'Wash the vegetables under running water. Drain and pat dry, then chop the vegetables and herbs into bite-sized pieces.',
      ...(protein ? [cookProtein] : []),
      'Combine the vegetables in a large bowl. Add any cooked beans, grains, tofu or other prepared ingredients listed above.',
      'If a dressing is listed, whisk its ingredients together in a small bowl. Otherwise, season to taste with the listed salt and spices.',
      'Add the cooked protein if using. Toss gently with the dressing just before serving and serve fresh.',
    ];
  }
  if (has(/raita|yogurt|yoghurt/) && !has(/smoothie|shake/)) return [
    'Wash and prepare the listed vegetables or fruit. Grate or chop them into small pieces.',
    'If the ingredients include potato or another vegetable requiring cooking, cook it until tender and cool completely.',
    'Whisk the yogurt until smooth. Stir in the prepared produce and listed seasonings.',
    'Chill until ready to serve. Stir once more before serving.',
  ];
  if (has(/dosa|idli|uttapam/)) return [
    'Prepare the batter using the listed flours or grains. If using whole rice and lentils, soak, drain and grind them with water into a smooth batter.',
    'For a fermented batter, cover and leave until slightly risen and bubbly. Instant flour batters can rest for 15–20 minutes.',
    has(/idli/) ? 'Pour batter into greased idli moulds and steam for about 10–15 minutes, until a toothpick comes out clean.' : 'Heat a lightly greased flat pan. Pour in batter and spread thinly for dosa or leave thicker for uttapam.',
    has(/idli/) ? 'Rest for 2 minutes, then loosen the idlis from the moulds and serve.' : 'Cook until the underside is golden and the top is set. Flip if needed and cook through before serving.',
  ];
  if (has(/roti|paratha|cheela|chilla|khakra|poori|puri|flatbread/)) return [
    'Measure the listed flours and seasonings. Add water gradually and mix into a soft dough, or a pourable batter for cheela.',
    'For dough, knead until smooth and rest covered for 15–20 minutes. If there is a filling, chop and cook it until tender, then let it cool.',
    has(/cheela|chilla/) ? 'Heat a lightly greased pan and spread a ladle of batter into a thin round.' : 'Divide the dough into portions and roll into rounds. Enclose the cooled filling if making stuffed flatbread.',
    has(/poori|puri/) ? 'Carefully fry the rounds in hot oil until puffed and golden, turning once. Drain on paper.' : 'Cook on a hot griddle, turning until both sides have golden spots and the center is cooked. Use the listed oil sparingly if needed.',
    'Serve warm.',
  ];
  if (has(/khich|khichdi|pulao|pulav|biryani|rice|pilaf|dalia|quinoa/)) return [
    has(/fried rice/) ? 'Cook the rice according to the packet instructions. Spread it in a shallow container and refrigerate promptly until chilled. Wash and chop the vegetables.' : 'Rinse the listed rice or grains. Soak if the variety needs it, then drain. Wash and chop the vegetables.',
    'If oil and spices are listed, warm the oil in a pot and briefly stir the spices until fragrant. Add aromatics and cook until softened.',
    ...(protein ? [cookProtein] : []),
    has(/fried rice/) ? 'Add the vegetables and stir-fry until tender. Add the chilled rice and any cooked protein; stir until steaming hot throughout.' : 'Add the grains, vegetables and any lentils. Stir to coat, then add water according to the grain and lentil cooking instructions.',
    ...(has(/fried rice/) ? [] : ['Bring to a boil, cover and simmer until the grains and lentils are tender. Add a little more water if needed. Stir in any separately cooked protein.']),
    has(/fried rice/) ? 'Serve immediately while hot.' : 'Rest covered for 5 minutes, then fluff or stir gently and serve.',
  ];
  if (has(/chutney/)) return [
    'Wash the produce and herbs. Remove tough stems and chop the ingredients into small pieces.',
    'If the ingredients call for cooking, sauté them until softened and let them cool.',
    'Blend with the listed seasonings and a little water as needed. Taste and adjust the seasoning.',
    'Transfer to a clean container and serve fresh or refrigerate promptly.',
  ];
  if (has(/smoothie|shake|juice|milk|coffee|tea|water|kadha|infusion/)) {
    if (has(/tea|coffee|water|kadha|infusion|milk/) && !has(/smoothie|shake/)) return [
      'Measure the listed ingredients and wash any fresh produce or herbs.',
      'Prepare the liquid base. For tea or an infusion, steep the listed herbs or spices in hot water; for coffee, brew as usual. Cook any raw grain-based milk ingredients before straining.',
      'Strain if needed, then stir in the remaining listed ingredients. Allow to cool if serving chilled.',
      'Serve in a clean cup or glass.',
    ];
    return [
      'Wash and chop the listed fruit or vegetables. Measure the liquid and other ingredients.',
      'Add the liquid to a blender, followed by the produce and remaining ingredients.',
      'Blend until smooth, adding a little water if needed. Strain only if desired.',
      'Pour into a glass and serve promptly.',
    ];
  }
  if (has(/porridge|oatmeal|upma|poha|toast|sandwich|overnight oats/)) return [
    'Measure the listed grains or bread and wash or chop any produce.',
    has(/toast|sandwich/) ? 'Prepare the filling, cooking any ingredients that need heat until done. Toast the bread in a pan or toaster.' : has(/overnight/) ? 'Mix the oats with the listed liquid in a covered container and refrigerate overnight.' : 'Cook the grains according to their packet instructions, using water or the listed liquid until tender.',
    'Prepare any remaining vegetables or seasonings. Sauté ingredients that need cooking until tender.',
    'Assemble the toast or stir the prepared additions into the cooked or soaked grains. Serve at the appropriate temperature.',
  ];
  if (has(/tikki|kebab|cutlet|vada|fingers|dumpling|lollipop/)) return [
    'Prepare the filling by washing, chopping and cooking the listed vegetables or protein until done. Drain excess liquid and cool.',
    'Mash or finely chop the filling. Mix with the listed seasonings and any binding ingredients.',
    'Shape into small patties, rolls or filled dumplings as appropriate. For dumplings, seal the filling inside the dough.',
    'Pan-cook patties in a lightly oiled pan, turning until browned and hot throughout. Steam dumplings until the wrapper and filling are cooked.',
    'Check the center is cooked through and serve warm.',
  ];
  if (has(/baked|roast|grill/)) return [
    'Wash and cut the listed vegetables. Pat any protein dry and prepare it separately from the vegetables.',
    'Preheat the oven to 200°C (400°F), or heat a grill pan over medium heat.',
    'Toss the ingredients with the listed oil and seasonings. Arrange in a single layer on a tray or grill pan.',
    'Cook, turning as needed, until vegetables are tender and any meat or seafood is safely cooked through. Poultry should reach 74°C (165°F).',
    'Rest any cooked protein briefly, then serve with the vegetables.',
  ];
  if (has(/chaat|chat|bhel|wrap|roll|sizzler/)) return [
    'Wash and chop the listed vegetables and herbs. Prepare any beans, grains or protein by cooking them until tender.',
    'Mix the listed seasonings and sauces in a small bowl. Keep crunchy ingredients separate until serving.',
    'Combine the filling ingredients with the seasonings. If using a wrap, warm it briefly and place the filling in the center.',
    'Fold the wrap or arrange the mixture on a plate. Add any crunchy toppings just before serving.',
  ];
  if (has(/boiled|roasted chickpeas|makhana/)) return [
    'Measure and rinse the main ingredient. Peel and cut vegetables into even pieces if applicable.',
    has(/boiled/) ? 'Cover with water in a pot and simmer until tender when pierced with a fork.' : 'Heat a dry or lightly oiled pan over medium-low heat and roast, stirring frequently, until crisp.',
    'Drain excess water if needed, then add the listed seasonings.',
    'Serve warm or allow to cool before serving.',
  ];
  if (food.associativity === '0') return [
    'Wash and chop the listed produce. Measure the remaining ingredients and prepare any raw protein separately.',
    ...(protein ? [cookProtein] : []),
    'Heat a pan over medium heat. Add the listed oil if present, then cook aromatics until fragrant.',
    'Add the vegetables or tofu and stir until tender. Mix in the listed sauces and seasonings, and heat until evenly combined.',
    'Add any cooked protein, stir through and serve warm.',
  ];
  return [
    'Measure the listed ingredients. Wash and chop the vegetables and herbs. Rinse any dry lentils or beans and soak if required.',
    'Cook dried beans or lentils in fresh water until tender, following their packet instructions. Prepare any raw protein separately.',
    'Warm the listed oil in a pan if using. Add aromatics and spices and stir over medium heat until fragrant.',
    'Add the vegetables and cook until softened. Stir in the cooked beans, lentils or protein and any listed liquid.',
    'Simmer until all ingredients are cooked and the desired consistency is reached. Add the herbs and serve warm.',
  ];
}
