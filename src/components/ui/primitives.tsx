import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function Container({ className = "", children }: { className?: string; children: ReactNode }) {
  return <div className={`mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 ${className}`}>{children}</div>;
}

/** A section title with an optional link on the same line. */
export function SectionHeading({ id, title, action }: { id: string; title: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-2 sm:mb-12">
      <h2 id={id} className="text-title font-semibold">
        {title}
      </h2>
      {action}
    </div>
  );
}

/** A row that opens in place. The title carries the point; the detail waits behind it. */
export function Disclosure({ title, note, open, children }: { title: ReactNode; note?: ReactNode; open?: boolean; children: ReactNode }) {
  return (
    <details className="disclosure border-t border-line" open={open}>
      <summary className={`grid min-h-14 cursor-pointer grid-cols-[1fr_auto] gap-x-6 py-4 ${note ? "sm:grid-cols-[1.4fr_1fr_auto]" : ""}`}>
        <h3 className="font-medium">{title}</h3>
        {note && <span className="text-muted max-sm:order-1">{note}</span>}
        <span aria-hidden="true" className="disclosure-mark mt-1.5" />
      </summary>
      <div className="pb-8">{children}</div>
    </details>
  );
}

const buttonBase =
  "button group inline-flex min-h-12 items-center justify-center gap-2 px-6 text-base font-medium focus-visible:outline-offset-4";

const buttonVariants = {
  primary: "bg-fg text-bg hover:bg-muted",
  secondary: "border border-line-strong text-fg hover:bg-fg hover:text-bg",
  ghost: "text-fg underline-offset-4 hover:underline",
} as const;

type ButtonVariant = keyof typeof buttonVariants;

export function ButtonLink({
  href,
  variant = "primary",
  external,
  children,
  className = "",
  ...rest
}: { href: string; variant?: ButtonVariant; external?: boolean; children: ReactNode; className?: string } & Omit<ComponentProps<"a">, "href">) {
  const classes = `${buttonBase} ${buttonVariants[variant]} ${className}`;
  if (external || href.startsWith("http") || href.startsWith("mailto:") || href.endsWith(".pdf")) {
    const isHttp = href.startsWith("http");
    return (
      <a href={href} className={classes} {...(isHttp ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={classes} {...rest}>
      {children}
    </Link>
  );
}

export function buttonClasses(variant: ButtonVariant = "primary", className = "") {
  return `${buttonBase} ${buttonVariants[variant]} ${className}`;
}

export function ArrowRight({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={`arrow size-4 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M2 8h11M9 4l4 4-4 4" strokeLinecap="square" />
    </svg>
  );
}

export function ArrowUpRight({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={`arrow arrow-ne size-3.5 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M4.5 11.5l7-7M5.5 4.5h6v6" strokeLinecap="square" />
    </svg>
  );
}

export function DownloadIcon({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={`size-4 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M8 2v8.5M4.5 7.5 8 11l3.5-3.5M2.5 13.5h11" strokeLinecap="square" />
    </svg>
  );
}

export function ExternalLink({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`group inline-flex items-center gap-1.5 ${className}`}>
      <span className="link">{children}</span>
      <ArrowUpRight />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
