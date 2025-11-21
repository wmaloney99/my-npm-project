// src/components/SleepModal.jsx
import React, { useState } from "react";

function calculateHours(bed, wake) {
  if (!bed || !wake) return 0;
  const [bH, bM] = bed.split(":").map(Number);
  const [wH, wM] = wake.split(":").map(Number);

  const bedMinutes = bH * 60 + bM;
  const wakeMinutes = wH * 60 + wM;

  // handle overnight (e.g., 23:00 → 07:30)
  let diff = wakeMinutes - bedMinutes;
  if (diff <= 0) diff += 24 * 60;

  return diff / 60;
}

export default function SleepModal({ onSave, onClose, lastSleep }) {
  const initialBed = lastSleep?.bedTime || "";
  const initialWake = lastSleep?.wakeTime || "";
  const initialHours =
    initialBed && initialWake ? calculateHours(initialBed, initialWake) : null;

  const [bedTime, setBedTime] = useState(initialBed);
  const [wakeTime, setWakeTime] = useState(initialWake);
  const [hours, setHours] = useState(initialHours);

  function updateHours(nextBed, nextWake) {
    if (!nextBed || !nextWake) {
      setHours(null);
      return;
    }
    const h = calculateHours(nextBed, nextWake);
    setHours(h);
  }

  function handleBedChange(e) {
    const value = e.target.value;
    setBedTime(value);
    updateHours(value, wakeTime);
  }

  function handleWakeChange(e) {
    const value = e.target.value;
    setWakeTime(value);
    updateHours(bedTime, value);
  }

  function handleSave() {
    const h = calculateHours(bedTime, wakeTime);
    onSave({ hours: h, bedTime, wakeTime });
    onClose();
  }

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h2 style={{ marginBottom: 8 }}>Log your sleep</h2>
        {lastSleep && (
          <div className="small" style={{ marginBottom: 8, opacity: 0.75 }}>
            Prefilled from your last sleep entry — tweak if needed.
          </div>
        )}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <label
            className="small"
            style={{ display: "flex", flexDirection: "column", gap: 4 }}
          >
            Bed time
            <input
              type="time"
              step="60" // minutes only
              value={bedTime}
              onChange={handleBedChange}
              className="modal-input"
            />
          </label>
          <label
            className="small"
            style={{ display: "flex", flexDirection: "column", gap: 4 }}
          >
            Wake time
            <input
              type="time"
              step="60" // minutes only
              value={wakeTime}
              onChange={handleWakeChange}
              className="modal-input"
            />
          </label>

          {hours !== null && (
            <div className="small" style={{ marginTop: 4 }}>
              Slept for {hours.toFixed(1)} hours
            </div>
          )}
        </div>

        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button className="chip" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn"
            onClick={handleSave}
            disabled={!bedTime || !wakeTime}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
