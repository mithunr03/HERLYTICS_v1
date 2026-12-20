import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysToKey,
  buildCycleMap,
  computePeriodDuration,
  diffDaysKeys,
  toDateKey,
} from '../src/utils/cycleCalculations.ts';

test('Period starts December 20, 2026: Day 1..5 map to Dec 20..Dec 24', () => {
  const map = buildCycleMap({
    anchorStart: '2026-12-20',
    periodEnd: '2026-12-24',
    cycleLength: 29,
    periodDurationDays: 5,
    periodDurationSource: 'logged',
    todayKey: '2026-12-20',
  });

  assert.equal(map.days[0].dayNumber, 1);
  assert.equal(map.days[0].dateKey, '2026-12-20');
  assert.equal(map.days[0].shortDate, 'Dec 20');
  assert.equal(map.days[0].phase, 'menstrual');
  assert.equal(map.days[0].status, 'logged');
  assert.equal(map.days[0].isToday, true);

  assert.equal(map.days[4].dayNumber, 5);
  assert.equal(map.days[4].dateKey, '2026-12-24');
  assert.equal(map.days[4].shortDate, 'Dec 24');
  assert.equal(map.days[4].phase, 'menstrual');
  assert.equal(map.days[4].isFuture, true);
  assert.equal(map.currentCycleDay, 1);
});

test('Period starts near the end of a month and handles leap year cleanly', () => {
  const janMap = buildCycleMap({
    anchorStart: '2026-01-29',
    cycleLength: 28,
    periodDurationDays: 5,
    periodDurationSource: 'baseline_estimate',
    todayKey: '2026-02-02',
  });

  assert.deepEqual(
    janMap.days.slice(0, 5).map((d) => d.dateKey),
    ['2026-01-29', '2026-01-30', '2026-01-31', '2026-02-01', '2026-02-02']
  );
  assert.equal(janMap.currentCycleDay, 5);

  // Leap year Feb 27..Mar 1, 2024
  assert.equal(addDaysToKey('2024-02-27', 2), '2024-02-29');
  assert.equal(addDaysToKey('2024-02-27', 3), '2024-03-01');
  assert.equal(diffDaysKeys('2024-02-28', '2024-03-01'), 2);
});

test('Period starts December 31, 2026: crosses year boundary without off-by-one', () => {
  const map = buildCycleMap({
    anchorStart: '2026-12-31',
    cycleLength: 29,
    periodDurationDays: 4,
    periodDurationSource: 'baseline_estimate',
    todayKey: '2027-01-02',
  });

  assert.equal(map.days[0].dateKey, '2026-12-31');
  assert.equal(map.days[0].fullDate, 'Dec 31, 2026');
  assert.equal(map.days[1].dateKey, '2027-01-01');
  assert.equal(map.days[1].fullDate, 'Jan 1, 2027');
  assert.equal(map.days[2].dateKey, '2027-01-02');
  assert.equal(map.days[2].isToday, true);
  assert.equal(map.currentCycleDay, 3);
});

test('Period end date omitted uses historical average or baseline and marks estimated', () => {
  const withHistory = computePeriodDuration('2026-12-20', null, [4, 6], 5);
  assert.equal(withHistory.days, 5);
  assert.equal(withHistory.source, 'history_average');

  const withoutHistory = computePeriodDuration('2026-12-20', null, [], 4);
  assert.equal(withoutHistory.days, 4);
  assert.equal(withoutHistory.source, 'baseline_estimate');

  const map = buildCycleMap({
    anchorStart: '2026-12-20',
    periodEnd: null,
    cycleLength: 29,
    periodDurationDays: withoutHistory.days,
    periodDurationSource: withoutHistory.source,
    todayKey: '2026-12-21',
  });
  assert.equal(map.days[0].status, 'estimated');
  assert.equal(map.days[3].phase, 'menstrual');
  assert.equal(map.days[4].phase, 'follicular');
});

test('Period duration 3 days and 7 days dynamically set menstrual phase boundary', () => {
  const dur3 = computePeriodDuration('2026-12-20', '2026-12-22', [], 5);
  assert.equal(dur3.days, 3);
  assert.equal(dur3.source, 'logged');

  const map3 = buildCycleMap({
    anchorStart: '2026-12-20',
    periodEnd: '2026-12-22',
    cycleLength: 29,
    periodDurationDays: dur3.days,
    periodDurationSource: dur3.source,
    todayKey: '2026-12-25',
  });
  assert.equal(map3.days[2].phase, 'menstrual'); // Day 3
  assert.equal(map3.days[3].phase, 'follicular'); // Day 4

  const dur7 = computePeriodDuration('2026-12-20', '2026-12-26', [], 5);
  assert.equal(dur7.days, 7);
  const map7 = buildCycleMap({
    anchorStart: '2026-12-20',
    periodEnd: '2026-12-26',
    cycleLength: 29,
    periodDurationDays: dur7.days,
    periodDurationSource: dur7.source,
    todayKey: '2026-12-27',
  });
  assert.equal(map7.days[6].phase, 'menstrual'); // Day 7
  assert.equal(map7.days[7].phase, 'follicular'); // Day 8
});

test('Cycle lengths 26 days and 35 days calculate distinct ovulation and next period dates', () => {
  const map26 = buildCycleMap({
    anchorStart: '2026-12-20',
    cycleLength: 26,
    periodDurationDays: 5,
    periodDurationSource: 'baseline_estimate',
    todayKey: '2026-12-20',
  });
  assert.equal(map26.ovulationDayInCycle, 12); // 26 - 14
  assert.equal(map26.predictedOvulationDateKey, '2026-12-31');
  assert.equal(map26.predictedNextPeriodStartKey, '2027-01-15');
  assert.equal(map26.days.length, 26);

  const map35 = buildCycleMap({
    anchorStart: '2026-12-20',
    cycleLength: 35,
    periodDurationDays: 5,
    periodDurationSource: 'baseline_estimate',
    todayKey: '2026-12-20',
  });
  assert.equal(map35.ovulationDayInCycle, 21); // 35 - 14
  assert.equal(map35.predictedOvulationDateKey, '2027-01-09');
  assert.equal(map35.predictedNextPeriodStartKey, '2027-01-24');
  assert.equal(map35.days.length, 35);
});

test('Editing/previewing a changed start date shifts all calendar dates and phases', () => {
  const original = buildCycleMap({
    anchorStart: '2026-12-10',
    periodEnd: '2026-12-14',
    cycleLength: 28,
    periodDurationDays: 5,
    periodDurationSource: 'logged',
    todayKey: '2026-12-20',
  });
  assert.equal(original.currentCycleDay, 11);
  assert.equal(original.days[0].dateKey, '2026-12-10');

  const edited = buildCycleMap({
    anchorStart: '2026-12-20',
    periodEnd: '2026-12-22',
    cycleLength: 28,
    periodDurationDays: 3,
    periodDurationSource: 'logged',
    todayKey: '2026-12-20',
  });
  assert.equal(edited.currentCycleDay, 1);
  assert.equal(edited.days[0].dateKey, '2026-12-20');
  assert.equal(edited.days[2].phase, 'menstrual');
  assert.equal(edited.days[3].phase, 'follicular');
  assert.equal(toDateKey('2026-12-20T00:00:00.000Z'), '2026-12-20');
});
