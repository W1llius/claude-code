import * as React from "react";
import { cn } from "@/lib/utils";

const tones = {
  neutral: "bg-surface text-forest border-line",
  mint: "bg-mint/40 text-forest border-mint",
  warn: "bg-amber-50 text-amber-800 border-amber-200",
  danger: "bg-red-50 text-red-700 border-red-200",
  dark: "bg-forest text-white border-forest",
};

export function Badge({ tone = "neutral", className, ...props }: React.HTMLAttributes<HTMLSpanElement> & { tone?: keyof typeof tones }) {
  return <span className={cn("inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium", tones[tone], className)} {...props} />;
}
