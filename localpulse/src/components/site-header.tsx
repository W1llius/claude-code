import Link from "next/link";
import { Menu } from "lucide-react";
import { Logo } from "@/components/logo";
import { LangSwitcher } from "@/components/lang-switcher";
import { buttonVariants } from "@/components/ui/button";
import { localePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { cn } from "@/lib/utils";

export function SiteHeader({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const p = (path: string) => localePath(locale, path);
  const links = [
    { href: p("/features"), label: dict.nav.features },
    { href: p("/how-it-works"), label: dict.nav.how },
    { href: p("/pricing"), label: dict.nav.pricing },
    { href: p("/about"), label: dict.nav.about },
    { href: p("/contact"), label: dict.nav.contact },
  ];
  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/75">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href={p("/")} aria-label="LocalPulse">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="text-sm text-forest/75 transition-colors hover:text-forest">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 lg:flex">
          <LangSwitcher label={dict.nav.language} />
          <Link href={p("/login")} className={buttonVariants({ variant: "ghost", size: "sm" })}>
            {dict.nav.login}
          </Link>
          <Link href={p("/audit")} className={buttonVariants({ size: "sm" })}>
            {dict.nav.audit}
          </Link>
        </div>
        <details className="group relative lg:hidden">
          <summary className={cn(buttonVariants({ variant: "outline", size: "icon" }), "list-none [&::-webkit-details-marker]:hidden")} aria-label={dict.nav.menu}>
            <Menu />
          </summary>
          <div className="absolute right-0 mt-2 w-64 rounded-lg border border-line bg-white p-3 shadow-lg">
            <nav aria-label="Mobile" className="flex flex-col">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="rounded px-3 py-2.5 text-sm hover:bg-surface">
                  {l.label}
                </Link>
              ))}
              <Link href={p("/audit")} className="rounded px-3 py-2.5 text-sm hover:bg-surface">
                {dict.nav.audit}
              </Link>
            </nav>
            <div className="mt-2 flex items-center justify-between border-t border-line pt-3">
              <LangSwitcher label={dict.nav.language} />
              <div className="flex gap-2">
                <Link href={p("/login")} className={buttonVariants({ variant: "outline", size: "sm" })}>
                  {dict.nav.login}
                </Link>
                <Link href={p("/register")} className={buttonVariants({ size: "sm" })}>
                  {dict.nav.register}
                </Link>
              </div>
            </div>
          </div>
        </details>
      </div>
    </header>
  );
}
