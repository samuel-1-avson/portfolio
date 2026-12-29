"use client";

import { useSyncExternalStore } from "react";

// One site-wide motion switch. Animation runs only when the visitor has not
// paused it here (html[data-motion="off"]) and the OS does not ask for reduced
// motion. The 3D field and the auto-playing simulations both read this.

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
const STORAGE_KEY = "motion";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(REDUCED_QUERY);
  media.addEventListener("change", onChange);
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
  return () => {
    media.removeEventListener("change", onChange);
    observer.disconnect();
  };
}

function isPaused() {
  return document.documentElement.dataset.motion === "off";
}

/** True when animation may run right now. Safe to call outside React. */
export function isMotionEnabled() {
  return !isPaused() && !window.matchMedia(REDUCED_QUERY).matches;
}

/** Re-renders when the visitor pauses motion or the OS preference changes. */
export function useMotionEnabled() {
  return useSyncExternalStore(subscribe, isMotionEnabled, () => true);
}

/** Whether the visitor has paused motion with the site control. */
export function useMotionPaused() {
  return useSyncExternalStore(subscribe, isPaused, () => false);
}

export function setMotionPaused(paused: boolean) {
  if (paused) document.documentElement.dataset.motion = "off";
  else delete document.documentElement.dataset.motion;
  try {
    localStorage.setItem(STORAGE_KEY, paused ? "off" : "on");
  } catch {
    // Storage can be unavailable; the choice still applies to this page view.
  }
}
