"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAssistant } from "@/components/assistant/AssistantProvider";
import MotionToggle from "@/components/motion/MotionToggle";
import ScrollProgress from "@/components/motion/ScrollProgress";
import ThemeToggle from "./ThemeToggle";
import { primaryNav } from "./nav";

function isActive(pathname: string, href: string) {
  if (href.startsWith("#")) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function SiteHeader() {
  const pathname = usePathname();
  const assistant = useAssistant();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPath, setMenuPath] = useState(pathname);
  const menuButton = useRef<HTMLButtonElement>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);

  // Close the mobile menu after navigation (state derived from the path, no effect needed).
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setMenuOpen(false);
  }

  useEffect(() => {
    if (!menuOpen) return;
    firstLink.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-line bg-[var(--header-bg)] backdrop-blur-md supports-[not(backdrop-filter:blur(1px))]:bg-bg">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
        <Link href="/" className="group inline-flex min-h-11 min-w-0 items-center gap-2 whitespace-nowrap font-semibold tracking-tight" aria-label="Samuel Avornyoh — home">
          <span className="truncate text-sm sm:text-[1.05rem]">Samuel Avornyoh</span>
        </Link>

        <nav aria-label="Primary" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {primaryNav.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className="relative inline-flex min-h-11 items-center px-3 text-[0.95rem] text-muted transition-colors hover:text-fg aria-[current=page]:text-fg"
                  >
                    {item.label}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-3 bottom-2 h-px origin-left bg-fg transition-transform duration-300 ${active ? "scale-x-100" : "scale-x-0"}`}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => assistant.open()}
            className="header-action inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap border border-line-strong px-2.5 text-sm font-medium transition-colors hover:bg-fg hover:text-bg sm:px-3.5"
            aria-haspopup="dialog"
            aria-keyshortcuts="Control+K Meta+K"
            title="Ask the portfolio assistant (Ctrl/⌘ K)"
          >
            <span aria-hidden="true" className="inline-block size-1.5 bg-current" />
            Ask AI
          </button>
          <span className="hidden sm:inline-flex">
            <MotionToggle />
          </span>
          <ThemeToggle />
          <button
            ref={menuButton}
            type="button"
            className="mobile-menu-toggle inline-flex size-11 items-center justify-center md:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="sr-only">{menuOpen ? "Close menu" : "Open menu"}</span>
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.5">
              {menuOpen ? <path d="M5 5l10 10M15 5 5 15" /> : <path d="M3 7h14M3 13h14" />}
            </svg>
          </button>
        </div>
      </div>

      <ScrollProgress />
      <nav id="mobile-menu" aria-label="Primary" inert={!menuOpen} data-open={menuOpen} className="mobile-menu absolute inset-x-0 top-full border-b border-line bg-bg md:hidden">
        <div className="min-h-0 max-h-[calc(100dvh-4rem)] overflow-y-auto">
          <ul className="mx-auto flex max-w-6xl flex-col px-4 py-2 sm:px-6">
            {primaryNav.map((item, index) => (
              <li key={item.href} className="border-b border-line last:border-b-0">
                <Link
                  ref={index === 0 ? firstLink : undefined}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={isActive(pathname, item.href) ? "page" : undefined}
                  className="flex min-h-12 items-center justify-between text-lg aria-[current=page]:font-semibold"
                >
                  {item.label}
                  <span aria-hidden="true" className="font-mono text-xs text-subtle">0{index + 1}</span>
                </Link>
              </li>
            ))}
            <li className="flex min-h-12 items-center justify-between border-t border-line sm:hidden">
              <span className="text-lg">Animations</span>
              <MotionToggle />
            </li>
          </ul>
        </div>
      </nav>
      <noscript>
        <nav aria-label="Primary" className="border-t border-line px-4 py-2 md:hidden">
          <ul className="flex flex-wrap justify-between gap-2 text-sm">
            {primaryNav.map((item) => <li key={item.href}><a className="inline-flex min-h-11 items-center" href={item.href}>{item.label}</a></li>)}
          </ul>
        </nav>
      </noscript>
    </header>
  );
}
