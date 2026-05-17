import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

export type HabitType = 'check' | 'volume';

export type Habit = {
  id: string;
  name: string;
  emoji: string;
  type: HabitType;
  target?: number;
  unit?: string;
  reminders?: string[];
  createdAt: string;
};

export type ChallengeStatus = 'active' | 'completed' | 'failed';

export type Challenge = {
  id: string;
  habitId: string;
  days: number;
  startDate: string;
  status: ChallengeStatus;
  claimedAt?: string;
};

export type Settings = {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  notificationsEnabled: boolean;
  reminderTimes: string[];
};

type Completions = Record<string, Record<string, number>>;

type State = {
  loaded: boolean;
  onboarded: boolean;
  habits: Habit[];
  completions: Completions;
  challenges: Challenge[];
  settings: Settings;
};

const STORAGE_KEY = 'habits.v2';
const LEGACY_KEY = 'habits.v1';

const DEFAULT_SETTINGS: Settings = {
  soundEnabled: true,
  hapticsEnabled: true,
  notificationsEnabled: false,
  reminderTimes: ['09:00', '20:00'],
};

let state: State = {
  loaded: false,
  onboarded: false,
  habits: [],
  completions: {},
  challenges: [],
  settings: DEFAULT_SETTINGS,
};

const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function persist() {
  const { habits, completions, challenges, settings, onboarded } = state;
  AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ habits, completions, challenges, settings, onboarded }),
  ).catch(() => {});
}

function setState(next: Partial<State>) {
  state = { ...state, ...next };
  emit();
}

function toKey(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const todayKey = () => toKey(new Date());

export function dateKey(d: Date) {
  return toKey(d);
}

export function addDays(key: string, n: number) {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + n);
  return toKey(dt);
}

export async function loadHabits() {
  if (state.loaded) return;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      setState({
        habits: parsed.habits ?? [],
        completions: parsed.completions ?? {},
        challenges: parsed.challenges ?? [],
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
        onboarded: parsed.onboarded ?? false,
        loaded: true,
      });
      return;
    }
    const legacy = await AsyncStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const parsed = JSON.parse(legacy);
      const migratedHabits: Habit[] = (parsed.habits ?? []).map((h: any) => ({
        id: h.id,
        name: h.name,
        emoji: h.emoji ?? '✨',
        type: 'check' as HabitType,
        createdAt: h.createdAt ?? new Date().toISOString(),
      }));
      const migratedCompletions: Completions = {};
      for (const [id, dates] of Object.entries(parsed.completions ?? {})) {
        const map: Record<string, number> = {};
        for (const d of dates as string[]) map[d] = 1;
        migratedCompletions[id] = map;
      }
      setState({
        habits: migratedHabits,
        completions: migratedCompletions,
        challenges: [],
        settings: DEFAULT_SETTINGS,
        onboarded: migratedHabits.length > 0,
        loaded: true,
      });
      persist();
      return;
    }
  } catch {}
  setState({
    habits: [],
    completions: {},
    challenges: [],
    settings: DEFAULT_SETTINGS,
    onboarded: false,
    loaded: true,
  });
  persist();
}

export function addHabit(input: {
  name: string;
  emoji?: string;
  type?: HabitType;
  target?: number;
  unit?: string;
}) {
  const trimmed = input.name.trim();
  if (!trimmed) return undefined;
  const type = input.type ?? 'check';
  const habit: Habit = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: trimmed,
    emoji: input.emoji ?? '✨',
    type,
    target: type === 'volume' ? Math.max(1, Math.floor(input.target ?? 1)) : undefined,
    unit: type === 'volume' ? input.unit?.trim() || undefined : undefined,
    reminders: [],
    createdAt: new Date().toISOString(),
  };
  setState({ habits: [...state.habits, habit] });
  persist();
  return habit;
}

export function removeHabit(id: string) {
  const { [id]: _removed, ...rest } = state.completions;
  setState({
    habits: state.habits.filter((h) => h.id !== id),
    completions: rest,
    challenges: state.challenges.filter((c) => c.habitId !== id),
  });
  persist();
}

export function setHabitReminders(id: string, reminders: string[]) {
  setState({
    habits: state.habits.map((h) =>
      h.id === id ? { ...h, reminders: [...reminders].sort() } : h,
    ),
  });
  persist();
}

function setCountForKey(id: string, key: string, value: number) {
  const habitMap = { ...(state.completions[id] ?? {}) };
  if (value <= 0) {
    delete habitMap[key];
  } else {
    habitMap[key] = value;
  }
  setState({ completions: { ...state.completions, [id]: habitMap } });
  persist();
}

