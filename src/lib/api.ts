import {
  AssessmentData,
  Recipe,
  RiskPredictionResult,
  UserProfile,
} from '../types';

const API_BASE_URL = (
  (import.meta.env.VITE_API_URL as string | undefined) ||
  'http://localhost:3001/v1'
).replace(/\/+$/, '');

let accessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function clearAccessToken(): void {
  accessToken = null;
}

async function parseErrorMessage(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (Array.isArray(data?.message)) {
      return data.message.join(', ');
    }
    if (typeof data?.message === 'string') {
      return data.message;
    }
  } catch {
    // ignore JSON parse errors
  }
  return `Request failed with status ${res.status}`;
}

export async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });

      if (!res.ok) {
        accessToken = null;
        return null;
      }

      const data = (await res.json()) as { accessToken?: string };
      accessToken = data.accessToken ?? null;
      return accessToken;
    } catch {
      accessToken = null;
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function apiFetch<T>(
  path: string,
  options: RequestInit & { skipAuthRefresh?: boolean } = {},
): Promise<T> {
  const { skipAuthRefresh, headers, ...rest } = options;

  const buildHeaders = (token: string | null): HeadersInit => ({
    ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(headers ?? {}),
  });

  let res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    credentials: 'include',
    headers: buildHeaders(accessToken),
  });

  if (res.status === 401 && !skipAuthRefresh) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      res = await fetch(`${API_BASE_URL}${path}`, {
        ...rest,
        credentials: 'include',
        headers: buildHeaders(newToken),
      });
    }
  }

  if (!res.ok) {
    if (res.status === 429) {
      const retryAfter = res.headers.get('Retry-After');
      const waitHint = retryAfter ? ` Please wait ${retryAfter}s and try again.` : ' Please wait a few seconds and try again.';
      throw new ApiError(429, `Too many requests in a short window.${waitHint}`);
    }
    throw new ApiError(res.status, await parseErrorMessage(res));
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}

export interface AuthUserSummary {
  id: string;
  email: string;
  name: string;
  role: string;
  emailVerified: boolean;
}

export const authApi = {
  register: (payload: { name: string; email: string; password: string }) =>
    apiFetch<{ message: string; user: AuthUserSummary }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuthRefresh: true,
    }),

  login: async (payload: { email: string; password: string }) => {
    const data = await apiFetch<{
      accessToken: string;
      user: AuthUserSummary;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuthRefresh: true,
    });
    setAccessToken(data.accessToken);
    return data;
  },

  googleLogin: async (accessToken: string) => {
    const data = await apiFetch<{
      accessToken: string;
      user: AuthUserSummary;
    }>('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ accessToken }),
      skipAuthRefresh: true,
    });
    setAccessToken(data.accessToken);
    return data;
  },

  logout: async () => {
    try {
      await apiFetch<{ message: string }>('/auth/session', {
        method: 'DELETE',
        skipAuthRefresh: true,
      });
    } finally {
      clearAccessToken();
    }
  },

  forgotPassword: (email: string) =>
    apiFetch<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
      skipAuthRefresh: true,
    }),
};

export interface UpdateProfilePayload {
  name?: string;
  age?: number;
  heightCm?: number;
  weightKg?: number;
  cycleLength?: number;
  periodDuration?: number;
  goals?: string[];
  onboarded?: boolean;
}

