"use client";

import { useRef, useSyncExternalStore, type MouseEvent } from "react";
import { isMotionEnabled } from "@/components/motion/motion";

type Theme = "light" | "dark";

function readTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

/** Light-first theme switch. The choice is stored per browser; the default is light. */
export default function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useSyncExternalStore<Theme>(subscribe, readTheme, () => "light");
  const transition = useRef<ViewTransition | null>(null);
  const next: Theme = theme === "dark" ? "light" : "dark";

  const toggle = (event: MouseEvent<HTMLButtonElement>) => {
    const root = document.documentElement;
    const apply = () => {
      if (next === "dark") root.dataset.theme = "dark";
      else delete root.dataset.theme;
      try {
        localStorage.setItem("theme", next);
      } catch {
        // Storage can be unavailable; the theme still applies for this page view.
      }
    };

    if (!document.startViewTransition || !isMotionEnabled()) {
      apply();
      return;
    }
    if (transition.current) return;

    const bounds = event.currentTarget.getBoundingClientRect();
    const x = bounds.x + bounds.width / 2;
    const y = bounds.y + bounds.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    root.style.setProperty("--theme-origin", `${x}px ${y}px`);
    root.style.setProperty("--theme-radius", `${radius}px`);
    root.classList.add("theme-wiping");
    const wipe = document.startViewTransition(apply);
    transition.current = wipe;
    void wipe.ready.catch(() => { /* The browser can skip the visual transition. */ });
    const finish = () => {
      transition.current = null;
      root.classList.remove("theme-wiping");
      root.style.removeProperty("--theme-origin");
      root.style.removeProperty("--theme-radius");
    };
    void wipe.finished.then(finish, finish);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={theme === "dark"}
      aria-label="Dark theme"
      title={`Switch to ${next} theme`}
      className={`theme-toggle inline-flex size-11 shrink-0 items-center justify-center text-fg transition-opacity hover:opacity-60 ${className}`}
    >
      <svg aria-hidden="true" viewBox="0 0 20 20" className="size-[1.1rem]" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="10" cy="10" r="7.25" />
        <path d="M10 2.75a7.25 7.25 0 0 1 0 14.5Z" fill="currentColor" />
      </svg>
    </button>
  );
}
