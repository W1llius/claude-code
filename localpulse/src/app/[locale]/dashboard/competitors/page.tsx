import Link from "next/link";
import { Swords } from "lucide-react";
import { resolveLocale } from "@/lib/page-locale";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, EmptyState } from "@/components/dashboard/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, Th, Td } from "@/components/ui/table";
import { buttonVariants } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { ConfirmButton } from "@/components/confirm-button";
import { ConfigForm } from "@/components/forms/config-form";
import { addCompetitor, deleteCompetitor } from "@/actions/competitors";
import { formMsgs } from "@/i18n";
import { localePath } from "@/i18n/config";
import { hasCompetitorAnalysis } from "@/lib/plans";
import { computeMetrics } from "@/lib/metrics";
import { formatDate } from "@/lib/utils";

export default async function CompetitorsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, dict: d } = await resolveLocale(params);
  const ctx = await requireBusiness(locale);
  const c = d.dash.competitors;
  if (!hasCompetitorAnalysis(ctx.tier)) {
    return (
      <>
        <PageHeader title={c.title} subtitle={c.subtitle} />
        <EmptyState
          icon={<Swords className="size-5" />}
          title={c.proOnly}
          action={<Link href={localePath(locale, "/dashboard/subscription")} className={buttonVariants()}>{c.upgrade}</Link>}
        />
      </>
    );
  }
  const supabase = await createClient();
  const [{ data: rows }, { data: own }] = await Promise.all([
    supabase.from("competitors").select("*").eq("business_id", ctx.business.id).order("observed_on", { ascending: false }),
    supabase.from("reviews").select("rating, review_date, response_status").eq("business_id", ctx.business.id),
  ]);
  const m = computeMetrics(own ?? []);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <PageHeader title={c.title} subtitle={c.subtitle} />
      <Alert className="mb-6">{c.sourceNote}</Alert>
      {ctx.canEdit && (
        <Card className="mb-6">
          <CardHeader><CardTitle>{c.add}</CardTitle></CardHeader>
          <CardContent>
            <ConfigForm
              action={addCompetitor}
              msgs={formMsgs(d)}
              submit={d.common.add}
              pending={d.common.saving}
              resetOnSuccess
              fields={[
                { name: "name", label: c.name, required: true, maxLength: 120 },
                { name: "googleProfileUrl", label: `${c.profile} (${d.common.optional})`, type: "url", maxLength: 500 },
                { name: "rating", label: c.rating, type: "number", min: 1, max: 5, step: 0.1 },
                { name: "reviewCount", label: c.reviewCount, type: "number", min: 0, step: 1 },
                { name: "observedOn", label: c.observedOn, type: "date", defaultValue: today, max: today, required: true },
                { name: "notes", label: `${d.common.notes} (${d.common.optional})`, maxLength: 1000 },
              ]}
            />
          </CardContent>
        </Card>
      )}
      <Card>
        <CardContent className="p-0">
          <Table>
            <thead>
              <tr><Th>{c.name}</Th><Th>{c.rating}</Th><Th>{c.reviewCount}</Th><Th>{c.observedOn}</Th><Th>{d.common.notes}</Th><Th /></tr>
            </thead>
            <tbody>
              <tr className="bg-mint/15">
                <Td className="font-medium">{c.you} — {ctx.business.name}</Td>
                <Td>{m.average ?? "—"}</Td>
                <Td>{m.total}</Td>
                <Td>{formatDate(today, locale)}</Td>
                <Td className="text-xs text-muted">LocalPulse</Td>
                <Td />
              </tr>
              {!rows?.length && <tr><Td colSpan={6} className="text-muted">{c.empty}</Td></tr>}
              {rows?.map((r) => (
                <tr key={r.id}>
                  <Td className="font-medium">
                    {r.google_profile_url ? <a href={r.google_profile_url} target="_blank" rel="noopener noreferrer" className="underline">{r.name}</a> : r.name}
                  </Td>
                  <Td>{r.rating ?? "—"}</Td>
                  <Td>{r.review_count ?? "—"}</Td>
                  <Td>{formatDate(r.observed_on, locale)}</Td>
                  <Td className="max-w-64 text-xs text-muted">{r.notes}</Td>
                  <Td>
                    {ctx.canEdit && (
                      <form action={deleteCompetitor}>
                        <input type="hidden" name="id" value={r.id} />
                        <ConfirmButton message={d.common.confirmDelete} variant="ghost" size="sm">{d.common.delete}</ConfirmButton>
                      </form>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
