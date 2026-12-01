import { resolveLocale } from "@/lib/page-locale";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Table, Th, Td } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { PLANS, isPlanId } from "@/lib/plans";

export default async function AdminSubscriptions({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, dict: d } = await resolveLocale(params);
  await requireAdmin(locale);
  const supabase = await createClient();
  const { data } = await supabase.from("subscriptions").select("*, businesses(name)").order("updated_at", { ascending: false }).limit(500);
  const st = d.dash.subscription.statuses;
  return (
    <>
      <PageHeader title={d.admin.nav.subscriptions} />
      <Card>
        <Table>
          <thead><tr><Th>{d.admin.business}</Th><Th>{d.admin.plan}</Th><Th>{d.common.status}</Th><Th>{d.dash.subscription.renews}</Th><Th>Stripe</Th></tr></thead>
          <tbody>
            {!data?.length && <tr><Td colSpan={5} className="text-muted">{d.admin.noRows}</Td></tr>}
            {data?.map((s: any) => (
              <tr key={s.id}>
                <Td className="font-medium">{s.businesses?.name}</Td>
                <Td>{d.dash.plan[s.plan as "starter"]} · {isPlanId(s.plan) ? formatCurrency(PLANS[s.plan as "starter"].priceCents, locale) : ""}</Td>
                <Td><Badge tone={s.status === "active" ? "mint" : "warn"}>{st[s.status as keyof typeof st] ?? s.status}</Badge>{s.cancel_at_period_end && <span className="ml-2 text-xs text-muted">↘ {d.dash.subscription.cancelsAt}</span>}</Td>
                <Td>{formatDate(s.current_period_end, locale)}</Td>
                <Td className="font-mono text-xs">{s.stripe_subscription_id}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
