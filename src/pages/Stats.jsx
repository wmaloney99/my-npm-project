// src/pages/Stats.jsx
import React, { useMemo, useState } from "react";
import { HABITS } from "../habitsConfig";
import { loadLogs, getHabitHistoryForStreak } from "../logs";
import { computeStreaks } from "../hooks/useStreaks";

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// Get a 7-day range ending today (offset 0) or ending 7 days ago (offset -1), etc.
function getWeekDates(weekOffset) {
  const dates = [];
  const now = new Date();
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // weekOffset: 0 = this 7-day block ending today, -1 = previous 7 days, etc.
  const end = new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate() + weekOffset * 7
  );
  for (let i = 6; i >= 0; i--) {
    const d = new Date(
      end.getFullYear(),
      end.getMonth(),
      end.getDate() - i
    );
    dates.push(toISODate(d));
  }
  return dates;
}

function formatDateShort(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function formatWeekdayShort(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString(undefined, {
    weekday: "short",
  });
}

function computeWeeklyAnalytics(logs, habits, dates) {
  let completedTotal = 0;
  let expectedTotal = 0;

  let waterTotal = 0;
  let sleepTotalHours = 0;
  let sleepNights = 0;

  const perHabit = habits.map((h) => ({
    id: h.id,
    name: h.name,
    category: h.category,
    type: h.type,
    daysCompleted: 0,
    daysExpected: 0,
  }));
  const perHabitById = {};
  for (const item of perHabit) {
    perHabitById[item.id] = item;
  }

  const perDay = [];

  for (const date of dates) {
    const dayLogs = logs[date] || {};
    let dayCompleted = 0;
    let dayExpected = 0;

    for (const habit of habits) {
      const entry = dayLogs[habit.id];

      // paused: not expected that day
      if (entry && entry.paused) {
        continue;
      }

      dayExpected += 1;
      perHabitById[habit.id].daysExpected += 1;
      expectedTotal += 1;

      if (entry && entry.completed) {
        dayCompleted += 1;
        perHabitById[habit.id].daysCompleted += 1;
        completedTotal += 1;
      }

      if (habit.id === "water" && entry && entry.count) {
        waterTotal += entry.count;
      }

      if (habit.id === "sleep" && entry) {
        const hours = entry.quantity ?? entry.count ?? 0;
        if (hours > 0) {
          sleepTotalHours += hours;
          sleepNights += 1;
        }
      }
    }

    perDay.push({
      date,
      completed: dayCompleted,
      expected: dayExpected,
    });
  }

  const completionRate =
    expectedTotal > 0
      ? Math.round((completedTotal / expectedTotal) * 100)
      : 0;

  const avgPerDay =
    dates.length > 0 ? (completedTotal / dates.length).toFixed(1) : "0.0";

  const sleepAvg =
    sleepNights > 0 ? (sleepTotalHours / sleepNights).toFixed(1) : null;

  let memeLine = "";
  if (waterTotal === 69) {
    memeLine = "Nice. 69 waters this week. 👀";
  } else if (waterTotal === 42) {
    memeLine =
      "42 waters – the answer to life, the universe, and hydration.";
  } else if (waterTotal === 420) {
    memeLine = "420 waters this week. Are you okay?? 💧😂";
  }

  return {
    summary: {
      completedTotal,
      expectedTotal,
      completionRate,
      avgPerDay,
      waterTotal,
      sleepTotalHours,
      sleepAvg,
      sleepNights,
      memeLine,
    },
    perHabit,
    perDay,
  };
}

export default function Stats() {
  const [logs] = useState(() => loadLogs());

  // 0 = this week (last 7 days); -1 = last week; -2 = week before, etc.
  const [weekOffset, setWeekOffset] = useState(0);

  const dates = useMemo(() => getWeekDates(weekOffset), [weekOffset]);

  const { summary, perHabit, perDay } = useMemo(
    () => computeWeeklyAnalytics(logs, HABITS, dates),
    [logs, dates]
  );

  // Per-habit streaks (all-time streaks, not just this week)
  const streaksByHabitId = useMemo(() => {
    const map = {};
    for (const habit of HABITS) {
      const history = getHabitHistoryForStreak(logs, habit.id);
      map[habit.id] = computeStreaks(history);
    }
    return map;
  }, [logs]);

  // "App usage" streak = days in a row where you did anything (any habit)
  const usageStreak = useMemo(() => {
    const history = {};
    for (const [date, day] of Object.entries(logs || {})) {
      let active = false;
      for (const habit of HABITS) {
        const entry = day[habit.id];
        if (
          entry &&
          (entry.completed ||
            entry.paused ||
            (typeof entry.count === "number" && entry.count > 0))
        ) {
          active = true;
          break;
        }
      }
      if (active) {
        history[date] = { completed: true, paused: false };
      }
    }
    return computeStreaks(history);
  }, [logs]);

  const startLabel = dates.length ? formatDateShort(dates[0]) : "";
  const endLabel =
    dates.length > 0 ? formatDateShort(dates[dates.length - 1]) : "";

  const hasAnyLogsInRange = dates.some((date) => logs[date]);

  function goPrevWeek() {
    setWeekOffset((prev) => prev - 1);
  }

  function goNextWeek() {
    setWeekOffset((prev) => {
      if (prev >= 0) return prev; // don't go into the future
      const next = prev + 1;
      return next > 0 ? 0 : next;
    });
  }

  const isThisWeek = weekOffset === 0;
  const isNextDisabled = isThisWeek;

  let rangeTitle = "This week";
  if (weekOffset === -1) rangeTitle = "Last week";
  else if (weekOffset < -1) rangeTitle = `${Math.abs(weekOffset)} weeks ago`;

  // Empty state with arrows still visible
  if (!hasAnyLogsInRange) {
    return (
      <>
        {/* Week navigator with arrows */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 12,
            gap: 8,
          }}
        >
          <button className="chip" onClick={goPrevWeek}>
            ◀
          </button>
          <div
            style={{
              textAlign: "center",
              flex: 1,
              display: "flex",
              flexDirection: "column",
              gap: 2,
            }}
          >
            <div className="small" style={{ opacity: 0.8 }}>
              {rangeTitle}
            </div>
            {startLabel && endLabel && (
              <div className="small" style={{ opacity: 0.6 }}>
                {startLabel} – {endLabel}
              </div>
            )}
          </div>
          <button
            className="chip"
            onClick={goNextWeek}
            disabled={isNextDisabled}
          >
            ▶
          </button>
        </div>

        <div className="center">
          No data for this range yet.
          <br />
          Log some habits on the Today tab and check back here ✨
        </div>
      </>
    );
  }

  return (
    <>
      {/* Week navigator with arrows */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
          gap: 8,
        }}
      >
        <button className="chip" onClick={goPrevWeek}>
          ◀
        </button>
        <div
          style={{
            textAlign: "center",
            flex: 1,
            display: "flex",
            flexDirection: "column",
            gap: 2,
          }}
        >
          <div className="small" style={{ opacity: 0.8 }}>
            {rangeTitle}
          </div>
          <div className="small" style={{ opacity: 0.6 }}>
            {startLabel} – {endLabel}
          </div>
        </div>
        <button
          className="chip"
          onClick={goNextWeek}
          disabled={isNextDisabled}
        >
          ▶
        </button>
      </div>

      {/* Weekly overview */}
      <div
        className="card"
        style={{
          flexDirection: "column",
          alignItems: "flex-start",
          marginBottom: 12,
        }}
      >
        <div className="name">Weekly overview</div>
        <div className="sub">
          You completed {summary.completedTotal}/{summary.expectedTotal} expected
          habits ({summary.completionRate}%)
        </div>
        <div className="small" style={{ marginTop: 6 }}>
          Avg {summary.avgPerDay} habits per day.
        </div>
        <div className="small" style={{ marginTop: 6 }}>
          App streak: {usageStreak.currentStreak} day
          {usageStreak.currentStreak === 1 ? "" : "s"} in a row · best{" "}
          {usageStreak.bestStreak}
        </div>
        {summary.memeLine && (
          <div className="small" style={{ marginTop: 8 }}>
            {summary.memeLine}
          </div>
        )}
      </div>

      {/* Activity chart */}
      <div
        className="card"
        style={{
          flexDirection: "column",
          alignItems: "flex-start",
          marginBottom: 12,
        }}
      >
        <div className="name">Selected 7 days</div>
        <div className="small" style={{ marginBottom: 8, opacity: 0.8 }}>
          Completion per day (ignoring paused habits)
        </div>
        {perDay.map((day) => {
          const ratio =
            day.expected > 0 ? day.completed / day.expected : 0;
          const pct = Math.round(ratio * 100);
          return (
            <div
              key={day.date}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 6,
              }}
            >
              <div
                className="small"
                style={{ width: 42, opacity: 0.8 }}
              >
                {formatWeekdayShort(day.date)}
              </div>
              <div
                style={{
                  flex: 1,
                  height: 6,
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.08)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${pct}%`,
                    height: "100%",
                    borderRadius: 999,
                    background: "var(--accent)",
                    transition: "width 0.2s ease-out",
                  }}
                />
              </div>
              <div
                className="small"
                style={{
                  width: 40,
                  textAlign: "right",
                  opacity: 0.8,
                }}
              >
                {pct}%
              </div>
            </div>
          );
        })}
      </div>

      {/* Water & Sleep cards */}
      <div className="list" style={{ marginBottom: 16 }}>
        <div
          className="card"
          style={{
            flexDirection: "column",
            alignItems: "flex-start",
          }}
        >
          <div className="name">💧 Water</div>
          <div className="sub">
            You logged {summary.waterTotal} glasses this week.
          </div>
          <div className="small" style={{ marginTop: 4 }}>
            Hydration game:{" "}
            {summary.waterTotal === 0
              ? "currently on hard mode."
              : summary.waterTotal < 10
              ? "a little low, but we move."
              : "solid."}
          </div>
        </div>

        <div
          className="card"
          style={{
            flexDirection: "column",
            alignItems: "flex-start",
          }}
        >
          <div className="name">😴 Sleep</div>
          {summary.sleepNights > 0 ? (
            <>
              <div className="sub">
                {summary.sleepTotalHours.toFixed(1)} total hours over{" "}
                {summary.sleepNights} night
                {summary.sleepNights === 1 ? "" : "s"}.
              </div>
              <div className="small" style={{ marginTop: 4 }}>
                Avg {summary.sleepAvg} h/night.
              </div>
            </>
          ) : (
            <div className="sub">
              No sleep logged in this range yet.
            </div>
          )}
        </div>
      </div>

      {/* Per-habit breakdown */}
      <div className="small" style={{ marginBottom: 8 }}>
        Per habit (selected 7-day range)
      </div>
      <div className="list">
        {perHabit.map((h) => {
          const rate =
            h.daysExpected > 0
              ? Math.round((h.daysCompleted / h.daysExpected) * 100)
              : 0;
          const streak = streaksByHabitId[h.id] || {
            currentStreak: 0,
            bestStreak: 0,
          };
          return (
            <div
              key={h.id}
              className="card"
              style={{
                flexDirection: "column",
                alignItems: "flex-start",
                gap: 4,
              }}
            >
              <div className="name">
                {h.name}{" "}
                <span className="small" style={{ marginLeft: 6 }}>
                  · {h.category}
                </span>
              </div>
              <div className="sub">
                {h.daysCompleted}/{h.daysExpected} days · {rate}% completion
              </div>
              <div className="small">
                🔥 {streak.currentStreak}d streak · best {streak.bestStreak}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
