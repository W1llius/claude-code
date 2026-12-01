import { resolveLocale } from "@/lib/page-locale";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, Th, Td } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { ConfigForm } from "@/components/forms/config-form";
import { createTask, setTaskStatus } from "@/actions/admin";
import { formMsgs } from "@/i18n";
import { formatDate } from "@/lib/utils";

export default async function AdminTasks({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, dict: d } = await resolveLocale(params);
  await requireAdmin(locale);
  const supabase = await createClient();
  const [{ data: tasks }, { data: businesses }] = await Promise.all([
    supabase.from("service_tasks").select("*, businesses(name)").order("status").order("due_date", { ascending: true, nullsFirst: false }).limit(500),
    supabase.from("businesses").select("id, name").order("name"),
  ]);
  const t = d.admin.tasks;
  return (
    <>
      <PageHeader title={d.admin.nav.tasks} />
      <Card className="mb-6">
        <CardHeader><CardTitle>{t.add}</CardTitle></CardHeader>
        <CardContent>
          <ConfigForm action={createTask} msgs={formMsgs(d)} submit={t.add} pending={d.common.saving} resetOnSuccess
            fields={[
              { name: "title", label: t.title, required: true, maxLength: 200 },
              { name: "kind", label: t.kind, type: "select", defaultValue: "review_responses", options: Object.entries(t.kinds).map(([value, label]) => ({ value, label })) },
              { name: "businessId", label: d.admin.business, type: "select", defaultValue: "", options: [{ value: "", label: "—" }, ...(businesses ?? []).map((b) => ({ value: b.id, label: b.name }))] },
              { name: "dueDate", label: t.due, type: "date" },
              { name: "description", label: t.description, type: "textarea", maxLength: 2000, rows: 3 },
            ]} />
        </CardContent>
      </Card>
      <Card>
        <Table>
          <thead><tr><Th>{t.title}</Th><Th>{d.admin.business}</Th><Th>{t.kind}</Th><Th>{t.due}</Th><Th>{d.common.status}</Th></tr></thead>
          <tbody>
            {!tasks?.length && <tr><Td colSpan={5} className="text-muted">{d.admin.noRows}</Td></tr>}
            {tasks?.map((task: any) => (
              <tr key={task.id} className={task.status === "done" ? "opacity-60" : undefined}>
                <Td className="font-medium">{task.title}{task.description && <div className="text-xs font-normal text-muted">{task.description}</div>}</Td>
                <Td>{task.businesses?.name ?? "—"}</Td>
                <Td>{t.kinds[task.kind as "other"]}</Td>
                <Td>{formatDate(task.due_date, locale)}</Td>
                <Td>
                  <form action={setTaskStatus} className="flex gap-2">
                    <input type="hidden" name="id" value={task.id} />
                    <Select name="status" defaultValue={task.status} className="h-8 w-36" aria-label={d.common.status}>
                      {Object.entries(t.statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </Select>
                    <Button size="sm" variant="outline">{d.common.save}</Button>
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
