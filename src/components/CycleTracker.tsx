import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { AppScreen } from '../types';
import {
  ApiError,
  cycleApi,
  CycleLogRecord,
  CyclePredictions,
} from '../lib/api';
import {
  buildCycleMap,
  computePeriodDuration,
  CyclePhaseId,
  formatFullCalendarDate,
  toDateKey,
} from '../utils/cycleCalculations';
import {
  Calendar as CalendarIcon,
  Bell,
  Check,
  Plus,
  Trash2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Edit3,
  X,
} from 'lucide-react';

interface CycleTrackerProps {
  setScreen: (screen: AppScreen) => void;
}

const PHASE_TILE_STYLES = {
  menstrual: 'bg-[#FCE2ED] text-[#833655] border border-[#F2C3D7]',
  follicular: 'bg-[#E7E7FF] text-[#45458B] border border-[#D0D1FF]',
  fertile: 'bg-[#DAF5F2] text-[#23645F] border border-[#B8E5DF]',
  ovulation: 'bg-[#D8BBFF] text-[#503080] border border-[#C8B8D8]',
  luteal: 'bg-[#F0E8FA] text-[#624877] border border-[#E4DCEB]',
};

function getTilePhaseStyle(phase: CyclePhaseId, phaseLabel: string): string {
  if (phase === 'ovulatory') {
    return phaseLabel === 'Ovulation'
      ? PHASE_TILE_STYLES.ovulation
      : PHASE_TILE_STYLES.fertile;
  }
  return PHASE_TILE_STYLES[phase];
}

