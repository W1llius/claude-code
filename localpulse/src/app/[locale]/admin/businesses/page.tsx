import { resolveLocale } from "@/lib/page-locale";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Table, Th, Td } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { resolveTier } from "@/lib/plans";

export default async function AdminBusinesses({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, dict: d } = await resolveLocale(params);
  await requireAdmin(locale);
  const supabase = await createClient();
  const { data } = await supabase
    .from("businesses")
    .select("id, name, city, category, contact_email, created_at, subscriptions(plan, status), business_members(role, profiles(email)), reviews(count)")
    .order("created_at", { ascending: false })
    .limit(500);
  return (
    <>
      <PageHeader title={d.admin.nav.businesses} />
      <Card>
        <Table>
          <thead><tr><Th>{d.admin.business}</Th><Th>{d.common.city}</Th><Th>{d.dash.settings.category}</Th><Th>{d.admin.owner}</Th><Th>{d.admin.plan}</Th><Th>{d.dash.nav.reviews}</Th><Th>{d.admin.created}</Th></tr></thead>
          <tbody>
            {!data?.length && <tr><Td colSpan={7} className="text-muted">{d.admin.noRows}</Td></tr>}
            {data?.map((b: any) => {
              const tier = resolveTier(b.subscriptions ?? []);
              return (
                <tr key={b.id}>
                  <Td className="font-medium">{b.name}<div className="text-xs font-normal text-muted">{b.contact_email}</div></Td>
                  <Td>{b.city}</Td>
                  <Td>{d.onboarding.categories[b.category as "other"] ?? b.category}</Td>
                  <Td className="text-xs">{b.business_members?.filter((m: any) => m.role === "owner").map((m: any) => m.profiles?.email).join(", ")}</Td>
                  <Td><Badge tone={tier === "none" ? "neutral" : "mint"}>{d.dash.plan[tier]}</Badge></Td>
                  <Td>{b.reviews?.[0]?.count ?? 0}</Td>
                  <Td>{formatDate(b.created_at, locale)}</Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
