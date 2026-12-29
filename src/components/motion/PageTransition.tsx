import { ViewTransition, type ReactNode } from "react";

/**
 * Moves between pages. Opening a project slides forward, going back to the list
 * slides back, and everything else dissolves. Browsers without view transitions
 * simply change page. The CSS lives in globals.css under "Page transitions".
 */
export default function PageTransition({ children }: { children: ReactNode }) {
  const kinds = { "nav-forward": "page-forward", "nav-back": "page-back", default: "page-fade" };
  return (
    <ViewTransition enter={kinds} exit={kinds} default="none">
      <div className="page">{children}</div>
    </ViewTransition>
  );
}
