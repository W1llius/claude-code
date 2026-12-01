import Link from "next/link";
import { Check } from "lucide-react";
import { PLANS, PLAN_ORDER } from "@/lib/plans";
import { buttonVariants } from "@/components/ui/button";
import { localePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { cn, formatCurrency } from "@/lib/utils";

export function PricingTable({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {PLAN_ORDER.map((id) => {
        const plan = PLANS[id];
        const copy = dict.pricing.plans[id];
        const featured = id === "growth";
        return (
          <div key={id} className={cn("relative flex flex-col rounded-lg border bg-white p-7", featured ? "border-forest shadow-[0_18px_40px_-28px_rgba(17,28,23,0.6)]" : "border-line")}>
            {featured && <span className="absolute -top-3 left-7 rounded bg-mint px-2 py-0.5 text-xs font-medium text-forest">{dict.pricing.popular}</span>}
            <h3 className="text-lg font-semibold">{copy.name}</h3>
            <p className="mt-1 text-sm text-muted">{copy.description}</p>
            <p className="mt-6 flex items-baseline gap-1">
              <span className="text-4xl font-semibold tracking-tight">{formatCurrency(plan.priceCents, locale).replace(/[,.]00/, "")}</span>
              <span className="text-sm text-muted">{dict.common.perMonth}</span>
            </p>
            <ul className="mt-6 flex-1 space-y-3">
              {copy.features.map((f) => (
                <li key={f} className="flex gap-2.5 text-sm">
                  <Check className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <Link href={`${localePath(locale, "/register")}?plan=${id}`} className={cn(buttonVariants({ variant: featured ? "default" : "outline" }), "mt-8 w-full")}>
              {dict.pricing.choose}
            </Link>
          </div>
        );
      })}
    </div>
  );
}
