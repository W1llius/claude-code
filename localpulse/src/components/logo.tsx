import { cn } from "@/lib/utils";

/** LocalPulse mark: a rising pulse line inside a square — growth + heartbeat. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden focusable="false">
      <rect width="32" height="32" rx="7" fill="#111C17" />
      <path d="M6 19h5l2.5-6 4 11 3-8.5 1.7 3.5H26" fill="none" stroke="#A4F5BC" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className={cn("text-[17px] font-semibold tracking-tight", light ? "text-white" : "text-forest")}>LocalPulse</span>
    </span>
  );
}
