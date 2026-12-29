// Remounts on segment navigation without replacing the site header and its controls.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