export function toggleToday(id: string) {
  const habit = state.habits.find((h) => h.id === id);
  if (!habit) return { wasDone: false, nowDone: false };
  const t = todayKey();
  const current = state.completions[id]?.[t] ?? 0;
  const wasDone = current >= (habit.target ?? 1);
  if (habit.type === 'volume') {
    if (wasDone) {
      setCountForKey(id, t, 0);
      return { wasDone: true, nowDone: false };
    }
    setCountForKey(id, t, habit.target ?? 1);
    return { wasDone: false, nowDone: true };
  }
  setCountForKey(id, t, current >= 1 ? 0 : 1);
  return { wasDone: current >= 1, nowDone: current < 1 };
}

export function incrementToday(id: string) {
  const habit = state.habits.find((h) => h.id === id);
  if (!habit) return { wasDone: false, nowDone: false, count: 0 };
  const t = todayKey();
  const current = state.completions[id]?.[t] ?? 0;
  const target = habit.target ?? 1;
  const next = Math.min(current + 1, target);
  setCountForKey(id, t, next);
  return { wasDone: current >= target, nowDone: next >= target, count: next };
}

export function decrementToday(id: string) {
  const t = todayKey();
  const current = state.completions[id]?.[t] ?? 0;
  setCountForKey(id, t, Math.max(0, current - 1));
}

export function countForDate(id: string, key: string) {
  return state.completions[id]?.[key] ?? 0;
}

export function isDoneOnDate(id: string, key: string) {
  const habit = state.habits.find((h) => h.id === id);
  if (!habit) return false;
  const count = state.completions[id]?.[key] ?? 0;
  return count >= (habit.target ?? 1);
}

export function isDoneToday(id: string) {
  return isDoneOnDate(id, todayKey());
}

export function progressToday(id: string) {
  const habit = state.habits.find((h) => h.id === id);
  if (!habit) return { count: 0, target: 1, done: false };
  const t = todayKey();
  const count = state.completions[id]?.[t] ?? 0;
  const target = habit.target ?? 1;
  return { count, target, done: count >= target };
}

