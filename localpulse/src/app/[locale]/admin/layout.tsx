import Link from "next/link";
import { Logo } from "@/components/logo";
import { AdminNav } from "@/components/admin/admin-nav";
import { LangSwitcher } from "@/components/lang-switcher";
import { resolveLocale } from "@/lib/page-locale";
import { requireAdmin } from "@/lib/auth";
import { localePath } from "@/i18n/config";

export const dynamic = "force-dynamic";

export const metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale, dict: d } = await resolveLocale(params);
  await requireAdmin(locale);
  const keys = ["", "users", "businesses", "subscriptions", "audits", "tickets", "leads", "suppression", "tasks", "reports", "logs"] as const;
  const items = keys.map((k) => ({ href: localePath(locale, `/admin${k ? `/${k}` : ""}`), label: d.admin.nav[(k || "overview") as keyof typeof d.admin.nav] }));
  return (
    <div className="min-h-dvh bg-surface">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-8">
          <div className="flex items-center gap-4">
            <Link href={localePath(locale, "/admin")}><Logo /></Link>
            <span className="rounded bg-forest px-2 py-0.5 text-xs font-medium text-mint">{d.admin.title}</span>
          </div>
          <div className="flex items-center gap-4">
            <LangSwitcher label={d.nav.language} />
            <Link href={localePath(locale, "/dashboard")} className="text-sm text-muted hover:text-forest">{d.nav.dashboard}</Link>
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-4 sm:px-8"><AdminNav items={items} /></div>
      </header>
      <main id="main" className="mx-auto max-w-7xl px-4 py-8 sm:px-8">{children}</main>
    </div>
  );
}
