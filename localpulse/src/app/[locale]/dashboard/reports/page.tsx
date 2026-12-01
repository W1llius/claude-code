import { FileText, Download } from "lucide-react";
import { resolveLocale } from "@/lib/page-locale";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, EmptyState } from "@/components/dashboard/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { ConfirmButton } from "@/components/confirm-button";
import { SimpleActionForm } from "@/components/forms/simple-forms";
import { generateReport, deleteReport } from "@/actions/reports";
import { formMsgs } from "@/i18n";
import { formatDate } from "@/lib/utils";
import type { ReportData } from "@/lib/report";

export default async function ReportsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, dict: d } = await resolveLocale(params);
  const ctx = await requireBusiness(locale);
  const r = d.dash.reports;
  const supabase = await createClient();
  const { data: reports } = await supabase
    .from("reports")
    .select("id, kind, period_start, period_end, created_at, data")
    .eq("business_id", ctx.business.id)
    .order("period_end", { ascending: false })
    .order("created_at", { ascending: false });

  return (
    <>
      <PageHeader title={r.title} subtitle={r.subtitle} />
      {ctx.canEdit && (
        <Card className="mb-6">
          <CardHeader><CardTitle>{r.generate}</CardTitle></CardHeader>
          <CardContent>
            <SimpleActionForm action={generateReport} msgs={formMsgs(d)} submit={r.generate} pending={d.common.saving}>
              <div className="min-w-56">
                <Label htmlFor="period">{r.period}</Label>
                <Select id="period" name="period" defaultValue="previous">
                  <option value="previous">{r.periodPrev}</option>
                  <option value="current">{r.periodCurrent}</option>
                </Select>
              </div>
            </SimpleActionForm>
          </CardContent>
        </Card>
      )}
      {!reports?.length ? (
        <EmptyState icon={<FileText className="size-5" />} title={r.empty} />
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line bg-white">
          {reports.map((rep) => {
            const data = rep.data as ReportData;
            return (
              <li key={rep.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium">
                    {formatDate(rep.period_start, locale)} – {formatDate(rep.period_end, locale)}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    <Badge tone={rep.kind === "manual" ? "mint" : "neutral"} className="mr-2">{r.kind[rep.kind as "generated"]}</Badge>
                    {r.created}: {formatDate(rep.created_at, locale)} · {d.dash.report.reviewsInPeriod}: {data?.actual?.reviewsInPeriod ?? 0}
                  </p>
                </div>
                <div className="flex gap-2">
                  <a href={`/api/reports/${rep.id}/pdf?lang=${locale}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                    <Download aria-hidden /> {r.download}
                  </a>
                  {ctx.canEdit && rep.kind === "generated" && (
                    <form action={deleteReport}>
                      <input type="hidden" name="id" value={rep.id} />
                      <ConfirmButton message={d.common.confirmDelete} variant="ghost" size="sm">{d.common.delete}</ConfirmButton>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
