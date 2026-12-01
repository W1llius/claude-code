import Link from "next/link";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/logo";
import { SidebarNav, type NavKey } from "@/components/dashboard/sidebar";
import { LangSwitcher } from "@/components/lang-switcher";
import { Badge } from "@/components/ui/badge";
import { resolveLocale } from "@/lib/page-locale";
import { requireBusiness } from "@/lib/auth";
import { localePath } from "@/i18n/config";
import { switchBusiness } from "@/actions/business";
import { PrelaunchBanner } from "@/components/prelaunch-banner";

export const dynamic = "force-dynamic";

export const metadata = { robots: { index: false, follow: false } };

export default async function DashboardLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale, dict: d } = await resolveLocale(params);
  const ctx = await requireBusiness(locale);
  const p = (path: string) => localePath(locale, `/dashboard${path}`);
  const keys: [NavKey, string][] = [
    ["overview", ""], ["reviews", "/reviews"], ["qr", "/qr"], ["assistant", "/assistant"], ["reports", "/reports"],
    ["competitors", "/competitors"], ["settings", "/settings"], ["subscription", "/subscription"], ["support", "/support"], ["account", "/account"],
  ];
  const items = keys.map(([key, path]) => ({ key, href: p(path), label: d.dash.nav[key as keyof typeof d.dash.nav] }));
  if (ctx.profile.role === "admin") items.push({ key: "admin", href: localePath(locale, "/admin"), label: d.dash.nav.admin });

  return (
    <div className="min-h-dvh bg-surface lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="bg-forest text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <div className="flex h-16 items-center justify-between px-5">
          <Link href={p("")} aria-label="LocalPulse"><Logo light /></Link>
        </div>
        <div className="px-5 pb-4">
          {ctx.businesses.length > 1 ? (
            <form action={switchBusiness} className="flex gap-2">
              <label className="sr-only" htmlFor="biz">{d.dash.switchBusiness}</label>
              <select id="biz" name="businessId" defaultValue={ctx.business.id} className="h-9 min-w-0 flex-1 rounded-md border border-white/15 bg-white/5 px-2 text-sm text-white">
                {ctx.businesses.map((b) => (
                  <option key={b.id} value={b.id} className="text-forest">{b.name}</option>
                ))}
              </select>
              <button className="rounded-md border border-white/15 px-2 text-xs text-white/80 hover:bg-white/10">OK</button>
            </form>
          ) : (
            <p className="truncate text-sm font-medium">{ctx.business.name}</p>
          )}
          <div className="mt-2 flex items-center gap-2">
            <Badge tone="mint">{d.dash.plan[ctx.tier]}</Badge>
            <span className="text-xs text-white/50">{d.dash.roles[ctx.role]}</span>
          </div>
        </div>
        <div className="lg:flex-1 lg:overflow-y-auto">
          <SidebarNav items={items} label="Dashboard" />
        </div>
        <div className="hidden items-center justify-between border-t border-white/10 px-5 py-4 lg:flex">
          <LangSwitcher label={d.nav.language} className="[&_a]:text-white/60" />
          <form action="/auth/signout" method="post">
            <input type="hidden" name="locale" value={locale} />
            <button className="flex items-center gap-2 text-sm text-white/70 hover:text-white">
              <LogOut className="size-4" aria-hidden />
              {d.auth.logout}
            </button>
          </form>
        </div>
      </aside>
      <div className="min-w-0">
        <PrelaunchBanner text={d.prelaunch.banner} />
        <div className="flex items-center justify-end gap-4 border-b border-line bg-white px-5 py-2 lg:hidden">
          <LangSwitcher label={d.nav.language} />
          <form action="/auth/signout" method="post">
            <input type="hidden" name="locale" value={locale} />
            <button className="text-sm text-muted">{d.auth.logout}</button>
          </form>
        </div>
        <main id="main" className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
          {!ctx.canEdit && <p className="mb-4 rounded-md border border-line bg-white px-4 py-2 text-sm text-muted">{d.dash.readOnly}</p>}
          {children}
        </main>
      </div>
    </div>
  );
}
