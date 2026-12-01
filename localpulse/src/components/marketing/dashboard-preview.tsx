import { Star } from "lucide-react";
import { LogoMark } from "@/components/logo";

/** Static, clearly-labelled illustrative mockup of the dashboard. Not real customer data. */
export function DashboardPreview({ caption, labels }: { caption: string; labels: { avg: string; total: string; rate: string; history: string; reviews: string } }) {
  const bars = [38, 46, 44, 52, 58, 55, 63, 66, 70, 68, 74, 78];
  return (
    <figure className="relative">
      <div className="overflow-hidden rounded-xl border border-line bg-white shadow-[0_24px_60px_-30px_rgba(17,28,23,0.35)]" aria-hidden>
        <div className="flex items-center gap-2 border-b border-line bg-surface px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-line" />
          <span className="size-2.5 rounded-full bg-line" />
          <span className="size-2.5 rounded-full bg-line" />
        </div>
        <div className="grid grid-cols-[52px_1fr] sm:grid-cols-[150px_1fr]">
          <div className="border-r border-line bg-forest p-3">
            <LogoMark className="size-6" />
            <div className="mt-5 space-y-2">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className={`h-2 rounded ${i === 0 ? "bg-mint sm:w-full" : "bg-white/15 sm:w-4/5"}`} />
              ))}
            </div>
          </div>
          <div className="space-y-3 p-4">
            <div className="grid grid-cols-3 gap-2">
              {[
                { l: labels.avg, v: "4,6" },
                { l: labels.total, v: "128" },
                { l: labels.rate, v: "92 %" },
              ].map((k) => (
                <div key={k.l} className="rounded-md border border-line p-2.5">
                  <div className="truncate text-[10px] text-muted">{k.l}</div>
                  <div className="mt-1 text-lg font-semibold">{k.v}</div>
                </div>
              ))}
            </div>
            <div className="rounded-md border border-line p-3">
              <div className="text-[10px] text-muted">{labels.history}</div>
              <div className="mt-2 flex h-20 items-end gap-1">
                {bars.map((h, i) => (
                  <div key={i} className={`flex-1 rounded-sm ${i === bars.length - 1 ? "bg-forest" : "bg-mint"}`} style={{ height: `${h}%` }} />
                ))}
              </div>
            </div>
            <div className="rounded-md border border-line p-3">
              <div className="text-[10px] text-muted">{labels.reviews}</div>
              {[5, 4, 2].map((r, i) => (
                <div key={i} className="mt-2 flex items-center gap-2">
                  <div className="flex">
                    {Array.from({ length: 5 }).map((_, s) => (
                      <Star key={s} className={`size-3 ${s < r ? "fill-forest text-forest" : "text-line"}`} />
                    ))}
                  </div>
                  <div className="h-1.5 flex-1 rounded bg-surface" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-xs text-muted">{caption}</figcaption>
    </figure>
  );
}
