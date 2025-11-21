// src/hooks/useStreaks.js
export function computeStreaks(logMap, todayISO) {
  if (!logMap) return { currentStreak: 0, bestStreak: 0 };

  const msPerDay = 24 * 60 * 60 * 1000;

  function parseISODate(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d);
  }

  function toISODate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function addDays(date, delta) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    d.setDate(d.getDate() + delta);
    return d;
  }

  const todayDate = todayISO ? parseISODate(todayISO) : new Date();
  let current = 0;
  let cursor = new Date(todayDate);

  for (let i = 0; i < 365; i++) {
    const iso = toISODate(cursor);
    const rec = logMap[iso];
    if (!rec) break;

    const active = !!rec.completed || !!rec.paused;
    if (!active) break;

    current += 1;
    cursor = addDays(cursor, -1);
  }

  const dates = Object.keys(logMap);
  if (dates.length === 0) {
    return { currentStreak: current, bestStreak: 0 };
  }

  dates.sort();

  let best = 0;
  let running = 0;
  let prevDate = null;

  for (const iso of dates) {
    const rec = logMap[iso];
    const active = !!rec.completed || !!rec.paused;
    const date = parseISODate(iso);

    if (!active) {
      running = 0;
      prevDate = date;
      continue;
    }

    if (prevDate) {
      const diffDays = Math.round((date - prevDate) / msPerDay);
      if (diffDays > 1) {
        running = 0;
      }
    }

    running += 1;
    if (running > best) best = running;
    prevDate = date;
  }

  return { currentStreak: current, bestStreak: best };
}
