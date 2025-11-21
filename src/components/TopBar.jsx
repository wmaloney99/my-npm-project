// src/components/TopBar.jsx
import React from "react";
import { signInWithGoogle, signOutUser } from "../firebase";

export default function TopBar({ user, screen }) {
  const subtitle = screen === "stats" ? "Overview" : "Today";
  const title = screen === "stats" ? "Stats" : "Habits";

  return (
    <div className="topbar">
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 14, color: "#9aa7b2" }}>{subtitle}</div>
        <div style={{ fontWeight: 700 }}>{title}</div>
      </div>
      <div>
        {user ? (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div className="small">{user.displayName}</div>
            <button className="chip" onClick={signOutUser}>
              Sign out
            </button>
          </div>
        ) : (
          <button className="signin-btn" onClick={signInWithGoogle}>
            Sign in with Google
          </button>
        )}
      </div>
    </div>
  );
}