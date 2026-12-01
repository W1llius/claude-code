import { resolveLocale } from "@/lib/page-locale";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ConfigForm } from "@/components/forms/config-form";
import { updateTicket } from "@/actions/admin";
import { formMsgs } from "@/i18n";
import { formatDate } from "@/lib/utils";

export default async function AdminTickets({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, dict: d } = await resolveLocale(params);
  await requireAdmin(locale);
  const supabase = await createClient();
  const { data } = await supabase.from("support_tickets").select("*, businesses(name)").order("status").order("priority", { ascending: false }).order("created_at", { ascending: false }).limit(200);
  const s = d.dash.support;
  return (
    <>
      <PageHeader title={d.admin.nav.tickets} />
      {!data?.length && <p className="text-sm text-muted">{d.admin.noRows}</p>}
      <div className="space-y-4">
        {data?.map((t: any) => (
          <Card key={t.id}>
            <CardContent className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
              <div className="text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-base font-semibold">{t.subject}</p>
                  <Badge tone={t.status === "open" ? "warn" : "neutral"}>{s.statuses[t.status as "open"]}</Badge>
                  <Badge tone={t.priority === "high" ? "danger" : "neutral"}>{s.priorities[t.priority as "normal"]}</Badge>
                </div>
                <p className="mt-1 text-xs text-muted">
                  {formatDate(t.created_at, locale)} · {t.source} · {t.businesses?.name ?? "—"} · <a className="underline" href={`mailto:${t.email}`}>{t.email}</a>
                </p>
                <p className="mt-3 whitespace-pre-wrap rounded bg-surface p-3">{t.message}</p>
              </div>
              <ConfigForm
                action={updateTicket}
                msgs={formMsgs(d)}
                submit={d.admin.updateStatus}
                pending={d.common.saving}
                columns={1}
                fields={[
                  { name: "id", label: "", type: "hidden", defaultValue: t.id },
                  { name: "status", label: d.common.status, type: "select", defaultValue: t.status, options: Object.entries(s.statuses).map(([value, label]) => ({ value, label })) },
                  { name: "adminReply", label: d.admin.reply, type: "textarea", defaultValue: t.admin_reply, maxLength: 5000, rows: 3 },
                  { name: "notify", label: `${d.common.email} → ${t.email}`, type: "checkbox" },
                ]}
              />
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
