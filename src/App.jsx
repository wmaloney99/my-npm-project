// src/App.jsx
import React, { useEffect, useState } from "react";
import Today from "./pages/Today";
import Stats from "./pages/Stats";
import {
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { auth } from "./firebase";

function TopBar({ screen, onLogoClick }) {
  const label = screen === "today" ? "Today" : "Stats";

  return (
    <div className="topbar">
      <button className="goblin-logo-btn" onClick={onLogoClick}>
        <img src="/goblin-tran.png" alt="Habit Goblin" />
      </button>
      <div className="name">{label}</div>
      {/* spacer so title stays centered */}
      <div style={{ width: 32 }} />
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState("today"); // "today" | "stats"
  const [user, setUser] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsub();
  }, []);

  const provider = new GoogleAuthProvider();

  async function handleSignIn() {
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      console.error("Sign-in error", err);
    }
  }

  async function handleSignOut() {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Sign-out error", err);
    }
  }

  function toggleMenu() {
    setMenuOpen((prev) => !prev);
  }

  return (
    <div className="app">
      <TopBar screen={screen} onLogoClick={toggleMenu} />

      {/* Segmented two-pill toggle */}
      <div className="nav-toggle">
        <button
          className={
            "nav-pill nav-pill-left" +
            (screen === "today" ? " nav-pill-active" : "")
          }
          onClick={() => setScreen("today")}
        >
          Today
        </button>
        <button
          className={
            "nav-pill nav-pill-right" +
            (screen === "stats" ? " nav-pill-active" : "")
          }
          onClick={() => setScreen("stats")}
        >
          Stats
        </button>
      </div>

      {screen === "today" ? <Today user={user} /> : <Stats />}

      {/* Goblin menu for sign in / sign out */}
      {menuOpen && (
        <div className="menu-backdrop" onClick={() => setMenuOpen(false)}>
          <div
            className="menu-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="name" style={{ marginBottom: 4 }}>
              Habit Goblin
            </div>

            {user ? (
              <>
                <div className="small" style={{ marginBottom: 8 }}>
                  Signed in as {user.displayName || user.email}
                </div>
                <button
                  className="chip"
                  onClick={async () => {
                    await handleSignOut();
                    setMenuOpen(false);
                  }}
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <div className="small" style={{ marginBottom: 8 }}>
                  Sign in to sync your goblin&apos;s habits across devices.
                </div>
                <button
                  className="btn"
                  onClick={async () => {
                    await handleSignIn();
                    setMenuOpen(false);
                  }}
                >
                  Sign in with Google
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
