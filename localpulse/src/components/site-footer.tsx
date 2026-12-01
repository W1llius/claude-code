import Link from "next/link";
import { Logo } from "@/components/logo";
import { localePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { legalConfig, legalDetailsComplete } from "@/config/site";

export function SiteFooter({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const p = (path: string) => localePath(locale, path);
  const cols = [
    {
      title: dict.footer.product,
      links: [
        { href: p("/features"), label: dict.nav.features },
        { href: p("/pricing"), label: dict.nav.pricing },
        { href: p("/how-it-works"), label: dict.nav.how },
        { href: p("/audit"), label: dict.nav.audit },
      ],
    },
    {
      title: dict.footer.company,
      links: [
        { href: p("/about"), label: dict.nav.about },
        { href: p("/contact"), label: dict.nav.contact },
        { href: p("/login"), label: dict.nav.login },
        { href: p("/register"), label: dict.nav.register },
      ],
    },
    {
      title: dict.footer.legal,
      links: [
        { href: p("/privacy"), label: dict.footer.privacy },
        { href: p("/terms"), label: dict.footer.terms },
        { href: p("/cookies"), label: dict.footer.cookies },
        { href: p("/subscription-policy"), label: dict.footer.subscription },
      ],
    },
  ];
  return (
    <footer className="border-t border-line bg-forest text-white">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-sm text-white/65">{dict.footer.tagline}</p>
          <p className="mt-3 text-sm font-medium text-mint">{dict.common.slogan}</p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-white/50">{c.title}</h2>
            <ul className="mt-4 space-y-2.5">
              {c.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm text-white/80 hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {legalConfig.companyName || "LocalPulse"}. {dict.footer.rights}
          </p>
          <p>
            {legalDetailsComplete()
              ? [legalConfig.companyCode && `${locale === "lt" ? "Įm. k." : "Reg. no."} ${legalConfig.companyCode}`, legalConfig.vatCode && `PVM ${legalConfig.vatCode}`, legalConfig.address]
                  .filter(Boolean)
                  .join(" · ")
              : dict.footer.legalPending}
          </p>
        </div>
      </div>
    </footer>
  );
}
