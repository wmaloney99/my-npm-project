// src/habitsConfig.js
export const HABITS = [
  { id: "teeth", name: "Teeth", type: "check", category: "Morning", goal: 1 },
  { id: "meds", name: "Meds", type: "check", category: "Morning", goal: 1 },
  {
    id: "water",
    name: "Drink water",
    type: "repeatable",
    category: "Daily",
    goal: 3,
  },
  { id: "read", name: "Read", type: "check", category: "Night", goal: 1 },
  { id: "journal", name: "Journal", type: "check", category: "Night", goal: 1 },
  {
    id: "plan_week",
    name: "Plan week",
    type: "check",
    category: "Weekly",
    goal: 1,
  },
  {
    id: "sleep",
    name: "Sleep",
    type: "sleep",
    category: "Sleep",
    goal: 7.5,
  },
];

export default HABITS;
