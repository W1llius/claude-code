import Link from "next/link";
import { ArrowRight, MessageSquareText, Star, QrCode, FileText, Inbox, Clock, TrendingUp, Sparkles } from "lucide-react";
import { notFound } from "next/navigation";
import { isLocale, localePath } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { buttonVariants } from "@/components/ui/button";
import { Section, SectionHeading } from "@/components/marketing/section";
import { DashboardPreview } from "@/components/marketing/dashboard-preview";
import { PricingTable } from "@/components/marketing/pricing-table";
import { QrGlyph } from "@/components/marketing/qr-glyph";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = getDictionary(locale);
  const h = d.home;
  const p = (path: string) => localePath(locale, path);
  const problemIcons = [MessageSquareText, Inbox, Clock, TrendingUp];
  const solutionIcons = [Star, Sparkles, QrCode, FileText];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line bg-surface">
        <div className="container-page grid items-center gap-14 py-16 sm:py-24 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-forest/70">
              <span className="size-1.5 rounded-full bg-forest" aria-hidden />
              {h.hero.eyebrow}
            </p>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.1] tracking-tight text-forest sm:text-5xl lg:text-[3.1rem]">„{h.hero.title}“</h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-muted">{h.hero.subtitle}</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href={p("/audit")} className={buttonVariants({ size: "lg" })}>
                {h.hero.cta}
                <ArrowRight aria-hidden />
              </Link>
              <Link href={p("/pricing")} className={buttonVariants({ size: "lg", variant: "outline" })}>
                {h.hero.secondary}
              </Link>
            </div>
            <p className="mt-8 text-sm font-medium text-forest/70">{d.common.slogan}</p>
          </div>
          <DashboardPreview
            caption={h.hero.previewCaption}
            labels={{
              avg: d.dash.overview.avgRating,
              total: d.dash.overview.totalReviews,
              rate: d.dash.overview.responseRate,
              history: d.dash.overview.ratingHistory,
              reviews: d.dash.nav.reviews,
            }}
          />
        </div>
      </section>

      {/* Problems */}
      <Section>
        <SectionHeading title={h.problems.title} subtitle={h.problems.subtitle} />
        <div className="mt-12 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {h.problems.items.map((item, i) => {
            const Icon = problemIcons[i];
            return (
              <div key={item.title} className="bg-white p-6">
                <Icon className="size-5 text-forest/70" aria-hidden />
                <h3 className="mt-4 font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{item.text}</p>
              </div>
            );
          })}
        </div>
      </Section>

      {/* Solution */}
      <Section tone="dark">
        <SectionHeading title={h.solution.title} subtitle={h.solution.subtitle} light />
        <div className="mt-12 grid gap-8 sm:grid-cols-2">
          {h.solution.items.map((item, i) => {
            const Icon = solutionIcons[i];
            return (
              <div key={item.title} className="flex gap-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-mint text-forest">
                  <Icon className="size-5" aria-hidden />
                </div>
                <div>
                  <h3 className="font-semibold text-white">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-white/70">{item.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Section>

      {/* Feature demos */}
      <Section>
        <SectionHeading title={h.demo.title} subtitle={h.demo.subtitle} />
        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          <DemoCard label={h.demo.tabs.reviews} note={h.demo.illustrative}>
            <div className="rounded-md border border-line p-4">
              <div className="flex items-center justify-between">
                <div className="flex" aria-label="4/5">
                  {Array.from({ length: 5 }).map((_, s) => (
                    <Star key={s} className={`size-4 ${s < 4 ? "fill-forest text-forest" : "text-line"}`} aria-hidden />
                  ))}
                </div>
                <span className="rounded bg-amber-50 px-2 py-0.5 text-xs text-amber-800">{d.dash.reviews.statusLabels.pending}</span>
              </div>
              <p className="mt-3 text-sm leading-6">„{h.demo.reviewSample}“</p>
            </div>
          </DemoCard>
          <DemoCard label={h.demo.tabs.ai} note={h.demo.illustrative}>
            <div className="rounded-md border border-line bg-surface p-4">
              <p className="text-sm leading-6">{h.demo.replySample}</p>
              <div className="mt-4 flex gap-2">
                <span className={buttonVariants({ size: "sm" })}>{h.demo.approve}</span>
                <span className={buttonVariants({ size: "sm", variant: "outline" })}>{h.demo.edit}</span>
              </div>
            </div>
          </DemoCard>
          <DemoCard label={h.demo.tabs.qr} note={h.demo.illustrative}>
            <div className="mx-auto flex max-w-[220px] flex-col items-center rounded-lg bg-forest p-5 text-center text-white">
              <p className="text-sm font-semibold">{h.demo.qrHeadline}</p>
              <div className="mt-3 rounded bg-white p-2">
                <QrGlyph className="size-24" />
              </div>
              <p className="mt-3 text-[11px] leading-4 text-white/70">{h.demo.qrSub}</p>
            </div>
          </DemoCard>
        </div>
      </Section>

      {/* How it works */}
      <Section tone="surface">
        <SectionHeading title={h.how.title} />
        <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {h.how.steps.map((s, i) => (
            <li key={s.title} className="rounded-lg border border-line bg-white p-6">
              <span className="text-sm font-semibold text-forest/50">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-3 font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Pricing */}
      <Section id="pricing">
        <SectionHeading title={h.pricing.title} subtitle={h.pricing.subtitle} center />
        <div className="mt-12">
          <PricingTable locale={locale} dict={d} />
        </div>
        <p className="mt-6 text-center text-xs text-muted">{d.common.vatNote}</p>
      </Section>

      {/* FAQ */}
      <Section tone="surface">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
          <SectionHeading title={h.faq.title} />
          <div className="divide-y divide-line rounded-lg border border-line bg-white">
            {h.faq.items.map((f) => (
              <details key={f.q} className="group p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span className="text-xl leading-none text-muted transition-transform group-open:rotate-45" aria-hidden>
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-6 text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </Section>

      {/* Audit CTA */}
      <Section>
        <div className="flex flex-col items-start justify-between gap-8 rounded-xl bg-forest px-8 py-12 sm:px-12 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <h2 className="text-2xl font-semibold text-white sm:text-3xl">{h.auditCta.title}</h2>
            <p className="mt-3 text-white/70">{h.auditCta.text}</p>
          </div>
          <Link href={p("/audit")} className={buttonVariants({ variant: "mint", size: "lg" })}>
            {h.auditCta.cta}
            <ArrowRight aria-hidden />
          </Link>
        </div>
      </Section>
    </>
  );
}

function DemoCard({ label, note, children }: { label: string; note: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col rounded-lg border border-line bg-white p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-semibold">{label}</h3>
        <span className="text-[11px] text-muted">{note}</span>
      </div>
      <div className="flex-1">{children}</div>
    </div>
  );
}
