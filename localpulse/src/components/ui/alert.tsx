import * as React from "react";
import { cn } from "@/lib/utils";
import { Info, TriangleAlert, CircleCheck } from "lucide-react";

const styles = {
  info: "border-line bg-surface text-forest",
  warn: "border-amber-200 bg-amber-50 text-amber-900",
  success: "border-mint bg-mint/25 text-forest",
  error: "border-red-200 bg-red-50 text-red-800",
};

export function Alert({ tone = "info", className, children, ...props }: React.HTMLAttributes<HTMLDivElement> & { tone?: keyof typeof styles }) {
  const Icon = tone === "success" ? CircleCheck : tone === "info" ? Info : TriangleAlert;
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex gap-3 rounded-md border px-4 py-3 text-sm", styles[tone], className)} {...props}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
