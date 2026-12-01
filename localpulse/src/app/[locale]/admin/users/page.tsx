import { resolveLocale } from "@/lib/page-locale";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Table, Th, Td } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

export default async function AdminUsers({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, dict: d } = await resolveLocale(params);
  await requireAdmin(locale);
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("id, email, full_name, role, created_at, business_members(role, businesses(name))").order("created_at", { ascending: false }).limit(500);
  return (
    <>
      <PageHeader title={d.admin.nav.users} />
      <Card>
        <Table>
          <thead><tr><Th>{d.common.email}</Th><Th>{d.common.name}</Th><Th>{d.admin.role}</Th><Th>{d.admin.nav.businesses}</Th><Th>{d.admin.created}</Th></tr></thead>
          <tbody>
            {!data?.length && <tr><Td colSpan={5} className="text-muted">{d.admin.noRows}</Td></tr>}
            {data?.map((u: any) => (
              <tr key={u.id}>
                <Td>{u.email}</Td>
                <Td>{u.full_name ?? "—"}</Td>
                <Td><Badge tone={u.role === "admin" ? "dark" : "neutral"}>{u.role}</Badge></Td>
                <Td className="text-xs">{u.business_members?.map((m: any) => `${m.businesses?.name} (${d.dash.roles[m.role as "owner"]})`).join(", ") || "—"}</Td>
                <Td>{formatDate(u.created_at, locale)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
