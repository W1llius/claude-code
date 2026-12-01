import Link from "next/link";
import { resolveLocale } from "@/lib/page-locale";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, Th, Td } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { ConfirmButton } from "@/components/confirm-button";
import { ConfigForm, type FieldDef } from "@/components/forms/config-form";
import { saveLead, deleteLead } from "@/actions/admin";
import { formMsgs, type Dictionary } from "@/i18n";
import { localePath } from "@/i18n/config";
import { formatDate, cn } from "@/lib/utils";
import { LEAD_OUTREACH } from "@/lib/validation";

function leadFields(d: Dictionary, lead?: any): FieldDef[] {
  const l = d.admin.leads;
  return [
    ...(lead ? [{ name: "id", label: "", type: "hidden" as const, defaultValue: lead.id }] : []),
    { name: "businessName", label: l.businessName, required: true, maxLength: 120, defaultValue: lead?.business_name },
    { name: "city", label: d.common.city, maxLength: 80, defaultValue: lead?.city },
    { name: "industry", label: l.industry, maxLength: 80, defaultValue: lead?.industry },
    { name: "publicEmail", label: l.publicEmail, type: "email", defaultValue: lead?.public_email },
    { name: "website", label: d.common.website, type: "url", defaultValue: lead?.website },
    { name: "sourceUrl", label: l.sourceUrl, type: "url", defaultValue: lead?.source_url },
    { name: "legalEntityStatus", label: l.legal, type: "select", defaultValue: lead?.legal_entity_status ?? "unverified", options: Object.entries(l.legalStatuses).map(([value, label]) => ({ value, label })) },
    { name: "outreachStatus", label: l.outreach, type: "select", defaultValue: lead?.outreach_status ?? "not_contacted", options: Object.entries(l.outreachStatuses).map(([value, label]) => ({ value, label })) },
    { name: "followUpDate", label: l.followUp, type: "date", defaultValue: lead?.follow_up_date },
    { name: "optedOut", label: l.optedOut, type: "checkbox", defaultValue: lead?.opted_out ?? false },
    { name: "notes", label: d.common.notes, type: "textarea", maxLength: 5000, rows: 3, defaultValue: lead?.notes },
  ];
}

export default async function AdminLeads({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ status?: string }> }) {
  const { locale, dict: d } = await resolveLocale(params);
  await requireAdmin(locale);
  const { status } = await searchParams;
  const l = d.admin.leads;
  const supabase = await createClient();
  let q = supabase.from("sales_leads").select("*").order("follow_up_date", { ascending: true, nullsFirst: false }).order("created_at", { ascending: false }).limit(500);
  if (status && (LEAD_OUTREACH as readonly string[]).includes(status)) q = q.eq("outreach_status", status);
  const [{ data: leads }, { data: suppressed }] = await Promise.all([q, supabase.from("outreach_suppression").select("email")]);
  const blocked = new Set((suppressed ?? []).map((s) => s.email));
  const msgs = formMsgs(d);
  const base = localePath(locale, "/admin/leads");
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <PageHeader title={d.admin.nav.leads} />
      <Alert tone="warn" className="mb-6">{l.noMassEmail}</Alert>
      <Card className="mb-6">
        <CardHeader><CardTitle>{l.add}</CardTitle></CardHeader>
        <CardContent>
          <ConfigForm action={saveLead} msgs={msgs} submit={l.add} pending={d.common.saving} resetOnSuccess fields={leadFields(d)} />
        </CardContent>
      </Card>
      <div className="mb-3 flex flex-wrap gap-2">
        <Link href={base} className={buttonVariants({ variant: status ? "outline" : "default", size: "sm" })}>{l.filterAll}</Link>
        {LEAD_OUTREACH.map((s) => (
          <Link key={s} href={`${base}?status=${s}`} className={buttonVariants({ variant: status === s ? "default" : "outline", size: "sm" })}>{l.outreachStatuses[s]}</Link>
        ))}
      </div>
      <Card>
        <Table>
          <thead><tr><Th>{l.businessName}</Th><Th>{l.industry}</Th><Th>{l.publicEmail}</Th><Th>{l.legal}</Th><Th>{l.outreach}</Th><Th>{l.followUp}</Th><Th>{d.common.actions}</Th></tr></thead>
          <tbody>
            {!leads?.length && <tr><Td colSpan={7} className="text-muted">{d.admin.noRows}</Td></tr>}
            {leads?.map((lead) => {
              const noContact = lead.opted_out || (lead.public_email && blocked.has(lead.public_email));
              const overdue = lead.follow_up_date && lead.follow_up_date <= today && !noContact;
              return (
                <tr key={lead.id}>
                  <Td className="font-medium">
                    {lead.business_name}
                    <div className="text-xs font-normal text-muted">{[lead.city, lead.website].filter(Boolean).join(" · ")}</div>
                    {lead.source_url && <a href={lead.source_url} target="_blank" rel="noopener noreferrer" className="text-xs font-normal underline">{d.common.source}</a>}
                  </Td>
                  <Td>{lead.industry ?? "—"}</Td>
                  <Td className="text-xs">{lead.public_email ?? "—"} {noContact && <Badge tone="danger" className="ml-1">{l.optedOut}</Badge>}</Td>
                  <Td><Badge tone={lead.legal_entity_status === "verified" ? "mint" : "neutral"}>{l.legalStatuses[lead.legal_entity_status as "verified"]}</Badge></Td>
                  <Td>{l.outreachStatuses[lead.outreach_status as "contacted"]}</Td>
                  <Td className={cn(overdue && "font-medium text-amber-700")}>{formatDate(lead.follow_up_date, locale)}</Td>
                  <Td>
                    <div className="flex flex-col gap-2">
                      {lead.public_email && !noContact && (
                        <a href={`mailto:${lead.public_email}`} className={buttonVariants({ variant: "outline", size: "sm" })}>{l.emailManually}</a>
                      )}
                      <details>
                        <summary className="cursor-pointer text-xs underline">{d.common.edit}</summary>
                        <div className="mt-3 w-[min(80vw,640px)] rounded-md border border-line bg-white p-4">
                          <ConfigForm action={saveLead} msgs={msgs} submit={d.common.save} pending={d.common.saving} fields={leadFields(d, lead)} />
                        </div>
                      </details>
                      <form action={deleteLead}>
                        <input type="hidden" name="id" value={lead.id} />
                        <ConfirmButton message={d.common.confirmDelete} variant="ghost" size="sm">{d.common.delete}</ConfirmButton>
                      </form>
                    </div>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
