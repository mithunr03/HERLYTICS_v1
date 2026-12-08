import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AppScreen } from '../types';
import {
  ApiError,
  cycleApi,
  CycleLogRecord,
  CyclePredictions,
} from '../lib/api';
import {
  Calendar as CalendarIcon,
  Sparkles,
  Bell,
  Check,
  Plus,
  Trash2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RotateCw,
} from 'lucide-react';

interface CycleTrackerProps {
  setScreen: (screen: AppScreen) => void;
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

  const [selectedDay, setSelectedDay] = useState<number>(14);
  const [reminderPeriod, setReminderPeriod] = useState(true);
  const [reminderWater, setReminderWater] = useState(true);
  const [loggedMood, setLoggedMood] = useState('Energized');
  const [loggedSymptoms, setLoggedSymptoms] = useState<string[]>([
    'Light Acne',
    'High Energy',
  ]);

  const [periodStartInput, setPeriodStartInput] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [periodEndInput, setPeriodEndInput] = useState('');
  const [flowIntensity, setFlowIntensity] = useState<
    'light' | 'moderate' | 'heavy'
  >('moderate');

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

      if (cyclePredictions.currentCycleDay) {
        setSelectedDay(
          Math.min(
            cyclePredictions.currentCycleDay,
            cyclePredictions.averageCycleLength,
          ),
        );
      } else {
        setSelectedDay(cyclePredictions.ovulationDayInCycle);
      }

