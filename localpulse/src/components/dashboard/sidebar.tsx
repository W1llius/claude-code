"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Star, QrCode, Sparkles, FileText, Swords, Building2, CreditCard, LifeBuoy, User, ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS = {
  overview: LayoutDashboard, reviews: Star, qr: QrCode, assistant: Sparkles, reports: FileText, competitors: Swords,
  settings: Building2, subscription: CreditCard, support: LifeBuoy, account: User, admin: ShieldCheck,
};
export type NavKey = keyof typeof ICONS;

export function SidebarNav({ items, label }: { items: { key: NavKey; href: string; label: string }[]; label: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:px-3 lg:pb-0">
      {items.map((item) => {
        const Icon = ICONS[item.key];
        const active = item.key === "overview" ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.key}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
              active ? "bg-white/10 text-white" : "text-white/65 hover:bg-white/5 hover:text-white",
            )}
          >
            <Icon className={cn("size-4", active && "text-mint")} aria-hidden />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
