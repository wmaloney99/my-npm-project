// src/pages/Today.jsx
import React, { useEffect, useMemo, useState } from "react";
import HabitCard from "../components/HabitCard";
import StatsBanner from "../components/StatsBanner";
import SleepModal from "../components/SleepModal";
import { todayISO } from "../utils/time";
import {
  loadLogs,
  saveLogs,
  toggleCheckHabit,
  incrementCount,
  setSleepEntry,
  getHabitHistoryForStreak,
} from "../logs";
import { computeStreaks } from "../hooks/useStreaks";
import { HABITS } from "../habitsConfig";

const SECTIONS = [
  { id: "Morning", title: "Morning", subtitle: "Start strong" },
  { id: "Daily", title: "Daily", subtitle: "Keep the momentum" },
  { id: "Night", title: "Night", subtitle: "Wind down" },
  { id: "Sleep", title: "Sleep", subtitle: "Recover" },
  { id: "Weekly", title: "Weekly", subtitle: "Reset & upkeep" },
];

// helper: shift an ISO date string by N days
function shiftISODate(iso, deltaDays) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d + deltaDays);
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function formatDateShort(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export default function Today({ user }) {
  const [logs, setLogs] = useState(() => loadLogs());
  const [bannerOpen, setBannerOpen] = useState(true);
  const [sleepOpen, setSleepOpen] = useState(false);

  const today = todayISO();
  const [selectedDate, setSelectedDate] = useState(today);

  const dayLogs = logs[selectedDate] || {};

  // Persist logs whenever they change.
  useEffect(() => {
    saveLogs(logs);
  }, [logs]);

  // Handlers -----------------------------------------------------

  function handleToggleCheck(habit) {
    setLogs((prev) => toggleCheckHabit(prev, selectedDate, habit.id));
  }

  function handleIncrement(habit) {
    setLogs((prev) =>
      incrementCount(prev, selectedDate, habit.id, habit.goal ?? 1, 1)
    );
  }

  function handleSaveSleep({ hours, bedTime, wakeTime }) {
    setLogs((prev) =>
      setSleepEntry(prev, selectedDate, "sleep", hours, { bedTime, wakeTime })
    );
  }

  function goToPreviousDay() {
    setSelectedDate((prev) => shiftISODate(prev, -1));
  }

  function goToNextDay() {
    setSelectedDate((prev) => {
      // Don't go into the future beyond today
      if (prev === today) return prev;
      const next = shiftISODate(prev, 1);
      return next > today ? today : next;
    });
  }

  // Derived data -------------------------------------------------

  const streaksByHabitId = useMemo(() => {
    const map = {};
    for (const habit of HABITS) {
      const history = getHabitHistoryForStreak(logs, habit.id);
      map[habit.id] = computeStreaks(history);
    }
    return map;
  }, [logs]);

  const summary = useMemo(() => {
    let totalHabits = 0;
    let completedToday = 0;

    for (const habit of HABITS) {
      const entry = dayLogs[habit.id];
      totalHabits += 1;
      if (entry && entry.completed) completedToday += 1;
    }

    const completionRatio =
      totalHabits > 0 ? completedToday / totalHabits : 0;

    const waterHabit = HABITS.find((h) => h.id === "water");
    const waterLog = waterHabit ? dayLogs[waterHabit.id] : null;
    const sleepLog = dayLogs["sleep"];

    const [ty, tm, td] = today.split("-").map(Number);
    const [sy, sm, sd] = selectedDate.split("-").map(Number);
    const todayDate = new Date(ty, tm - 1, td);
    const selected = new Date(sy, sm - 1, sd);
    const diffDays = Math.round(
      (selected - todayDate) / (1000 * 60 * 60 * 24)
    );

    let dayWord = "on this day";
    if (diffDays === 0) dayWord = "today";
    else if (diffDays === -1) dayWord = "yesterday";

    const pieces = [];
    pieces.push(
      `You've completed ${completedToday}/${totalHabits || HABITS.length} habits ${dayWord}.`
    );
    if (waterHabit) {
      const waterCount = waterLog?.count || 0;
      pieces.push(`💧 Water: ${waterCount}/${waterHabit.goal} logged.`);
    }
    if (sleepLog && (sleepLog.quantity || sleepLog.count)) {
      const hours = sleepLog.quantity ?? sleepLog.count;
      pieces.push(`😴 Sleep: ${hours.toFixed(1)} hours logged.`);
    }

    return {
      headline: pieces.join(" "),
      completedToday,
      totalHabits,
      completionRatio,
    };
  }, [dayLogs, today, selectedDate]);

  // Group habits by section/category
  const habitsBySection = useMemo(() => {
    const map = {};
    for (const sec of SECTIONS) {
      map[sec.id] = [];
    }
    for (const habit of HABITS) {
      if (!map[habit.category]) map[habit.category] = [];
      map[habit.category].push(habit);
    }
    return map;
  }, []);

  // Section-level streaks: days in a row where ALL habits in that section were completed
  const sectionStreaks = useMemo(() => {
    const histories = {};
    for (const sec of SECTIONS) {
      histories[sec.id] = {};
    }

    const dateKeys = Object.keys(logs || {});
    for (const date of dateKeys) {
      const day = logs[date] || {};
      for (const sec of SECTIONS) {
        const habits = HABITS.filter((h) => h.category === sec.id);
        if (!habits.length) continue;

        let anyLogged = false;
        let allDone = true;

        for (const habit of habits) {
          const entry = day[habit.id];
          if (entry) {
            anyLogged = true;
            if (!entry.completed && !entry.paused) {
              allDone = false;
            }
          } else {
            // If there's no entry at all for this habit that day, treat as not done.
            allDone = false;
          }
        }

        if (!anyLogged) {
          // If literally nothing in this section was touched that day, skip it.
          continue;
        }

        histories[sec.id][date] = {
          completed: allDone,
          paused: false,
        };
      }
    }

    const result = {};
    for (const sec of SECTIONS) {
      result[sec.id] = computeStreaks(histories[sec.id]);
    }
    return result;
  }, [logs]);

  const completionPercent = Math.round((summary.completionRatio || 0) * 100);

  const isToday = selectedDate === today;
  const dayLabel = isToday ? "Today" : formatDateShort(selectedDate);
  const isNextDisabled = isToday;

  // Find the most recent sleep entry before (or on) selectedDate to prefill
  const lastSleep = useMemo(() => {
    const dateKeys = Object.keys(logs || {});
    // Only consider dates <= selectedDate, then pick the newest one
    const candidates = dateKeys
      .filter((d) => d <= selectedDate)
      .sort(); // ISO strings sort correctly chronologically

    for (let i = candidates.length - 1; i >= 0; i--) {
      const date = candidates[i];
      const entry = logs[date]?.sleep;
      if (entry && (entry.bedTime || entry.wakeTime)) {
        return entry;
      }
    }
    return null;
  }, [logs, selectedDate]);

  // Render -------------------------------------------------------

  return (
    <>
      {bannerOpen && (
        <StatsBanner
          open={bannerOpen}
          onClose={() => setBannerOpen(false)}
          summary={summary}
        />
      )}

      {/* Day navigator with arrows */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 8,
          gap: 8,
        }}
      >
        <button className="chip" onClick={goToPreviousDay}>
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
            {isToday ? "Today" : dayLabel}
          </div>
          {!isToday && (
            <div className="small" style={{ opacity: 0.6 }}>
              {selectedDate}
            </div>
          )}
        </div>
        <button
          className="chip"
          onClick={goToNextDay}
          disabled={isNextDisabled}
        >
          ▶
        </button>
      </div>

      {/* Day completion bar */}
      <div
        style={{
          marginBottom: 16,
          padding: 12,
          borderRadius: 16,
          background: "rgba(0, 0, 0, 0.35)",
          border: "1px solid rgba(255, 255, 255, 0.04)",
        }}
      >
        <div
          className="small"
          style={{ display: "flex", justifyContent: "space-between" }}
        >
          <span>{dayLabel}</span>
          <span>
            {summary.completedToday}/{summary.totalHabits || HABITS.length}{" "}
            habits · {completionPercent}%
          </span>
        </div>
        <div
          style={{
            marginTop: 6,
            width: "100%",
            height: 6,
            borderRadius: 999,
            background: "rgba(255, 255, 255, 0.08)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${completionPercent}%`,
              height: "100%",
              borderRadius: 999,
              background: "var(--accent)",
              transition: "width 0.25s ease-out",
            }}
          />
        </div>
      </div>

      {/* Sections stacked vertically */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {SECTIONS.map((section) => {
          const habits = habitsBySection[section.id] || [];
          if (!habits.length) return null;

          const allDoneForSection =
            habits.length > 0 &&
            habits.every((habit) => {
              const entry = dayLogs[habit.id];
              return entry && entry.completed;
            });

          const sectionStreak = sectionStreaks[section.id] || {
            currentStreak: 0,
            bestStreak: 0,
          };

          return (
            <section key={section.id}>
              <div
                style={{
                  marginBottom: 6,
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div className="name">{section.title}</div>
                <div className="small" style={{ opacity: 0.7 }}>
                  {section.subtitle}
                  {allDoneForSection &&
                    ` · All done 🎉 · ${sectionStreak.currentStreak}d section streak`}
                </div>
              </div>
              <div className="list">
                {habits.map((habit) => (
                  <HabitCard
                    key={habit.id}
                    habit={habit}
                    todayLog={dayLogs[habit.id]}
                    streak={streaksByHabitId[habit.id]}
                    onToggleCheck={
                      habit.type === "check"
                        ? () => handleToggleCheck(habit)
                        : undefined
                    }
                    onIncrement={
                      habit.type === "repeatable"
                        ? () => handleIncrement(habit)
                        : undefined
                    }
                    onOpenSleep={
                      habit.type === "sleep"
                        ? () => setSleepOpen(true)
                        : undefined
                    }
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {sleepOpen && (
        <SleepModal
          onSave={handleSaveSleep}
          onClose={() => setSleepOpen(false)}
          lastSleep={lastSleep}
        />
      )}
    </>
  );
}
