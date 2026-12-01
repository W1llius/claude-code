import { resolveLocale } from "@/lib/page-locale";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, Th, Td } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { ConfigForm } from "@/components/forms/config-form";
import { createManualReport } from "@/actions/admin";
import { formMsgs } from "@/i18n";
import { formatDate } from "@/lib/utils";
import { previousMonthPeriod } from "@/lib/report";

export default async function AdminReports({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, dict: d } = await resolveLocale(params);
  await requireAdmin(locale);
  const supabase = await createClient();
  const [{ data: businesses }, { data: reports }] = await Promise.all([
    supabase.from("businesses").select("id, name").order("name"),
    supabase.from("reports").select("id, kind, period_start, period_end, created_at, businesses(name)").order("created_at", { ascending: false }).limit(200),
  ]);
  const r = d.admin.reports;
  const prev = previousMonthPeriod();
  return (
    <>
      <PageHeader title={d.admin.nav.reports} subtitle={r.text} />
      <Card className="mb-6">
        <CardHeader><CardTitle>{r.create}</CardTitle></CardHeader>
        <CardContent>
          <ConfigForm action={createManualReport} msgs={formMsgs(d)} submit={r.create} pending={d.common.saving}
            fields={[
              { name: "businessId", label: d.admin.business, type: "select", required: true, options: (businesses ?? []).map((b) => ({ value: b.id, label: b.name })), span: 2 },
              { name: "periodStart", label: r.start, type: "date", required: true, defaultValue: prev.start },
              { name: "periodEnd", label: r.end, type: "date", required: true, defaultValue: prev.end },
              { name: "recommendations", label: r.recommendations, type: "textarea", maxLength: 5000, rows: 4 },
              { name: "notes", label: d.common.notes, type: "textarea", maxLength: 5000, rows: 4 },
            ]} />
        </CardContent>
      </Card>
      <Card>
        <Table>
          <thead><tr><Th>{d.admin.business}</Th><Th>{d.dash.reports.period}</Th><Th>{d.common.status}</Th><Th>{d.admin.created}</Th><Th /></tr></thead>
          <tbody>
            {!reports?.length && <tr><Td colSpan={5} className="text-muted">{d.admin.noRows}</Td></tr>}
            {reports?.map((rep: any) => (
              <tr key={rep.id}>
                <Td className="font-medium">{rep.businesses?.name}</Td>
                <Td>{formatDate(rep.period_start, locale)} – {formatDate(rep.period_end, locale)}</Td>
                <Td><Badge tone={rep.kind === "manual" ? "mint" : "neutral"}>{d.dash.reports.kind[rep.kind as "manual"]}</Badge></Td>
                <Td>{formatDate(rep.created_at, locale)}</Td>
                <Td><a className={buttonVariants({ variant: "outline", size: "sm" })} href={`/api/reports/${rep.id}/pdf?lang=${locale}`}>PDF</a></Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
