import { resolveLocale } from "@/lib/page-locale";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ConfigForm } from "@/components/forms/config-form";
import { updateAuditRequest } from "@/actions/admin";
import { formMsgs } from "@/i18n";
import { formatDate } from "@/lib/utils";

export default async function AdminAudits({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, dict: d } = await resolveLocale(params);
  await requireAdmin(locale);
  const supabase = await createClient();
  const { data } = await supabase.from("audit_requests").select("*").order("created_at", { ascending: false }).limit(200);
  const st = d.admin.audits.statuses;
  return (
    <>
      <PageHeader title={d.admin.nav.audits} />
      {!data?.length && <p className="text-sm text-muted">{d.admin.noRows}</p>}
      <div className="space-y-4">
        {data?.map((a) => (
          <Card key={a.id}>
            <CardContent className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
              <div className="text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-base font-semibold">{a.business_name}</p>
                  <Badge tone={a.status === "new" ? "warn" : "neutral"}>{st[a.status as "new"]}</Badge>
                  <span className="text-xs text-muted">{formatDate(a.created_at, locale)} · {a.locale.toUpperCase()}</span>
                </div>
                <p className="mt-2">{a.contact_name} · <a className="underline" href={`mailto:${a.email}`}>{a.email}</a>{a.phone && ` · ${a.phone}`}</p>
                <p className="text-muted">{[a.city, a.website].filter(Boolean).join(" · ")}</p>
                {a.google_profile_url && <a className="break-all text-xs underline" href={a.google_profile_url} target="_blank" rel="noopener noreferrer">{a.google_profile_url}</a>}
                {a.message && <p className="mt-3 whitespace-pre-wrap rounded bg-surface p-3">{a.message}</p>}
              </div>
              <ConfigForm
                action={updateAuditRequest}
                msgs={formMsgs(d)}
                submit={d.admin.updateStatus}
                pending={d.common.saving}
                columns={1}
                fields={[
                  { name: "id", label: "", type: "hidden", defaultValue: a.id },
                  { name: "status", label: d.common.status, type: "select", defaultValue: a.status, options: Object.entries(st).map(([value, label]) => ({ value, label })) },
                  { name: "adminNotes", label: d.admin.adminNotes, type: "textarea", defaultValue: a.admin_notes, maxLength: 5000, rows: 3 },
                ]}
              />
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
