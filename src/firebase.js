// src/firebase.js
import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyD8SB0MGoqW_BB_GqMXixFHBrexpHOy71w",
  authDomain: "habit-tracker-e931a.firebaseapp.com",
  projectId: "habit-tracker-e931a",
  storageBucket: "habit-tracker-e931a.firebasestorage.app",
  messagingSenderId: "568743285548",
  appId: "1:568743285548:web:b0a8845700fc02fdba5289",
  measurementId: "G-LY7GV1KGW5",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
const provider = new GoogleAuthProvider();

export async function signInWithGoogle() {
  try {
    await signInWithPopup(auth, provider);
  } catch (e) {
    console.error("Google sign in error", e);
  }
}

export async function signOutUser() {
  try {
    await signOut(auth);
  } catch (e) {
    console.error("Sign out error", e);
  }
}

export const db = null;
export async function registerForPush() {
  return null;
}