      if (cycleLogs.length > 0) {
        const latest = cycleLogs[0];
        if (latest.mood) setLoggedMood(latest.mood);
        if (latest.symptoms) setLoggedSymptoms(latest.symptoms);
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

  const cycleLength = predictions?.averageCycleLength ?? 29;
  const ovulationDay = predictions?.ovulationDayInCycle ?? 15;
  const daysInCycle = Array.from({ length: cycleLength }, (_, i) => i + 1);

  const getPhaseForDay = (day: number) => {
    if (day <= 5)
      return {
        name: 'Menstrual Phase',
        color: 'bg-[#FDF0F4] text-[#8F3550] border border-[#F2D5DF]',
        badge: 'Period',
      };
    if (day < ovulationDay - 1)
      return {
        name: 'Follicular Phase',
        color: 'bg-[#F3F0FA] text-[#48386E] border border-[#DFD8F2]',
        badge: 'Rising Estrogen',
      };
    if (day <= ovulationDay + 1)
      return {
        name: 'Ovulatory Phase',
        color: 'bg-[#B84A6A] text-white border border-[#8F3550]',
        badge: 'Fertile Peak (Est.)',
      };
    return {
      name: 'Luteal Phase',
      color: 'bg-[#FAF8F6] text-[#635B60] border border-[#E8E2DE]',
      badge: 'Progesterone Phase',
    };
  };

  const currentPhase = getPhaseForDay(selectedDay);

  const toggleSymptom = (sym: string) => {
    if (loggedSymptoms.includes(sym)) {
      setLoggedSymptoms(loggedSymptoms.filter((s) => s !== sym));
    } else {
      setLoggedSymptoms([...loggedSymptoms, sym]);
    }
  };

  const handleLogNewPeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (periodEndInput && periodEndInput < periodStartInput) {
      setErrorMessage('Period end date cannot be earlier than the start date.');
      return;
    }
    setErrorMessage(null);
    setSaveSuccess(null);
    setSaving(true);
    try {
      const created = await cycleApi.create({
        periodStart: periodStartInput,
        ...(periodEndInput ? { periodEnd: periodEndInput } : {}),
        flowIntensity,
        mood: loggedMood,
        symptoms: loggedSymptoms,
      });
      setLogs((prev) =>
        [created, ...prev].sort((a, b) =>
          b.periodStart.localeCompare(a.periodStart),
        ),
      );
      const updatedPredictions = await cycleApi.getPredictions(true);
      setPredictions(updatedPredictions);
      if (updatedPredictions.currentCycleDay) {
        setSelectedDay(
          Math.min(
            updatedPredictions.currentCycleDay,
            updatedPredictions.averageCycleLength,
          ),
        );
      }
      setPeriodEndInput('');
      setSaveSuccess('Period logged and cycle estimates updated.');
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
      if (logs.length > 0) {
        const updated = await cycleApi.update(logs[0].id, {
          mood: loggedMood,
          symptoms: loggedSymptoms,
        });
        setLogs((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item)),
        );
      } else {
        const created = await cycleApi.create({
          periodStart: periodStartInput,
          flowIntensity,
          mood: loggedMood,
          symptoms: loggedSymptoms,
        });
        setLogs([created]);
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
      setLogs((prev) => prev.filter((item) => item.id !== id));
      const updatedPredictions = await cycleApi.getPredictions(true);
      setPredictions(updatedPredictions);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError ? err.message : 'Failed to delete cycle log.',
      );
    }
  };

  const formatDate = (iso: string | null | undefined) => {
    if (!iso) return 'Not yet predicted';
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
      <div className="max-w-[1320px] mx-auto space-y-6">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-[#E9E1E3]">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold text-[#292329] tracking-tight">
              Menstrual Cycle Tracker
            </h1>
            <p className="text-sm text-[#6E6269]">
              Track your hormonal phases, ovulation window, and daily rhythm.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-3.5 py-2 rounded-lg bg-[#FDF0F4] border border-[#F2D5DF] text-xs font-semibold text-[#8F3550] flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#B84A6A]" />
              <span>
                {predictions?.currentCycleDay
                  ? `Current: Day ${predictions.currentCycleDay} · ${getPhaseForDay(predictions.currentCycleDay).name}`
                  : 'Log a period to start tracking'}
              </span>
            </div>
          </div>
        </div>

        {errorMessage && (
          <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium flex flex-wrap items-center justify-between gap-3">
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
          <div className="p-4 rounded-xl bg-[#F7E9EE] border border-[#E9E1E3] text-xs text-[#6F2D45] font-medium flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{saveSuccess}</span>
          </div>
        )}

        {/* MAIN VISUAL CALENDAR & SUMMARY */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Interactive Cycle Calendar & Predictions */}
          <div className="lg:col-span-8 space-y-6">
            <div className="p-6 sm:p-8 rounded-3xl bg-white border border-[#E9E1E3] space-y-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-bold text-[#292329] flex items-center gap-2">
                  <CalendarIcon className="w-5 h-5 text-[#8B3A56]" />
                  <span>Personalized Cycle Map</span>
                </h2>
                <span className="text-xs font-semibold text-[#6E6269]">
                  {loading
                    ? 'Loading cycle history...'
                    : `Average Cycle: ${cycleLength} Days (${predictions?.confidence === 'history_based' ? 'History-based' : 'Baseline'})`}
                </span>
              </div>

              {/* Predictions Summary Strip */}
              {predictions && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-[#6E6269]">
                    <span className="font-semibold uppercase tracking-wider">
                      Estimated Cycle Windows (Not Certain)
                    </span>
                    <span>
                      {predictions.loggedCyclesCount > 0
                        ? `Based on ${predictions.loggedCyclesCount} recorded cycle${predictions.loggedCyclesCount > 1 ? 's' : ''}`
                        : '29-day baseline estimate'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-[#FAF8F6] border border-[#E9E1E3] text-xs">
                    <div>
                      <div className="text-[11px] text-[#6E6269]">
                        Estimated Next Period
                      </div>
                      <div className="font-bold text-[#292329]">
                        {formatDate(predictions.predictedNextPeriodStart)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#6E6269]">
                        Estimated Ovulation
                      </div>
                      <div className="font-bold text-[#292329]">
                        {formatDate(predictions.predictedOvulationDate)} (Day{' '}
                        {predictions.ovulationDayInCycle})
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#6E6269]">
                        Estimated Fertile Window
                      </div>
                      <div className="font-bold text-[#292329]">
                        {predictions.fertileWindowStart
                          ? `${formatDate(predictions.fertileWindowStart)} – ${formatDate(predictions.fertileWindowEnd)}`
                          : 'Log a period first'}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Cycle Legend */}
              <div className="flex flex-wrap gap-4 text-xs font-medium text-[#6E6269] pt-1">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-[#F4D0D5]" />
                  <span>Menstrual (1–5)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-[#F2ECF7]" />
                  <span>Follicular (6–{Math.max(6, ovulationDay - 2)})</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-[#B98A9A]" />
                  <span>
                    Ovulation ({ovulationDay - 1}–{ovulationDay + 1})
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-[#F7E9EE]" />
                  <span>
                    Luteal ({ovulationDay + 2}–{cycleLength})
                  </span>
                </div>
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-2.5 pt-2">
                {daysInCycle.map((day) => {
                  const phase = getPhaseForDay(day);
                  const isSelected = selectedDay === day;
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setSelectedDay(day)}
                      className={`aspect-square rounded-2xl p-2 flex flex-col items-center justify-between text-xs font-bold transition-all relative ${
                        isSelected
                          ? 'ring-2 ring-[#8B3A56] ring-offset-2 scale-105 shadow-sm'
                          : 'hover:scale-102'
                      } ${phase.color}`}
                    >
                      <span>Day {day}</span>
                      <span className="text-[9px] font-normal opacity-85 truncate max-w-full">
                        {day <= 5
                          ? 'Flow'
                          : day === ovulationDay
                            ? 'Ovulation'
                            : day >= ovulationDay - 1 &&
                                day <= ovulationDay + 1
                              ? 'Fertile'
                              : day < ovulationDay
                                ? 'Follicular'
                                : 'Luteal'}
                      </span>

                      {isSelected && (
                        <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#8B3A56] border-2 border-white" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF8F6] border border-[#E9E1E3] text-xs text-[#6E6269] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedDay((d) => Math.max(1, d - 1))}
                    disabled={selectedDay <= 1}
                    aria-label="Previous cycle day"
                    className="p-1.5 rounded-lg bg-white border border-[#E9E1E3] text-[#292329] disabled:opacity-40 hover:bg-[#F7E9EE] cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <div>
                    <strong className="text-[#292329]">Day {selectedDay}</strong> ·{' '}
                    {currentPhase.name} (Estimated)
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedDay((d) => Math.min(cycleLength, d + 1))}
                    disabled={selectedDay >= cycleLength}
                    aria-label="Next cycle day"
                    className="p-1.5 rounded-lg bg-white border border-[#E9E1E3] text-[#292329] disabled:opacity-40 hover:bg-[#F7E9EE] cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white text-[#292329] border border-[#E9E1E3]">
                  {currentPhase.badge}
                </span>
              </div>

              {predictions && (
                <p className="text-[11px] text-[#6E6269]">
                  {predictions.algorithmNote} {predictions.disclaimer}
                </p>
              )}
            </div>

            {/* Logged Cycle History */}
            <div className="p-6 sm:p-8 rounded-3xl bg-white border border-[#E9E1E3] space-y-4 shadow-xs">
              <h3 className="text-lg font-bold text-[#292329]">
                Logged Cycle History ({logs.length})
              </h3>
              {logs.length === 0 ? (
                <p className="text-xs text-[#6E6269]">
                  No period logs recorded yet. Use the form on the right to log
                  your first cycle start date.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {logs.map((log) => (
                    <div
                      key={log.id}
                      className="p-3.5 rounded-2xl bg-[#FAF8F6] border border-[#E9E1E3] flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="font-bold text-[#292329]">
                          Started {formatDate(log.periodStart)}
                          {log.periodEnd
                            ? ` · Ended ${formatDate(log.periodEnd)}`
                            : ''}
                        </div>
                        <div className="text-[11px] text-[#6E6269]">
                          {log.flowIntensity
                            ? `Flow: ${log.flowIntensity}`
                            : 'Flow: unspecified'}
                          {log.cycleLength
                            ? ` · Cycle: ${log.cycleLength}d`
                            : ''}
                          {log.mood ? ` · Mood: ${log.mood}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteLog(log.id)}
                        aria-label="Delete cycle log"
                        className="p-2 rounded-xl text-[#6E6269] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Log Period, Daily Mood/Symptoms & Reminders */}
          <div className="lg:col-span-4 space-y-6">
            {/* Log Period Form */}
            <form
              onSubmit={(e) => void handleLogNewPeriod(e)}
              className="p-6 rounded-3xl bg-white border border-[#E9E1E3] space-y-4 shadow-xs"
            >
              <h3 className="text-lg font-bold text-[#292329] flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#8B3A56]" />
                <span>Log Period</span>
              </h3>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#6E6269]">
                  Period Start Date
                </label>
                <input
                  type="date"
                  required
                  value={periodStartInput}
                  onChange={(e) => setPeriodStartInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E9E1E3] text-xs text-[#292329]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#6E6269]">
                  Period End Date (optional)
                </label>
                <input
                  type="date"
                  value={periodEndInput}
                  onChange={(e) => setPeriodEndInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E9E1E3] text-xs text-[#292329]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#6E6269]">
                  Flow Intensity
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['light', 'moderate', 'heavy'] as const).map((flow) => (
                    <button
                      key={flow}
                      type="button"
                      onClick={() => setFlowIntensity(flow)}
                      className={`py-2 rounded-xl text-xs font-semibold border capitalize transition-all cursor-pointer ${
                        flowIntensity === flow
                          ? 'border-[#8B3A56] bg-[#F9ECEC] text-[#292329]'
                          : 'border-[#E9E1E3] bg-white text-[#6E6269]'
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
                className="w-full py-2.5 rounded-xl bg-[#8B3A56] text-white text-xs font-semibold hover:bg-[#9E3E4F] transition-colors cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Period Log'}
              </button>
            </form>

            {/* Daily Mood & Symptom Logger */}
            <div className="p-6 rounded-3xl bg-white border border-[#E9E1E3] space-y-4 shadow-xs">
              <h3 className="text-lg font-bold text-[#292329]">
                Log Symptoms & Mood
              </h3>

              {/* Mood Select */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#6E6269]">
                  Today&apos;s Emotional Mood
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {['Energized', 'Calm', 'Sensitive', 'Focused'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setLoggedMood(m)}
                      className={`py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                        loggedMood === m
                          ? 'border-[#8B3A56] bg-[#F9ECEC] text-[#292329]'
                          : 'border-[#E9E1E3] bg-white text-[#6E6269]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Symptom Checklist */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#6E6269]">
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
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1 cursor-pointer ${
                          active
                            ? 'border-[#8B3A56] bg-[#F9ECEC] text-[#292329]'
                            : 'border-[#E9E1E3] bg-[#FAF8F6] text-[#6E6269]'
                        }`}
                      >
                        {active && (
                          <Check className="w-3 h-3 text-[#8B3A56]" />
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
                className="w-full py-2.5 rounded-xl border border-[#8B3A56] text-[#8B3A56] text-xs font-semibold hover:bg-[#F9ECEC] transition-colors cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Updating...' : 'Save Mood & Symptoms'}
              </button>
            </div>

            {/* Cycle Reminders Card */}
            <div className="p-6 rounded-3xl bg-white border border-[#E9E1E3] space-y-4 shadow-xs">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#8B3A56]" />
                <h3 className="text-lg font-bold text-[#292329]">
                  Gentle Reminders
                </h3>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between p-3 rounded-2xl bg-[#FAF8F6]">
                  <div>
                    <div className="font-semibold text-[#292329]">
                      Upcoming Period Alert
                    </div>
                    <div className="text-[11px] text-[#6E6269]">
                      Notify 3 days before cycle start
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={reminderPeriod}
                    onChange={(e) => setReminderPeriod(e.target.checked)}
                    className="accent-[#8B3A56] w-4 h-4"
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-2xl bg-[#FAF8F6]">
                  <div>
                    <div className="font-semibold text-[#292329]">
                      Hydration & Seed Reminders
                    </div>
                    <div className="text-[11px] text-[#6E6269]">
                      Daily morning prompt
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={reminderWater}
                    onChange={(e) => setReminderWater(e.target.checked)}
                    className="accent-[#8B3A56] w-4 h-4"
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
