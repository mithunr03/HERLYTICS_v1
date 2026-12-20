import test from 'node:test';
import assert from 'node:assert/strict';
import { INDIAN_FOOD_ITEMS } from '../src/data/foodsData.ts';
import { getFoodPreparation } from '../src/utils/foodPreparation.ts';

test('every food has an ordered suggested preparation', () => {
  for (const food of INDIAN_FOOD_ITEMS) {
    const steps = getFoodPreparation(food);
    assert.ok(steps.length >= 3, food.name);
    assert.ok(steps.every((step) => step.trim().length > 0), food.name);
  }
});

test('sesame chicken salad includes poultry cooking and flags missing sesame', () => {
  const food = INDIAN_FOOD_ITEMS.find((item) => item.id === 'food-040');
  assert.ok(food);
  const steps = getFoodPreparation(food).join(' ');
  assert.match(steps, /74°C/);
  assert.match(steps, /does not specify sesame/);
});
