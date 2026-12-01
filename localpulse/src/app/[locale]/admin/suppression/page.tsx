import { resolveLocale } from "@/lib/page-locale";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, Th, Td } from "@/components/ui/table";
import { Alert } from "@/components/ui/alert";
import { ConfirmButton } from "@/components/confirm-button";
import { ConfigForm } from "@/components/forms/config-form";
import { addSuppression, removeSuppression } from "@/actions/admin";
import { formMsgs } from "@/i18n";
import { formatDate } from "@/lib/utils";

export default async function AdminSuppression({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, dict: d } = await resolveLocale(params);
  await requireAdmin(locale);
  const supabase = await createClient();
  const { data } = await supabase.from("outreach_suppression").select("*").order("created_at", { ascending: false });
  const s = d.admin.suppression;
  return (
    <>
      <PageHeader title={d.admin.nav.suppression} />
      <Alert className="mb-6">{s.text}</Alert>
      <Card className="mb-6">
        <CardHeader><CardTitle>{s.add}</CardTitle></CardHeader>
        <CardContent>
          <ConfigForm action={addSuppression} msgs={formMsgs(d)} submit={s.add} pending={d.common.saving} resetOnSuccess
            fields={[{ name: "email", label: d.common.email, type: "email", required: true }, { name: "reason", label: s.reason, maxLength: 300 }]} />
        </CardContent>
      </Card>
      <Card>
        <Table>
          <thead><tr><Th>{d.common.email}</Th><Th>{s.reason}</Th><Th>{d.admin.created}</Th><Th /></tr></thead>
          <tbody>
            {!data?.length && <tr><Td colSpan={4} className="text-muted">{d.admin.noRows}</Td></tr>}
            {data?.map((r) => (
              <tr key={r.id}>
                <Td>{r.email}</Td>
                <Td>{r.reason ?? "—"}</Td>
                <Td>{formatDate(r.created_at, locale)}</Td>
                <Td>
                  <form action={removeSuppression}>
                    <input type="hidden" name="id" value={r.id} />
                    <ConfirmButton message={d.common.confirmDelete} variant="ghost" size="sm">{d.common.delete}</ConfirmButton>
                  </form>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
