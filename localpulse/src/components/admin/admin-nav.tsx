"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function AdminNav({ items }: { items: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto border-b border-line">
      {items.map((i, idx) => {
        const active = idx === 0 ? pathname === i.href : pathname.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={active ? "page" : undefined}
            className={cn("shrink-0 border-b-2 px-3 py-2.5 text-sm", active ? "border-forest font-medium text-forest" : "border-transparent text-muted hover:text-forest")}
          >
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