export const CycleTracker: React.FC<CycleTrackerProps> = ({
  setScreen: _setScreen,
}) => {
  const [logs, setLogs] = useState<CycleLogRecord[]>([]);
  const [predictions, setPredictions] = useState<CyclePredictions | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [viewingLogId, setViewingLogId] = useState<string | null>(null);
  const [editingLogId, setEditingLogId] = useState<string | null>(null);

  const [reminderPeriod, setReminderPeriod] = useState(true);
  const [reminderWater, setReminderWater] = useState(true);
  const [loggedMood, setLoggedMood] = useState('Energized');
  const [loggedSymptoms, setLoggedSymptoms] = useState<string[]>([
    'Light Acne',
    'High Energy',
  ]);

  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const [periodStartInput, setPeriodStartInput] = useState(() => todayKey);
  const [periodEndInput, setPeriodEndInput] = useState('');
  const [flowIntensity, setFlowIntensity] = useState<
    'light' | 'moderate' | 'heavy'
  >('moderate');
  const [hasEditedDateInputs, setHasEditedDateInputs] = useState(false);

  const inFlightRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadCycleData = useCallback(async (forceRefresh = false) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setLoading(true);
    setErrorMessage(null);
    try {
      const [cycleLogs, cyclePredictions] = await Promise.all([
        cycleApi.list(forceRefresh),
        cycleApi.getPredictions(forceRefresh),
      ]);
      if (!mountedRef.current) return;
      setLogs(cycleLogs);
      setPredictions(cyclePredictions);

      if (cycleLogs.length > 0) {
        const latest = cycleLogs[0];
        setViewingLogId(latest.id);
        setPeriodStartInput(toDateKey(latest.periodStart));
        setPeriodEndInput(latest.periodEnd ? toDateKey(latest.periodEnd) : '');
        if (latest.flowIntensity) setFlowIntensity(latest.flowIntensity);
        if (latest.mood) setLoggedMood(latest.mood);
        if (latest.symptoms) setLoggedSymptoms(latest.symptoms);
        setHasEditedDateInputs(false);
      }

      if (cyclePredictions.currentCycleDay) {
        setSelectedDay(
          Math.min(
            cyclePredictions.currentCycleDay,
            cyclePredictions.averageCycleLength,
          ),
        );
      } else {
        setSelectedDay(1);
      }
    } catch (err) {
      if (!mountedRef.current) return;
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Unable to load cycle data. Sign in to sync your cycle history.',
      );
    } finally {
      inFlightRef.current = false;
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadCycleData();
  }, [loadCycleData]);

  // Historical logged period durations (for cycles with explicit end dates)
  const historicalDurations = useMemo(() => {
    const durations: number[] = [];
    for (const log of logs) {
      if (log.periodEnd) {
        const res = computePeriodDuration(log.periodStart, log.periodEnd, []);
        if (res.source === 'logged') durations.push(res.days);
      }
    }
    return durations;
  }, [logs]);

  const activeSavedLog = useMemo(() => {
    if (logs.length === 0) return null;
    if (viewingLogId) {
      return logs.find((l) => l.id === viewingLogId) ?? logs[0];
    }
    return logs[0];
  }, [logs, viewingLogId]);

  const isPreviewingUnsavedDates = useMemo(() => {
    if (editingLogId) return true;
    if (!activeSavedLog) {
      return hasEditedDateInputs || logs.length === 0;
    }
    if (!hasEditedDateInputs) return false;
    const savedStart = toDateKey(activeSavedLog.periodStart);
    const savedEnd = activeSavedLog.periodEnd
      ? toDateKey(activeSavedLog.periodEnd)
      : '';
    return periodStartInput !== savedStart || periodEndInput !== savedEnd;
  }, [
    editingLogId,
    activeSavedLog,
    hasEditedDateInputs,
    logs.length,
    periodStartInput,
    periodEndInput,
  ]);

  const cycleLength = useMemo(() => {
    if (
      !isPreviewingUnsavedDates &&
      activeSavedLog &&
      activeSavedLog.cycleLength &&
      activeSavedLog.cycleLength >= 21 &&
      activeSavedLog.cycleLength <= 90
    ) {
      return activeSavedLog.cycleLength;
    }
    return predictions?.averageCycleLength ?? 29;
  }, [isPreviewingUnsavedDates, activeSavedLog, predictions?.averageCycleLength]);

  const cycleMap = useMemo(() => {
    const anchorStart = isPreviewingUnsavedDates
      ? periodStartInput || todayKey
      : activeSavedLog
        ? toDateKey(activeSavedLog.periodStart)
        : periodStartInput || todayKey;

    const anchorEnd = isPreviewingUnsavedDates
      ? periodEndInput || null
      : activeSavedLog?.periodEnd
        ? toDateKey(activeSavedLog.periodEnd)
        : null;

    const baselineDuration = predictions?.averagePeriodDuration ?? 5;
    const durationInfo = computePeriodDuration(
      anchorStart,
      anchorEnd,
      historicalDurations,
      baselineDuration,
    );

    return buildCycleMap({
      anchorStart,
      periodEnd: anchorEnd,
      cycleLength,
      periodDurationDays: durationInfo.days,
      periodDurationSource: durationInfo.source,
      todayKey,
    });
  }, [
    isPreviewingUnsavedDates,
    periodStartInput,
    periodEndInput,
    activeSavedLog,
    predictions?.averagePeriodDuration,
    historicalDurations,
    cycleLength,
    todayKey,
  ]);

  const clampedSelectedDay = Math.min(Math.max(1, selectedDay), cycleMap.cycleLength);
  const selectedTile = cycleMap.days[clampedSelectedDay - 1] ?? cycleMap.days[0];

  const toggleSymptom = (sym: string) => {
    setLoggedSymptoms((prev) =>
      prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym],
    );
  };

  const resetFormToLatest = () => {
    setEditingLogId(null);
    setHasEditedDateInputs(false);
    if (activeSavedLog) {
      setPeriodStartInput(toDateKey(activeSavedLog.periodStart));
      setPeriodEndInput(
        activeSavedLog.periodEnd ? toDateKey(activeSavedLog.periodEnd) : '',
      );
      if (activeSavedLog.flowIntensity) {
        setFlowIntensity(activeSavedLog.flowIntensity);
      }
    } else {
      setPeriodStartInput(todayKey);
      setPeriodEndInput('');
    }
  };

  const handleStartEditLog = (log: CycleLogRecord) => {
    setErrorMessage(null);
    setSaveSuccess(null);
    setEditingLogId(log.id);
    setViewingLogId(log.id);
    setPeriodStartInput(toDateKey(log.periodStart));
    setPeriodEndInput(log.periodEnd ? toDateKey(log.periodEnd) : '');
    setFlowIntensity(log.flowIntensity ?? 'moderate');
    if (log.mood) setLoggedMood(log.mood);
    if (log.symptoms) setLoggedSymptoms(log.symptoms);
    setHasEditedDateInputs(true);
    setSelectedDay(1);
  };

  const handleSavePeriodLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (!periodStartInput) {
      setErrorMessage('Please choose a valid Period Start Date.');
      return;
    }
    if (periodEndInput && periodEndInput < periodStartInput) {
      setErrorMessage('Period end date cannot be earlier than the start date.');
      return;
    }

    // Prevent accidental duplicate logs on client before network call
    const duplicate = logs.find(
      (l) =>
        l.id !== editingLogId &&
        toDateKey(l.periodStart) === periodStartInput,
    );
    if (duplicate) {
      setErrorMessage(
        `A period log already exists for ${formatFullCalendarDate(periodStartInput)}. Click Edit on that log to update it.`,
      );
      return;
    }

    setErrorMessage(null);
    setSaveSuccess(null);
    setSaving(true);
    try {
      let savedRecord: CycleLogRecord;
      if (editingLogId) {
        savedRecord = await cycleApi.update(editingLogId, {
          periodStart: periodStartInput,
          periodEnd: periodEndInput ? periodEndInput : null,
          flowIntensity,
          mood: loggedMood,
          symptoms: loggedSymptoms,
        });
      } else {
        savedRecord = await cycleApi.create({
          periodStart: periodStartInput,
          ...(periodEndInput ? { periodEnd: periodEndInput } : {}),
          flowIntensity,
          mood: loggedMood,
          symptoms: loggedSymptoms,
        });
      }

      const [freshLogs, updatedPredictions] = await Promise.all([
        cycleApi.list(true),
        cycleApi.getPredictions(true),
      ]);
      setLogs(freshLogs);
      setPredictions(updatedPredictions);
      setViewingLogId(savedRecord.id);
      setEditingLogId(null);
      setHasEditedDateInputs(false);
      setPeriodStartInput(toDateKey(savedRecord.periodStart));
      setPeriodEndInput(
        savedRecord.periodEnd ? toDateKey(savedRecord.periodEnd) : '',
      );

      if (updatedPredictions.currentCycleDay) {
        setSelectedDay(
          Math.min(
            updatedPredictions.currentCycleDay,
            updatedPredictions.averageCycleLength,
          ),
        );
      } else {
        setSelectedDay(1);
      }

      setSaveSuccess(
        editingLogId
          ? `Updated period log starting ${formatFullCalendarDate(savedRecord.periodStart)}.`
          : `Saved period starting ${formatFullCalendarDate(savedRecord.periodStart)} and updated cycle estimates.`,
      );
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError ? err.message : 'Failed to save cycle log.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMoodAndSymptoms = async () => {
    if (saving) return;
    setErrorMessage(null);
    setSaveSuccess(null);
    setSaving(true);
    try {
      if (activeSavedLog) {
        const updated = await cycleApi.update(activeSavedLog.id, {
          mood: loggedMood,
          symptoms: loggedSymptoms,
        });
        setLogs((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item)),
        );
      } else {
        const created = await cycleApi.create({
          periodStart: periodStartInput,
          ...(periodEndInput ? { periodEnd: periodEndInput } : {}),
          flowIntensity,
          mood: loggedMood,
          symptoms: loggedSymptoms,
        });
        setLogs([created]);
        setViewingLogId(created.id);
        setHasEditedDateInputs(false);
        const updatedPredictions = await cycleApi.getPredictions(true);
        setPredictions(updatedPredictions);
      }
      setSaveSuccess('Mood and symptoms saved to your cycle log.');
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Failed to update mood and symptoms.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLog = async (id: string) => {
    setErrorMessage(null);
    setSaveSuccess(null);
    try {
      await cycleApi.remove(id);
      const remaining = logs.filter((item) => item.id !== id);
      setLogs(remaining);
      if (editingLogId === id) setEditingLogId(null);
      if (viewingLogId === id) {
        setViewingLogId(remaining[0]?.id ?? null);
      }
      const updatedPredictions = await cycleApi.getPredictions(true);
      setPredictions(updatedPredictions);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError ? err.message : 'Failed to delete cycle log.',
      );
    }
  };

  const headerPhaseTile = cycleMap.currentCycleDay
    ? cycleMap.days[Math.min(cycleMap.currentCycleDay, cycleMap.cycleLength) - 1]
    : null;

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
      <div className="max-w-[1320px] mx-auto space-y-6">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-[#E4DCEB]">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold text-[#30243D] tracking-tight">
              Menstrual Cycle Tracker
            </h1>
            <p className="text-sm text-[#675A72]">
              Track recorded period dates, flow duration, and estimated cycle windows.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-3.5 py-2 rounded-lg bg-[#FCE2ED] border border-[#F2C3D7] text-xs font-medium text-[#833655]">
              <span>
                {logs.length === 0 && !isPreviewingUnsavedDates
                  ? 'Log a period to start tracking'
                  : headerPhaseTile
                    ? `Current: Day ${cycleMap.currentCycleDay} (${headerPhaseTile.shortDate}) · ${headerPhaseTile.phaseName}`
                    : `Cycle starts ${formatFullCalendarDate(cycleMap.anchorStartKey)}`}
              </span>
            </div>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => void loadCycleData(true)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-red-200 text-red-700 hover:bg-red-100 font-semibold transition-colors cursor-pointer"
            >
              <RotateCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Retry</span>
            </button>
          </div>
        )}

        {saveSuccess && (
          <div
            role="status"
            className="p-4 rounded-xl bg-[#EDE4FA] border border-[#E4DCEB] text-xs text-[#65449F] font-medium flex items-center gap-2"
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{saveSuccess}</span>
          </div>
        )}

        {/* MAIN VISUAL CALENDAR & SUMMARY */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Interactive Cycle Calendar & Predictions */}
          <div className="lg:col-span-8 space-y-5">
            <div className="p-5 rounded-[10px] bg-white border border-[#E4DCEB] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <h2 className="text-xl font-bold text-[#30243D] flex items-center gap-2">
                    <CalendarIcon className="w-5 h-5 text-[#7654B5]" />
                    <span>Personalized Cycle Map</span>
                  </h2>
                  <p className="text-xs text-[#675A72]">
                    Day 1 anchored to{' '}
                    <strong className="text-[#30243D]">
                      {formatFullCalendarDate(cycleMap.anchorStartKey)}
                    </strong>{' '}
                    ({cycleMap.periodDurationDays}-day flow ·{' '}
                    {cycleMap.periodDurationSource === 'logged'
                      ? 'Logged end date'
                      : cycleMap.periodDurationSource === 'history_average'
                        ? 'History average'
                        : 'Baseline estimate'}
                    )
                  </p>
                </div>

                <span className="text-xs font-semibold text-[#675A72]">
                  {loading
                    ? 'Loading cycle history...'
                    : `Cycle Length: ${cycleMap.cycleLength} Days (${predictions?.confidence === 'history_based' ? 'History-based' : 'Baseline'})`}
                </span>
              </div>

              {isPreviewingUnsavedDates && (
                <div className="p-3 rounded-xl bg-[#FEF5EA] border border-[#F5D9B8] text-xs text-[#92400E] flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong>Unsaved Preview:</strong> Showing calendar dates for{' '}
                    {formatFullCalendarDate(cycleMap.anchorStartKey)}. Save the form to persist this cycle.
                  </span>
                  {activeSavedLog && (
                    <button
                      type="button"
                      onClick={resetFormToLatest}
                      className="px-2.5 py-1 rounded-lg bg-white border border-[#F5D9B8] text-[11px] font-semibold text-[#92400E] hover:bg-[#FAF8F5] cursor-pointer"
                    >
                      Reset to Saved Log
                    </button>
                  )}
                </div>
              )}

              {/* Predictions Summary Strip */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#675A72]">
                  <span className="font-semibold uppercase tracking-wider">
                    Estimated Cycle Windows (Not Certain)
                  </span>
                  <span>
                    {predictions && predictions.loggedCyclesCount > 0
                      ? `Based on ${predictions.loggedCyclesCount} recorded cycle${predictions.loggedCyclesCount > 1 ? 's' : ''}`
                      : `${cycleMap.cycleLength}-day baseline estimate`}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-[#FAF8F5] border border-[#E4DCEB] text-xs">
                  <div>
                    <div className="text-[11px] text-[#675A72]">
                      Estimated Next Period
                    </div>
                    <div className="font-bold text-[#30243D]">
                      {formatFullCalendarDate(cycleMap.predictedNextPeriodStartKey)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#675A72]">
                      Estimated Ovulation
                    </div>
                    <div className="font-bold text-[#30243D]">
                      {formatFullCalendarDate(cycleMap.predictedOvulationDateKey)} (Day{' '}
                      {cycleMap.ovulationDayInCycle})
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#675A72]">
                      Estimated Fertile Window
                    </div>
                    <div className="font-bold text-[#30243D]">
                      {formatFullCalendarDate(cycleMap.fertileWindowStartKey)} –{' '}
                      {formatFullCalendarDate(cycleMap.fertileWindowEndKey)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Dynamic Cycle Legend */}
              <div className="flex flex-wrap gap-4 text-xs font-medium text-[#675A72] pt-1">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-[#FCE2ED] border border-[#F2C3D7]" />
                  <span>
                    Menstrual (1–{cycleMap.periodDurationDays}{' '}
                    {cycleMap.periodDurationSource === 'logged' ? 'Logged' : 'Est.'})
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-[#E7E7FF] border border-[#D0D1FF]" />
                  <span>
                    Follicular ({cycleMap.periodDurationDays + 1}–
                    {Math.max(cycleMap.periodDurationDays + 1, cycleMap.fertileStartDay - 1)})
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-[#DAF5F2] border border-[#B8E5DF]" />
                  <span>
                    Fertile ({cycleMap.fertileStartDay}–{cycleMap.fertileEndDay} Est.)
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-[#D8BBFF] border border-[#C8B8D8]" />
                  <span>
                    Ovulation (Day {cycleMap.ovulationDayInCycle} Est.)
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-[#F0E8FA] border border-[#E4DCEB]" />
                  <span>
                    Luteal ({cycleMap.fertileEndDay + 1}–{cycleMap.cycleLength} Est.)
                  </span>
                </div>
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 pt-2">
                {cycleMap.days.map((tile) => {
                  const isSelected = clampedSelectedDay === tile.dayNumber;
                  return (
                    <button
                      key={tile.dateKey}
                      type="button"
                      onClick={() => setSelectedDay(tile.dayNumber)}
                      className={`rounded-2xl p-2 min-h-[76px] flex flex-col items-center justify-between text-xs transition-all relative cursor-pointer ${isSelected
                        ? 'ring-2 ring-[#7654B5] ring-offset-2 scale-[1.03] shadow-sm'
                        : 'hover:border-[#7654B5]'
                        } ${getTilePhaseStyle(tile.phase, tile.phaseLabel)}`}
                    >
                      <div className="w-full flex items-center justify-between text-[10px] font-bold">
                        <span>D{tile.dayNumber}</span>
                        {tile.isToday ? (
                          <span className="px-1 py-0.2 rounded bg-[#30243D] text-white text-[8px]">
                            Today
                          </span>
                        ) : (
                          <span className="text-[8px] font-medium opacity-75">
                            {tile.status === 'logged' ? 'Log' : 'Est'}
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] font-semibold leading-tight">
                        {tile.shortDate}
                      </div>

                      <span className="text-[9px] font-medium opacity-90 truncate max-w-full">
                        {tile.phaseLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Selected Day Inspector */}
              {selectedTile && (
                <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E4DCEB] text-xs text-[#675A72] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedDay((d) => Math.max(1, d - 1))}
                      disabled={clampedSelectedDay <= 1}
                      aria-label="Previous cycle day"
                      className="p-1.5 rounded-lg bg-white border border-[#E4DCEB] text-[#30243D] disabled:opacity-40 hover:bg-[#EDE4FA] cursor-pointer transition-colors"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <div>
                      <strong className="text-[#30243D]">
                        Day {selectedTile.dayNumber} · {selectedTile.fullDate}
                      </strong>{' '}
                      · {selectedTile.phaseName}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedDay((d) => Math.min(cycleMap.cycleLength, d + 1))
                      }
                      disabled={clampedSelectedDay >= cycleMap.cycleLength}
                      aria-label="Next cycle day"
                      className="p-1.5 rounded-lg bg-white border border-[#E4DCEB] text-[#30243D] disabled:opacity-40 hover:bg-[#EDE4FA] cursor-pointer transition-colors"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white text-[#30243D] border border-[#E4DCEB]">
                    {selectedTile.status === 'logged'
                      ? 'User-Recorded Flow'
                      : selectedTile.isFuture
                        ? 'Future Estimate'
                        : 'Estimated Phase'}
                  </span>
                </div>
              )}

              {predictions && (
                <p className="text-[11px] text-[#675A72]">
                  {predictions.algorithmNote} {predictions.disclaimer}
                </p>
              )}
            </div>

            {/* Logged Cycle History */}
            <div className="p-6 sm:p-8 rounded-[10px] bg-white border border-[#E4DCEB] space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-[#30243D]">
                  Logged Cycle History ({logs.length})
                </h3>
                <span className="text-[11px] text-[#675A72]">
                  Select a cycle to inspect or edit dates
                </span>
              </div>

              {logs.length === 0 ? (
                <p className="text-xs text-[#675A72]">
                  No period logs recorded yet. Use the form on the right to log
                  your first cycle start date.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {logs.map((log) => {
                    const isViewing = activeSavedLog?.id === log.id && !isPreviewingUnsavedDates;
                    const dur = computePeriodDuration(
                      log.periodStart,
                      log.periodEnd,
                      [],
                    );
                    return (
                      <div
                        key={log.id}
                        className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3 text-xs transition-colors ${isViewing
                          ? 'bg-[#EDE4FA] border-[#7654B5]'
                          : 'bg-[#FAF8F5] border-[#E4DCEB]'
                          }`}
                      >
                        <div className="space-y-0.5">
                          <div className="font-bold text-[#30243D]">
                            Started {formatFullCalendarDate(log.periodStart)}
                            {log.periodEnd
                              ? ` · Ended ${formatFullCalendarDate(log.periodEnd)} (${dur.days}d)`
                              : ' · End date omitted (Est. flow)'}
                          </div>
                          <div className="text-[11px] text-[#675A72]">
                            {log.flowIntensity
                              ? `Flow: ${log.flowIntensity}`
                              : 'Flow: unspecified'}
                            {log.cycleLength
                              ? ` · Cycle: ${log.cycleLength}d`
                              : ''}
                            {log.mood ? ` · Mood: ${log.mood}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLogId(null);
                              setHasEditedDateInputs(false);
                              setViewingLogId(log.id);
                              setPeriodStartInput(toDateKey(log.periodStart));
                              setPeriodEndInput(
                                log.periodEnd ? toDateKey(log.periodEnd) : '',
                              );
                              setSelectedDay(1);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4DCEB] text-[11px] font-semibold text-[#30243D] hover:border-[#7654B5] cursor-pointer"
                          >
                            View Map
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartEditLog(log)}
                            aria-label="Edit cycle log"
                            className="p-2 rounded-xl text-[#675A72] hover:text-[#7654B5] hover:bg-white transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteLog(log.id)}
                            aria-label="Delete cycle log"
                            className="p-2 rounded-xl text-[#675A72] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Log Period, Daily Mood/Symptoms & Reminders */}
          <div className="lg:col-span-4 space-y-6">
            {/* Log / Edit Period Form */}
            <form
              onSubmit={(e) => void handleSavePeriodLog(e)}
              className="p-6 rounded-[10px] bg-white border border-[#E4DCEB] space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-[#30243D] flex items-center gap-2">
                  {editingLogId ? (
                    <Edit3 className="w-4 h-4 text-[#7654B5]" />
                  ) : (
                    <Plus className="w-4 h-4 text-[#7654B5]" />
                  )}
                  <span>{editingLogId ? 'Edit Period Log' : 'Log Period'}</span>
                </h3>
                {editingLogId && (
                  <button
                    type="button"
                    onClick={resetFormToLatest}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#675A72] hover:text-[#30243D] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Cancel</span>
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="cycle-period-start"
                  className="text-xs font-semibold text-[#675A72]"
                >
                  Period Start Date (Day 1)
                </label>
                <input
                  id="cycle-period-start"
                  type="date"
                  required
                  value={periodStartInput}
                  onChange={(e) => {
                    setPeriodStartInput(e.target.value);
                    setHasEditedDateInputs(true);
                    setSelectedDay(1);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-[#E4DCEB] text-xs text-[#30243D]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="cycle-period-end"
                    className="text-xs font-semibold text-[#675A72]"
                  >
                    Period End Date (optional)
                  </label>
                  {periodEndInput && (
                    <button
                      type="button"
                      onClick={() => {
                        setPeriodEndInput('');
                        setHasEditedDateInputs(true);
                      }}
                      className="text-[11px] text-[#7654B5] hover:underline cursor-pointer"
                    >
                      Clear end date
                    </button>
                  )}
                </div>
                <input
                  id="cycle-period-end"
                  type="date"
                  min={periodStartInput || undefined}
                  value={periodEndInput}
                  onChange={(e) => {
                    setPeriodEndInput(e.target.value);
                    setHasEditedDateInputs(true);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-[#E4DCEB] text-xs text-[#30243D]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#675A72]">
                  Flow Intensity
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['light', 'moderate', 'heavy'] as const).map((flow) => (
                    <button
                      key={flow}
                      type="button"
                      onClick={() => setFlowIntensity(flow)}
                      className={`py-2 rounded-xl text-xs font-semibold border capitalize transition-all cursor-pointer ${flowIntensity === flow
                        ? 'border-[#833655] bg-[#FCE2ED] text-[#833655]'
                        : 'border-[#E4DCEB] bg-white text-[#675A72]'
                        }`}
                    >
                      {flow}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-[#7654B5] text-white text-xs font-semibold hover:bg-[#65449F] transition-colors cursor-pointer disabled:opacity-60"
              >
                {saving
                  ? 'Saving...'
                  : editingLogId
                    ? 'Update Period Log'
                    : 'Save Period Log'}
              </button>
            </form>

            {/* Daily Mood & Symptom Logger */}
            <div className="p-6 rounded-[10px] bg-white border border-[#E4DCEB] space-y-4">
              <h3 className="text-lg font-bold text-[#30243D]">
                Log Symptoms &amp; Mood
              </h3>

              {/* Mood Select */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#675A72]">
                  Today&apos;s Emotional Mood
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {['Energized', 'Calm', 'Sensitive', 'Focused'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setLoggedMood(m)}
                      className={`py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${loggedMood === m
                        ? 'border-[#7654B5] bg-[#EDE4FA] text-[#30243D]'
                        : 'border-[#E4DCEB] bg-white text-[#675A72]'
                        }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Symptom Checklist */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#675A72]">
                  Logged Symptoms
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    'Light Acne',
                    'Mild Cramps',
                    'High Energy',
                    'Bloating',
                    'Clear Skin',
                    'Cravings',
                  ].map((sym) => {
                    const active = loggedSymptoms.includes(sym);
                    return (
                      <button
                        key={sym}
                        type="button"
                        onClick={() => toggleSymptom(sym)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1 cursor-pointer ${active
                          ? 'border-[#7654B5] bg-[#EDE4FA] text-[#30243D]'
                          : 'border-[#E4DCEB] bg-[#FAF8F5] text-[#675A72]'
                          }`}
                      >
                        {active && (
                          <Check className="w-3 h-3 text-[#7654B5]" />
                        )}
                        <span>{sym}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveMoodAndSymptoms()}
                className="w-full py-2.5 rounded-xl border border-[#7654B5] text-[#7654B5] text-xs font-semibold hover:bg-[#EDE4FA] transition-colors cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Updating...' : 'Save Mood & Symptoms'}
              </button>
            </div>

            {/* Cycle Reminders Card */}
            <div className="p-6 rounded-[10px] bg-white border border-[#E4DCEB] space-y-4">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#7654B5]" />
                <h3 className="text-lg font-bold text-[#30243D]">
                  Gentle Reminders
                </h3>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between p-3 rounded-2xl bg-[#FAF8F5]">
                  <div>
                    <div className="font-semibold text-[#30243D]">
                      Upcoming Period Alert
                    </div>
                    <div className="text-[11px] text-[#675A72]">
                      Notify 3 days before cycle start
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={reminderPeriod}
                    onChange={(e) => setReminderPeriod(e.target.checked)}
                    className="accent-[#7654B5] w-4 h-4"
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-2xl bg-[#FAF8F5]">
                  <div>
                    <div className="font-semibold text-[#30243D]">
                      Hydration &amp; Seed Reminders
                    </div>
                    <div className="text-[11px] text-[#675A72]">
                      Daily morning prompt
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={reminderWater}
                    onChange={(e) => setReminderWater(e.target.checked)}
                    className="accent-[#7654B5] w-4 h-4"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
