export type RitualCategory = 'Hydration' | 'Nutrition' | 'Movement' | 'Rest';

export interface DailyRitualItem {
  id: string;
  title: string;
  category: RitualCategory;
  done: boolean;
}

export interface StoredRitualsPayload {
  dateKey: string;
  items: DailyRitualItem[];
}

export const DEFAULT_RITUALS: Omit<DailyRitualItem, 'done'>[] = [
  {
    id: 'ritual-hydration',
    title: 'Morning hydration: 1 glass of warm water',
    category: 'Hydration',
  },
  {
    id: 'ritual-seeds',
    title: 'Flaxseed & pumpkin seed support (1 tbsp)',
    category: 'Nutrition',
  },
  {
    id: 'ritual-walk',
    title: '20-minute restorative walk or mobility',
    category: 'Movement',
  },
  {
    id: 'ritual-winddown',
    title: 'Screen wind-down 30 minutes before sleep',
    category: 'Rest',
  },
];

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getStorageKey(email?: string): string {
  const scope = email?.trim().toLowerCase() || 'guest';
  return `herlytics_daily_rituals_${scope}`;
}

export function createDefaultRituals(): DailyRitualItem[] {
  return DEFAULT_RITUALS.map((item) => ({ ...item, done: false }));
}

export function loadDailyRituals(
  email?: string,
  todayKey: string = getLocalDateKey(),
): DailyRitualItem[] {
  try {
    const raw = localStorage.getItem(getStorageKey(email));
    if (!raw) return createDefaultRituals();

    const parsed = JSON.parse(raw) as Partial<StoredRitualsPayload>;
    if (!Array.isArray(parsed.items) || parsed.items.length === 0) {
      return createDefaultRituals();
    }

    const isSameDay = parsed.dateKey === todayKey;
    return parsed.items
      .filter(
        (item): item is DailyRitualItem =>
          Boolean(item && typeof item.title === 'string' && item.title.trim()),
      )
      .map((item, idx) => ({
        id: item.id || `ritual-${idx}`,
        title: item.title.trim(),
        category: item.category || 'Hydration',
        done: isSameDay ? Boolean(item.done) : false,
      }));
  } catch {
    return createDefaultRituals();
  }
}

export function saveDailyRituals(
  email: string | undefined,
  items: DailyRitualItem[],
  todayKey: string = getLocalDateKey(),
): void {
  try {
    const payload: StoredRitualsPayload = {
      dateKey: todayKey,
      items,
    };
    localStorage.setItem(getStorageKey(email), JSON.stringify(payload));
  } catch {
    // ignore storage quota failures
  }
}
