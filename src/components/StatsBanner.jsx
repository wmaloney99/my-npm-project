// src/components/StatsBanner.jsx
import React, { useState, useEffect } from "react";

export default function StatsBanner({ summary }) {
  const [visible, setVisible] = useState(true);
  const [greeting, setGreeting] = useState("");

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) {
      setGreeting("Good morning, Goblin ☀️");
    } else if (hour >= 12 && hour < 18) {
      setGreeting("Good afternoon, Goblin 🪄");
    } else {
      setGreeting("Good night, Goblin 🌙");
    }
  }, []);

  if (!visible || !summary) return null;

  return (
    <div className="stats-banner">
      <button className="banner-close" onClick={() => setVisible(false)}>
        ×
      </button>
      <div className="banner-content">
        <div className="banner-title">{greeting}</div>
        <div className="banner-body">
          You’ve completed{" "}
          <strong>{summary.completed}/{summary.total}</strong> habits today. 💧
          Water: <strong>{summary.water}</strong> / {summary.waterGoal} · 💤{" "}
          {summary.sleepHours ? `${summary.sleepHours}h logged.` : "no sleep logged yet."}
        </div>
      </div>
    </div>
  );
}