export const profileApi = {
  get: () => apiFetch<UserProfile>('/profile', { method: 'GET' }),

  update: (payload: UpdateProfilePayload) =>
    apiFetch<UserProfile>('/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};

export interface SubmitAssessmentResponse {
  submissionId: string;
  schemaVersion: string;
  scoringVersion: string;
  submittedAt: string;
  result: RiskPredictionResult;
}

export interface LatestAssessmentResponse extends SubmitAssessmentResponse {
  submission: AssessmentData;
}

export const assessmentApi = {
  submit: (data: AssessmentData) =>
    apiFetch<SubmitAssessmentResponse>('/assessment/submit', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getLatest: () =>
    apiFetch<LatestAssessmentResponse>('/assessment/latest', {
      method: 'GET',
    }),
};

export interface CycleLogRecord {
  id: string;
  userId: string;
  periodStart: string;
  periodEnd?: string | null;
  cycleLength?: number | null;
  flowIntensity?: 'light' | 'moderate' | 'heavy' | null;
  mood?: string | null;
  symptoms: string[];
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CyclePredictions {
  averageCycleLength: number;
  averagePeriodDuration?: number;
  activePeriodDuration?: number;
  periodDurationSource?: 'logged' | 'history_average' | 'baseline_estimate';
  cycleVariabilityDays: number;
  confidence: 'history_based' | 'baseline_estimate';
  loggedCyclesCount: number;
  lastPeriodStart: string | null;
  lastPeriodEnd?: string | null;
  predictedNextPeriodStart: string | null;
  predictedOvulationDate: string | null;
  fertileWindowStart: string | null;
  fertileWindowEnd: string | null;
  ovulationDayInCycle: number;
  currentCycleDay: number | null;
  currentPhase: 'menstrual' | 'follicular' | 'ovulatory' | 'luteal' | null;
  algorithmNote: string;
  disclaimer: string;
}

export interface CreateCycleLogPayload {
  periodStart: string;
  periodEnd?: string | null;
  cycleLength?: number;
  flowIntensity?: 'light' | 'moderate' | 'heavy';
  mood?: string;
  symptoms?: string[];
  notes?: string;
}

let cycleListInFlight: Promise<CycleLogRecord[]> | null = null;
let cyclePredictionsInFlight: Promise<CyclePredictions> | null = null;
let cycleListCache: { data: CycleLogRecord[]; timestamp: number } | null = null;
let cyclePredictionsCache: { data: CyclePredictions; timestamp: number } | null = null;
const CYCLE_CACHE_TTL_MS = 5_000;

export function invalidateCycleCache(): void {
  cycleListCache = null;
  cyclePredictionsCache = null;
}

export const cycleApi = {
  list: async (forceRefresh = false): Promise<CycleLogRecord[]> => {
    if (
      !forceRefresh &&
      cycleListCache &&
      Date.now() - cycleListCache.timestamp < CYCLE_CACHE_TTL_MS
    ) {
      return cycleListCache.data;
    }
    if (cycleListInFlight) {
      return cycleListInFlight;
    }
    cycleListInFlight = apiFetch<CycleLogRecord[]>('/cycle', { method: 'GET' })
      .then((data) => {
        cycleListCache = { data, timestamp: Date.now() };
        return data;
      })
      .finally(() => {
        cycleListInFlight = null;
      });
    return cycleListInFlight;
  },

  create: async (payload: CreateCycleLogPayload) => {
    const created = await apiFetch<CycleLogRecord>('/cycle', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    invalidateCycleCache();
    return created;
  },

  update: async (id: string, payload: Partial<CreateCycleLogPayload>) => {
    const updated = await apiFetch<CycleLogRecord>(`/cycle/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    invalidateCycleCache();
    return updated;
  },

  remove: async (id: string) => {
    const res = await apiFetch<{ deleted: true; id: string }>(`/cycle/${id}`, {
      method: 'DELETE',
    });
    invalidateCycleCache();
    return res;
  },

  getPredictions: async (forceRefresh = false): Promise<CyclePredictions> => {
    if (
      !forceRefresh &&
      cyclePredictionsCache &&
      Date.now() - cyclePredictionsCache.timestamp < CYCLE_CACHE_TTL_MS
    ) {
      return cyclePredictionsCache.data;
    }
    if (cyclePredictionsInFlight) {
      return cyclePredictionsInFlight;
    }
    cyclePredictionsInFlight = apiFetch<CyclePredictions>('/cycle/predictions', {
      method: 'GET',
    })
      .then((data) => {
        cyclePredictionsCache = { data, timestamp: Date.now() };
        return data;
      })
      .finally(() => {
        cyclePredictionsInFlight = null;
      });
    return cyclePredictionsInFlight;
  },
};

export interface PaginatedRecipesResponse {
  items: Recipe[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const nutritionApi = {
  listRecipes: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    category?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    if (params?.search) qs.set('search', params.search);
    if (params?.category && params.category !== 'All') {
      qs.set('category', params.category);
    }
    const query = qs.toString();
    return apiFetch<PaginatedRecipesResponse>(
      `/nutrition/recipes${query ? `?${query}` : ''}`,
      { method: 'GET' },
    );
  },

  getRecipe: (id: string) =>
    apiFetch<Recipe>(`/nutrition/recipes/${id}`, { method: 'GET' }),

  listFavorites: () =>
    apiFetch<Recipe[]>('/nutrition/favorites', { method: 'GET' }),

  addFavorite: (recipeId: string) =>
    apiFetch<{ recipeId: string; isFavorite: boolean }>(
      `/nutrition/favorites/${recipeId}`,
      { method: 'POST' },
    ),

  removeFavorite: (recipeId: string) =>
    apiFetch<{ recipeId: string; isFavorite: boolean }>(
      `/nutrition/favorites/${recipeId}`,
      { method: 'DELETE' },
    ),
};

export const gdprApi = {
  exportData: () => apiFetch<Record<string, unknown>>('/gdpr/export', { method: 'GET' }),

  deleteAccount: (payload: { password: string; confirmation: string }) =>
    apiFetch<{ deleted: true; message: string }>('/gdpr/account', {
      method: 'DELETE',
      body: JSON.stringify(payload),
    }),
};
