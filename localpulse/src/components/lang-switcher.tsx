"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { splitLocale, localePath } from "@/i18n/config";
import { cn } from "@/lib/utils";

export function LangSwitcher({ label, className }: { label: string; className?: string }) {
  const pathname = usePathname() || "/";
  const { locale, path } = splitLocale(pathname);
  return (
    <nav aria-label={label} className={cn("flex items-center gap-1 text-xs font-medium", className)}>
      {(["lt", "en"] as const).map((l) => (
        <Link
          key={l}
          href={localePath(l, path)}
          hrefLang={l}
          aria-current={l === locale ? "true" : undefined}
          className={cn("rounded px-1.5 py-1 uppercase", l === locale ? "bg-forest text-white" : "text-muted hover:text-forest")}
        >
          {l}
        </Link>
      ))}
    </nav>
  );
}
