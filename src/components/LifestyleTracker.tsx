import React, { useState } from 'react';
import { AppScreen } from '../types';
import { mockDailyLogs } from '../data/mockData';
import {
  Droplets,
  Moon,
  Footprints,
  Scale,
  Smile,
  Plus,
  CheckCircle2,
  TrendingUp
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line
} from 'recharts';

interface LifestyleTrackerProps {
  setScreen: (screen: AppScreen) => void;
}

export const LifestyleTracker: React.FC<LifestyleTrackerProps> = () => {
  const [activeTab, setActiveTab] = useState<'water' | 'sleep' | 'exercise' | 'weight' | 'mood'>('water');
  const [currentWater, setCurrentWater] = useState(1.8);
  const targetWater = 2.5;

  const addWater = (amountLiters: number) => {
    setCurrentWater((prev) => Math.min(parseFloat((prev + amountLiters).toFixed(2)), 3.5));
  };

  return (
    <div className="min-h-[calc(100vh-80px)] p-4 sm:p-6 bg-[#FAF8F5]">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-[10px] border border-[#E4DCEB]">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-semibold text-[#30243D]">
              Lifestyle & Vitality Tracker
            </h1>
            <p className="text-sm text-[#675A72]">
              Monitor your sleep, hydration, movement, and weight trends with clarity.
            </p>
          </div>

          {/* Tab Selection */}
          <div className="flex flex-wrap gap-1.5 bg-[#FAF8F5] p-1 rounded-lg border border-[#E4DCEB]">
            {[
              { id: 'water', label: 'Water', icon: Droplets },
              { id: 'sleep', label: 'Sleep', icon: Moon },
              { id: 'exercise', label: 'Activity', icon: Footprints },
              { id: 'weight', label: 'Weight', icon: Scale },
              { id: 'mood', label: 'Mood', icon: Smile },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${isActive
                    ? 'bg-[#7654B5] text-white'
                    : 'text-[#675A72] hover:bg-white hover:text-[#30243D]'
                    }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 1: WATER HYDRATION */}
        {activeTab === 'water' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 p-5 rounded-[10px] bg-white border border-[#E4DCEB] space-y-5 text-center flex flex-col items-center justify-between">
              <div className="space-y-1">
                <span className="text-xs font-semibold text-[#2B6CB0]">Daily Hydration Goal</span>
                <h3 className="text-2xl font-semibold text-[#30243D] tabular-nums">{currentWater} L / {targetWater} L</h3>
              </div>

              {/* Water Bottle Graphic Progress */}
              <div className="relative w-28 h-48 rounded-lg border border-[#C8E7FF] bg-[#EDF6FF] overflow-hidden flex flex-col justify-end p-1.5">
                <div
                  className="w-full bg-[#4D8FD6] rounded-md transition-all duration-500 flex items-center justify-center text-white font-semibold text-xs tabular-nums"
                  style={{ height: `${Math.min((currentWater / targetWater) * 100, 100)}%` }}
                >
                  {Math.round((currentWater / targetWater) * 100)}%
                </div>
              </div>

              <div className="flex gap-3 w-full">
                <button
                  onClick={() => addWater(0.25)}
                  className="flex-1 py-2.5 rounded-lg bg-[#EDF6FF] text-[#2B6CB0] border border-[#C8E7FF] font-semibold text-xs hover:bg-[#2B6CB0] hover:text-white transition-colors flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+250 ml</span>
                </button>
                <button
                  onClick={() => addWater(0.5)}
                  className="flex-1 py-2.5 rounded-lg bg-[#2B6CB0] text-white font-semibold text-xs hover:bg-[#1E4E8C] transition-colors flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+500 ml</span>
                </button>
              </div>
            </div>

            {/* Weekly Water Chart */}
            <div className="lg:col-span-7 p-5 rounded-[10px] bg-white border border-[#E4DCEB] space-y-4">
              <h3 className="text-base font-semibold text-[#30243D]">Weekly Water History</h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={mockDailyLogs}>
                    <defs>
                      <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4D8FD6" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#4D8FD6" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" stroke="#675A72" fontSize={12} tickLine={false} />
                    <YAxis stroke="#675A72" fontSize={12} tickLine={false} domain={[0, 3]} />
                    <Tooltip />
                    <Area type="monotone" dataKey="waterIntakeLiters" stroke="#2B6CB0" strokeWidth={2.5} fillOpacity={1} fill="url(#waterGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SLEEP TRACKING */}
        {activeTab === 'sleep' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 p-5 rounded-[10px] bg-white border border-[#E4DCEB] space-y-5">
              <div className="space-y-1">
                <span className="text-xs font-semibold text-[#45458B]">Nightly Rest</span>
                <h3 className="text-2xl font-semibold text-[#30243D] tabular-nums">7.4 Hours Average</h3>
                <p className="text-sm text-[#675A72]">Consistent sleep supports luteal phase progesterone balance.</p>
              </div>

              <div className="p-4 rounded-lg bg-[#E7E7FF]/70 border border-[#D0D1FF] space-y-1.5 text-xs text-[#45458B]">
                <div className="font-semibold text-[#30243D]">Sleep Tip</div>
                <p>Try turning off screens 45 minutes before sleep to support natural melatonin production.</p>
              </div>
            </div>

            <div className="lg:col-span-7 p-5 rounded-[10px] bg-white border border-[#E4DCEB] space-y-4">
              <h3 className="text-base font-semibold text-[#30243D]">Sleep Duration (Hours)</h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={mockDailyLogs}>
                    <XAxis dataKey="date" stroke="#675A72" fontSize={12} tickLine={false} />
                    <YAxis stroke="#675A72" fontSize={12} tickLine={false} domain={[4, 10]} />
                    <Tooltip />
                    <Line type="monotone" dataKey="sleepHours" stroke="#45458B" strokeWidth={2.5} dot={{ r: 4, fill: '#45458B' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: EXERCISE & ACTIVITY */}
        {activeTab === 'exercise' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 p-5 rounded-[10px] bg-white border border-[#E4DCEB] space-y-5">
              <div className="space-y-1">
                <span className="text-xs font-semibold text-[#23645F]">Daily Activity</span>
                <h3 className="text-2xl font-semibold text-[#30243D] tabular-nums">6,800 Steps Today</h3>
                <p className="text-sm text-[#675A72]">Low-impact movement supports insulin receptor sensitivity.</p>
              </div>

              <div className="space-y-2 text-xs">
                {['Morning 20m Pilates Workout', 'Afternoon 15m Park Stroll', 'Gentle Evening Stretch'].map((act, i) => (
                  <div key={i} className="p-3 rounded-lg bg-[#DAF5F2]/70 border border-[#B8E5DF] flex items-center justify-between font-medium text-[#23645F]">
                    <span>{act}</span>
                    <CheckCircle2 className="w-4 h-4 text-[#23645F]" />
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 p-5 rounded-[10px] bg-white border border-[#E4DCEB] space-y-4">
              <h3 className="text-base font-semibold text-[#30243D]">Weekly Step Count</h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={mockDailyLogs}>
                    <defs>
                      <linearGradient id="stepGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#23645F" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#23645F" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" stroke="#675A72" fontSize={12} tickLine={false} />
                    <YAxis stroke="#675A72" fontSize={12} tickLine={false} />
                    <Tooltip />
                    <Area type="monotone" dataKey="steps" stroke="#23645F" strokeWidth={2.5} fillOpacity={1} fill="url(#stepGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: WEIGHT TRENDS */}
        {activeTab === 'weight' && (
          <div className="p-5 rounded-[10px] bg-white border border-[#E4DCEB] space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-[#30243D]">Weight Stability Trend</h3>
                <p className="text-xs text-[#675A72]">Slight 0.5kg fluctuations during luteal water retention are natural.</p>
              </div>
              <div className="text-2xl font-semibold text-[#30243D] tabular-nums">58.5 kg</div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={mockDailyLogs}>
                  <XAxis dataKey="date" stroke="#675A72" fontSize={12} tickLine={false} />
                  <YAxis stroke="#675A72" fontSize={12} tickLine={false} domain={[55, 62]} />
                  <Tooltip />
                  <Line type="monotone" dataKey="weightKg" stroke="#23645F" strokeWidth={2.5} dot={{ r: 4, fill: '#23645F' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* TAB 5: MOOD JOURNAL */}
        {activeTab === 'mood' && (
          <div className="p-5 rounded-[10px] bg-white border border-[#E4DCEB] space-y-4">
            <h3 className="text-base font-semibold text-[#30243D]">Emotional Harmony Journal</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              {mockDailyLogs.map((log, i) => (
                <div key={i} className="p-4 rounded-lg bg-[#FAF8F5] border border-[#E4DCEB] space-y-1">
                  <div className="flex items-center justify-between text-[#675A72] font-medium">
                    <span>{log.date}</span>
                    <Smile className="w-4 h-4 text-[#7654B5]" />
                  </div>
                  <div className="text-sm font-semibold text-[#30243D]">{log.mood}</div>
                  <div className="text-xs text-[#675A72]">Slept {log.sleepHours}h · {log.waterIntakeLiters}L water</div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
