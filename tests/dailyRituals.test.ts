import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDefaultRituals,
  loadDailyRituals,
  saveDailyRituals,
} from '../src/utils/dailyRituals.ts';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

test('loadDailyRituals returns defaults when storage is empty and persists toggle within same day', () => {
  (globalThis as unknown as { localStorage: ReturnType<typeof createMemoryStorage> }).localStorage =
    createMemoryStorage();

  const initial = loadDailyRituals('user@example.com', '2026-12-23');
  assert.equal(initial.length, 4);
  assert.equal(initial.every((r) => r.done === false), true);

  initial[0].done = true;
  saveDailyRituals('user@example.com', initial, '2026-12-23');

  const reloadedSameDay = loadDailyRituals('user@example.com', '2026-12-23');
  assert.equal(reloadedSameDay[0].done, true);
  assert.equal(reloadedSameDay[1].done, false);
});

test('loadDailyRituals resets completion on a new day while keeping custom rituals', () => {
  (globalThis as unknown as { localStorage: ReturnType<typeof createMemoryStorage> }).localStorage =
    createMemoryStorage();

  const custom = [
    ...createDefaultRituals(),
    {
      id: 'custom-1',
      title: 'Evening chamomile tea',
      category: 'Rest' as const,
      done: true,
    },
  ];
  custom[0].done = true;
  saveDailyRituals('user@example.com', custom, '2026-12-23');

  const nextDay = loadDailyRituals('user@example.com', '2026-12-24');
  assert.equal(nextDay.length, 5);
  assert.equal(nextDay[4].title, 'Evening chamomile tea');
  assert.equal(nextDay.every((r) => r.done === false), true);
});
