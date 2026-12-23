import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBmiDailyPlan,
  computeHabitSummary,
  createEmptyDayEntry,
  getBmiGuidanceContext,
} from '../src/utils/habitTracker.ts';
import type { HabitTrackerStore } from '../src/utils/habitTracker.ts';

test('buildBmiDailyPlan adapts activities and targets based on BMI band', () => {
  const empty = createEmptyDayEntry('2026-12-23');

  const underweightPlan = buildBmiDailyPlan(getBmiGuidanceContext(17.5), empty);
  const obesePlan = buildBmiDailyPlan(getBmiGuidanceContext(32.0), empty);

  assert.equal(
    underweightPlan.some((a) => a.id === 'bmi-nutrition-dense'),
    true,
  );
  assert.equal(
    obesePlan.some((a) => a.id === 'bmi-gentle-postmeal-walk'),
    true,
  );
  assert.equal(
    obesePlan.find((a) => a.id === 'track-water')?.title,
    'Drink 2.75 L of water',
  );
  assert.equal(
    underweightPlan.find((a) => a.id === 'track-water')?.title,
    'Drink 2 L of water',
  );
});

test('computeHabitSummary awards real streak and wellness bonus when daily plan tasks are completed consecutively', () => {
  const store: HabitTrackerStore = {
    waterGoalLiters: 2.5,
    stepGoal: 6000,
    entries: {
      '2026-12-21': {
        ...createEmptyDayEntry('2026-12-21'),
        waterLiters: 2.5,
        sleepHours: 7.5,
        steps: 6500,
        mood: 'Calm',
        completedPlanIds: ['bmi-balanced-plate'],
      },
      '2026-12-22': {
        ...createEmptyDayEntry('2026-12-22'),
        waterLiters: 2.5,
        sleepHours: 8,
        steps: 6000,
        mood: 'Balanced',
        completedPlanIds: ['bmi-balanced-plate'],
      },
      '2026-12-23': {
        ...createEmptyDayEntry('2026-12-23'),
        waterLiters: 2.5,
        sleepHours: 7.0,
        steps: 6200,
        mood: 'Energized',
        completedPlanIds: ['bmi-balanced-plate', 'bmi-moderate-movement'],
      },
    },
  };

  const summary = computeHabitSummary(store, '2026-12-23', {
    heightCm: 165,
    weightKg: 60,
  });
  assert.equal(summary.bmiContext.band, 'healthy');
  assert.equal(summary.currentStreak, 3);
  assert.equal(summary.longestStreak, 3);
  assert.equal(summary.rewardTier.label, '3-Day Consistency');
  assert.equal(summary.planCompletedCount, 6);
  assert.equal(summary.wellnessBonus, 8); // 5 (3-day tier) + 3 (progress bonus)
});

test('computeHabitSummary gives 0 bonus and 0 streak when no habits are logged', () => {
  const store: HabitTrackerStore = {
    waterGoalLiters: 2.5,
    stepGoal: 6000,
    entries: {},
  };

  const summary = computeHabitSummary(store, '2026-12-23');
  assert.equal(summary.currentStreak, 0);
  assert.equal(summary.wellnessBonus, 0);
  assert.equal(summary.rewardTier.label, 'No Active Streak');
});
