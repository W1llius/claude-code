import { resolveLocale } from "@/lib/page-locale";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Table, Th, Td } from "@/components/ui/table";

export default async function AdminLogs({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, dict: d } = await resolveLocale(params);
  await requireAdmin(locale);
  const supabase = await createClient();
  const { data } = await supabase
    .from("activity_logs")
    .select("id, action, entity_type, entity_id, metadata, created_at, profiles(email), businesses(name)")
    .order("created_at", { ascending: false })
    .limit(300);
  const l = d.admin.logs;
  const dtf = new Intl.DateTimeFormat(locale === "lt" ? "lt-LT" : "en-GB", { dateStyle: "short", timeStyle: "medium" });
  return (
    <>
      <PageHeader title={d.admin.nav.logs} />
      <Card>
        <Table>
          <thead><tr><Th>{d.common.date}</Th><Th>{l.action}</Th><Th>{l.actor}</Th><Th>{d.admin.business}</Th><Th>{l.entity}</Th><Th>{l.details}</Th></tr></thead>
          <tbody>
            {!data?.length && <tr><Td colSpan={6} className="text-muted">{d.admin.noRows}</Td></tr>}
            {data?.map((row: any) => (
              <tr key={row.id}>
                <Td className="whitespace-nowrap text-xs">{dtf.format(new Date(row.created_at))}</Td>
                <Td className="font-mono text-xs">{row.action}</Td>
                <Td className="text-xs">{row.profiles?.email ?? "system"}</Td>
                <Td className="text-xs">{row.businesses?.name ?? "—"}</Td>
                <Td className="font-mono text-xs">{row.entity_type ? `${row.entity_type}:${row.entity_id ?? ""}` : "—"}</Td>
                <Td className="max-w-xs truncate font-mono text-xs">{Object.keys(row.metadata ?? {}).length ? JSON.stringify(row.metadata) : ""}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
