// src/components/HabitCard.jsx
import React from "react";

export default function HabitCard({
  habit,
  todayLog,
  streak,
  onToggleCheck,
  onIncrement,
  onOpenSleep,
}) {
  const isCompleted = !!todayLog?.completed;
  const count = todayLog?.count || 0;

  const goal = habit.goal ?? 1;
  const progressRaw = goal > 0 ? count / goal : 0;
  const progressClamped = Math.min(progressRaw, 1);

  const currentStreak = streak?.currentStreak || 0;
  const bestStreak = streak?.bestStreak || 0;

  let secondaryStreakText = "No streak yet – first log starts it.";
  if (currentStreak > 0 || bestStreak > 0) {
    secondaryStreakText = `🔥 ${currentStreak}d streak · best ${bestStreak}`;
  }

  const cardClassName = isCompleted ? "card done" : "card";
  const isCheck = habit.type === "check";

  function renderPrimaryAction() {
    // Check-type habits: whole card is tappable, no button
    if (habit.type === "check") return null;

    if (habit.type === "repeatable") {
      return (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: 4,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <button
              className="chip"
              onClick={onIncrement}
              style={{ minWidth: 44, textAlign: "center" }}
            >
              +1
            </button>
            <div className="small">
              {count}/{goal} {count >= goal && <span>🎯</span>}
            </div>
          </div>
          <div
            style={{
              width: 72,
              height: 4,
              borderRadius: 999,
              background: "rgba(255,255,255,0.12)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${progressClamped * 100}%`,
                height: "100%",
                borderRadius: 999,
                background: "var(--accent)",
                transition: "width 0.2s ease-out",
              }}
            />
          </div>
        </div>
      );
    }

    if (habit.type === "sleep") {
      const hours = todayLog?.quantity ?? todayLog?.count;
      return (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: 4,
          }}
        >
          <div className="small">
            {hours ? `${hours.toFixed(1)} h logged` : "Not logged yet"}
          </div>
          <button className="btn" onClick={onOpenSleep}>
            {hours ? "Edit" : "Log"}
          </button>
        </div>
      );
    }

    return null;
  }

  // Compact style when habit is completed
  const compactStyle = isCompleted
    ? {
        padding: "8px 10px",
        minHeight: "auto",
        alignItems: "center",
      }
    : undefined;

  const baseStyle = compactStyle || {};
  const interactiveStyle = isCheck ? { cursor: "pointer" } : {};
  const combinedStyle = { ...baseStyle, ...interactiveStyle };

  function handleCardClick() {
    if (isCheck && onToggleCheck) {
      onToggleCheck();
    }
  }

  return (
    <div
      className={cardClassName}
      style={combinedStyle}
      onClick={handleCardClick}
    >
      <div className="meta">
        <div className="name">
          {habit.name}
          {currentStreak > 0 && (
            <span
              className="small"
              style={{
                marginLeft: 6,
                fontSize: 11,
                opacity: 0.9,
              }}
            >
              🔥 {currentStreak}
            </span>
          )}
        </div>
        {/* Only show long streak text when not completed (full-height mode) */}
        {!isCompleted && (
          <div className="small" style={{ marginTop: 2 }}>
            {secondaryStreakText}
          </div>
        )}
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 6,
          alignItems: "flex-end",
        }}
      >
        {renderPrimaryAction()}
      </div>
    </div>
  );
}
