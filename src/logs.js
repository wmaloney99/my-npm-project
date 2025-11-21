// src/logs.js
const STORAGE_KEY = "habitLogs_v1";

export function loadLogs() {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      return parsed;
    }
    return {};
  } catch (err) {
    console.error("Failed to load logs from localStorage", err);
    return {};
  }
}

export function saveLogs(logs) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
  } catch (err) {
    console.error("Failed to save logs to localStorage", err);
  }
}

function updateEntry(logs, dateISO, habitId, updater) {
  const day = logs[dateISO] || {};
  const prev = day[habitId] || { count: 0, completed: false, paused: false };
  const nextEntry = updater(prev);
  return {
    ...logs,
    [dateISO]: {
      ...day,
      [habitId]: nextEntry,
    },
  };
}

export function toggleCheckHabit(logs, dateISO, habitId) {
  return updateEntry(logs, dateISO, habitId, (prev) => {
    const isNowCompleted = !(prev.completed && !prev.paused);
    if (!isNowCompleted) {
      return {
        ...prev,
        count: 0,
        completed: false,
        paused: false,
      };
    }
    return {
      ...prev,
      count: 1,
      completed: true,
      paused: false,
    };
  });
}

export function incrementCount(logs, dateISO, habitId, goal = 1, delta = 1) {
  return updateEntry(logs, dateISO, habitId, (prev) => {
    const baseCount = prev.count || 0;
    const nextCount = baseCount + delta;
    return {
      ...prev,
      count: nextCount,
      completed: goal != null ? nextCount >= goal : false,
      paused: false,
    };
  });
}

export function setPausedForHabit(logs, dateISO, habitId, paused = true) {
  return updateEntry(logs, dateISO, habitId, (prev) => ({
    ...prev,
    paused,
    completed: paused ? false : prev.completed,
  }));
}

export function setSleepEntry(
  logs,
  dateISO,
  habitId,
  hours,
  { bedTime, wakeTime } = {}
) {
  const safeHours = typeof hours === "number" && !Number.isNaN(hours) ? hours : 0;
  return updateEntry(logs, dateISO, habitId, (prev) => ({
    ...prev,
    count: safeHours,
    quantity: safeHours,
    completed: safeHours > 0,
    paused: false,
    bedTime: bedTime ?? prev.bedTime,
    wakeTime: wakeTime ?? prev.wakeTime,
  }));
}

export function getHabitHistoryForStreak(logs, habitId) {
  const history = {};
  if (!logs) return history;
  for (const [dateISO, day] of Object.entries(logs)) {
    const entry = day[habitId];
    if (!entry) continue;
    history[dateISO] = {
      completed: !!entry.completed,
      paused: !!entry.paused,
    };
  }
  return history;
}