export function streakFor(id: string) {
  let streak = 0;
  const d = new Date();
  if (!isDoneOnDate(id, toKey(d))) {
    d.setDate(d.getDate() - 1);
  }
  while (isDoneOnDate(id, toKey(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export function bestStreakFor(id: string) {
  const habit = state.habits.find((h) => h.id === id);
  if (!habit) return 0;
  const dates = Object.keys(state.completions[id] ?? {})
    .filter((k) => isDoneOnDate(id, k))
    .sort();
  if (dates.length === 0) return 0;
  let best = 1;
  let run = 1;
  for (let i = 1; i < dates.length; i++) {
    if (addDays(dates[i - 1], 1) === dates[i]) {
      run++;
    } else {
      run = 1;
    }
    if (run > best) best = run;
  }
  return best;
}

function daysSinceCreated(habit: Habit) {
  const created = new Date(habit.createdAt);
  const a = new Date(created.getFullYear(), created.getMonth(), created.getDate());
  const now = new Date();
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.floor((b.getTime() - a.getTime()) / 86400000);
  return Math.max(0, diff) + 1;
}

export function habitStats(id: string, window = 30) {
  const habit = state.habits.find((h) => h.id === id);
  if (!habit) {
    return { activeDays: 0, completed: 0, rate: 0, currentStreak: 0, bestStreak: 0 };
  }
  const activeDays = Math.min(window, daysSinceCreated(habit));
  let completed = 0;
  const today = new Date();
  for (let i = 0; i < activeDays; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    if (isDoneOnDate(id, toKey(d))) completed++;
  }
  const rate = activeDays > 0 ? Math.round((completed / activeDays) * 100) : 0;
  return {
    activeDays,
    completed,
    rate,
    currentStreak: streakFor(id),
    bestStreak: bestStreakFor(id),
  };
}

export function completionsForRange(id: string, days: number) {
  const out: { key: string; count: number; done: boolean }[] = [];
  const habit = state.habits.find((h) => h.id === id);
  const target = habit?.target ?? 1;
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = toKey(d);
    const count = state.completions[id]?.[key] ?? 0;
    out.push({ key, count, done: count >= target });
  }
  return out;
}

export function totalCompletionsForRange(days: number) {
  const today = new Date();
  let total = 0;
  for (let i = 0; i < days; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = toKey(d);
    for (const h of state.habits) {
      if (isDoneOnDate(h.id, key)) total++;
    }
  }
  return total;
}

export function weeklySummary(weeks = 6) {
  const out: { label: string; done: number; possible: number }[] = [];
  const today = new Date();
  const dayOfWeek = today.getDay();
  const startOfThisWeek = new Date(today);
  startOfThisWeek.setDate(today.getDate() - dayOfWeek);
  for (let w = weeks - 1; w >= 0; w--) {
    const weekStart = new Date(startOfThisWeek);
    weekStart.setDate(startOfThisWeek.getDate() - w * 7);
    let done = 0;
    let possible = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      if (d > today) continue;
      const dk = toKey(d);
      for (const h of state.habits) {
        if (toKey(new Date(h.createdAt)) > dk) continue;
        possible++;
        if (isDoneOnDate(h.id, dk)) done++;
      }
    }
    out.push({
      label: `${weekStart.getMonth() + 1}/${weekStart.getDate()}`,
      done,
      possible,
    });
  }
  return out;
}

export function setOnboarded(value = true) {
  setState({ onboarded: value });
  persist();
}

export function updateSettings(partial: Partial<Settings>) {
  setState({ settings: { ...state.settings, ...partial } });
  persist();
}

export function startChallenge(habitId: string, days = 3) {
  const challenge: Challenge = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    habitId,
    days,
    startDate: todayKey(),
    status: 'active',
  };
  setState({ challenges: [...state.challenges, challenge] });
  persist();
  return challenge;
}

export function claimChallenge(id: string) {
  setState({
    challenges: state.challenges.map((c) =>
      c.id === id ? { ...c, claimedAt: new Date().toISOString() } : c,
    ),
  });
  persist();
}

export function abandonChallenge(id: string) {
  setState({
    challenges: state.challenges.filter((c) => c.id !== id),
  });
  persist();
}

export function challengeProgress(challenge: Challenge) {
  const days: { key: string; done: boolean }[] = [];
  let doneCount = 0;
  for (let i = 0; i < challenge.days; i++) {
    const key = addDays(challenge.startDate, i);
    const done = isDoneOnDate(challenge.habitId, key);
    if (done) doneCount++;
    days.push({ key, done });
  }
  return { days, doneCount, total: challenge.days };
}

export function refreshChallengeStatuses() {
  let changed = false;
  const today = todayKey();
  const next = state.challenges.map((c) => {
    if (c.status !== 'active') return c;
    const { doneCount, total } = challengeProgress(c);
    if (doneCount >= total) {
      changed = true;
      return { ...c, status: 'completed' as ChallengeStatus };
    }
    const endKey = addDays(c.startDate, c.days - 1);
    if (today > endKey && doneCount < total) {
      changed = true;
      return { ...c, status: 'failed' as ChallengeStatus };
    }
    return c;
  });
  if (changed) {
    setState({ challenges: next });
    persist();
  }
}

export function devShiftChallengeStart(id: string, deltaDays: number) {
  setState({
    challenges: state.challenges.map((c) =>
      c.id === id ? { ...c, startDate: addDays(c.startDate, deltaDays) } : c,
    ),
  });
  persist();
  refreshChallengeStatuses();
}

export function devCompleteChallenge(id: string) {
  const challenge = state.challenges.find((c) => c.id === id);
  if (!challenge) return;
  const habit = state.habits.find((h) => h.id === challenge.habitId);
  const value = habit?.type === 'volume' ? habit.target ?? 1 : 1;
  const habitMap = { ...(state.completions[challenge.habitId] ?? {}) };
  for (let i = 0; i < challenge.days; i++) {
    habitMap[addDays(challenge.startDate, i)] = value;
  }
  setState({
    completions: { ...state.completions, [challenge.habitId]: habitMap },
  });
  persist();
  refreshChallengeStatuses();
}

export function devCompleteAllToday() {
  const t = todayKey();
  const completions = { ...state.completions };
  for (const h of state.habits) {
    const value = h.type === 'volume' ? h.target ?? 1 : 1;
    completions[h.id] = { ...(completions[h.id] ?? {}), [t]: value };
  }
  setState({ completions });
  persist();
  refreshChallengeStatuses();
}

export function devClearHabitHistory(id: string) {
  const { [id]: _drop, ...rest } = state.completions;
  setState({ completions: rest });
  persist();
  refreshChallengeStatuses();
}

export async function devResetAll() {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
    await AsyncStorage.removeItem(LEGACY_KEY);
  } catch {}
  state = {
    loaded: true,
    onboarded: false,
    habits: [],
    completions: {},
    challenges: [],
    settings: DEFAULT_SETTINGS,
  };
  emit();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

function getSnapshot() {
  return state;
}

export function getHabitsSnapshot() {
  return state;
}

export function useHabitsStore() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
