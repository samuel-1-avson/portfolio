import localFont from "next/font/local";

export { GeistSans } from "geist/font/sans";

// Same font as "geist/font/mono", but not preloaded: it only sets small labels, so
// its 71 KB should not be fetched ahead of the page's main text and image.
export const GeistMono = localFont({
  src: "../../node_modules/geist/dist/fonts/geist-mono/GeistMono-Variable.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
  preload: false,
  adjustFontFallback: false,
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
});
