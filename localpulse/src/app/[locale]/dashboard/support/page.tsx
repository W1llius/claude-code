import { resolveLocale } from "@/lib/page-locale";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { ConfigForm } from "@/components/forms/config-form";
import { createTicket } from "@/actions/account";
import { formMsgs } from "@/i18n";
import { formatDate } from "@/lib/utils";
import { siteConfig } from "@/config/site";

export default async function SupportPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, dict: d } = await resolveLocale(params);
  const ctx = await requireBusiness(locale);
  const s = d.dash.support;
  const supabase = await createClient();
  const [{ data: tickets }, { data: tasks }] = await Promise.all([
    supabase.from("support_tickets").select("*").eq("business_id", ctx.business.id).order("created_at", { ascending: false }).limit(50),
    supabase.from("service_tasks").select("id, title, kind, status, due_date").eq("business_id", ctx.business.id).neq("status", "done").order("due_date"),
  ]);
  return (
    <>
      <PageHeader title={s.title} subtitle={s.subtitle} />
      {ctx.tier === "pro" && <Alert tone="success" className="mb-6">{s.priorityNote}</Alert>}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="self-start">
          <CardHeader><CardTitle>{s.newTicket}</CardTitle></CardHeader>
          <CardContent>
            <ConfigForm
              action={createTicket}
              msgs={formMsgs(d)}
              submit={d.common.submit}
              pending={d.common.sending}
              resetOnSuccess
              columns={1}
              fields={[
                { name: "subject", label: s.subject, required: true, maxLength: 160 },
                { name: "priority", label: s.priority, type: "select", defaultValue: "normal", options: Object.entries(s.priorities).map(([value, label]) => ({ value, label })) },
                { name: "message", label: s.message, type: "textarea", required: true, maxLength: 5000, rows: 6 },
              ]}
            />
            {siteConfig.supportEmail && <p className="mt-4 text-xs text-muted">{d.common.email}: <a className="underline" href={`mailto:${siteConfig.supportEmail}`}>{siteConfig.supportEmail}</a></p>}
          </CardContent>
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>{s.list}</CardTitle></CardHeader>
            <CardContent>
              {!tickets?.length ? (
                <p className="text-sm text-muted">{s.empty}</p>
              ) : (
                <ul className="space-y-4">
                  {tickets.map((t) => (
                    <li key={t.id} className="rounded-md border border-line p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-medium">{t.subject}</p>
                        <Badge tone={t.status === "resolved" || t.status === "closed" ? "mint" : "warn"}>{s.statuses[t.status as "open"]}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted">{formatDate(t.created_at, locale)} · {s.priorities[t.priority as "normal"]}</p>
                      <p className="mt-2 whitespace-pre-wrap text-sm">{t.message}</p>
                      {t.admin_reply && (
                        <div className="mt-3 rounded bg-surface p-3 text-sm">
                          <p className="text-xs font-medium text-muted">{s.reply}</p>
                          <p className="mt-1 whitespace-pre-wrap">{t.admin_reply}</p>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>{s.tasks}</CardTitle></CardHeader>
            <CardContent>
              {!tasks?.length ? (
                <p className="text-sm text-muted">{s.noTasks}</p>
              ) : (
                <ul className="divide-y divide-line text-sm">
                  {tasks.map((t) => (
                    <li key={t.id} className="flex justify-between gap-3 py-2.5">
                      <span>{t.title} <span className="text-muted">· {d.admin.tasks.kinds[t.kind as "other"]}</span></span>
                      <span className="shrink-0 text-muted">{d.admin.tasks.statuses[t.status as "todo"]} {t.due_date && `· ${formatDate(t.due_date, locale)}`}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
