import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("size-10 shrink-0", className)} aria-hidden="true">
      <rect width="48" height="48" rx="13" fill="var(--primary)" />
      <path
        d="M24 9.5 36.5 16v16L24 38.5 11.5 32V16Z"
        fill="none"
        stroke="var(--primary-foreground)"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M11.5 16 24 22.5 36.5 16"
        fill="none"
        stroke="var(--primary-foreground)"
        strokeWidth="2.6"
        strokeLinejoin="round"
        opacity=".55"
      />
      <path
        d="m18 27 4.4 4.4L31 22.5"
        fill="none"
        stroke="var(--primary-foreground)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ className, tagline = false }: { className?: string; tagline?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <div className="min-w-0 leading-tight">
        <p className="text-lg font-extrabold tracking-tight">
          Titip<span className="text-primary">In</span>
        </p>
        {tagline ? <p className="text-xs opacity-70">Paket Aman, Hati Tenang</p> : null}
      </div>
    </div>
  );
}

/** Kotak paket dengan lencana centang. Warna mengikuti `color` teks induknya. */
export function PackageIllustration({
  className,
  badge = true,
}: {
  className?: string;
  badge?: boolean;
}) {
  return (
    <svg viewBox="0 0 200 160" className={className} aria-hidden="true" fill="currentColor">
      <ellipse cx="100" cy="146" rx="62" ry="7" opacity=".12" />
      <path d="M100 88v58l-60-30V60Z" opacity=".55" />
      <path d="M100 88 160 60v56l-60 30Z" opacity=".38" />
      <path d="M100 32 160 60 100 88 40 60Z" opacity=".8" />
      <path d="M66 47.8 78 42.2 138 70.2 126 75.8Z" opacity=".5" fill="var(--background)" />
      <path d="M126 75.8 138 70.2v19l-12 5.6Z" opacity=".35" fill="var(--background)" />
      <path d="M52 92l22 11v9l-22-11Z" opacity=".25" fill="var(--background)" />
      {badge ? (
        <>
          <circle cx="152" cy="38" r="21" fill="var(--success)" stroke="var(--background)" strokeWidth="4" />
          <path
            d="m142.5 38.5 6.5 6.5 12.5-13.5"
            fill="none"
            stroke="var(--background)"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <circle cx="152" cy="38" r="19" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="5 6" opacity=".5" />
      )}
      <circle cx="30" cy="34" r="4" opacity=".25" />
      <circle cx="178" cy="96" r="3" opacity=".25" />
      <circle cx="46" cy="18" r="2.5" opacity=".2" />
    </svg>
  );
}
