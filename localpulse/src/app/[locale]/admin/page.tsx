import { resolveLocale } from "@/lib/page-locale";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { StatCard, PageHeader } from "@/components/dashboard/page-header";
import { PLANS, ACTIVE_SUBSCRIPTION_STATUSES, isPlanId } from "@/lib/plans";
import { formatCurrency } from "@/lib/utils";

export default async function AdminOverview({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, dict: d } = await resolveLocale(params);
  await requireAdmin(locale);
  const supabase = await createClient();
  const head = { count: "exact" as const, head: true };
  const [users, businesses, subs, audits, tickets] = await Promise.all([
    supabase.from("profiles").select("id", head),
    supabase.from("businesses").select("id", head),
    supabase.from("subscriptions").select("plan, status").in("status", ACTIVE_SUBSCRIPTION_STATUSES),
    supabase.from("audit_requests").select("id", head).eq("status", "new"),
    supabase.from("support_tickets").select("id", head).in("status", ["open", "in_progress"]),
  ]);
  const active = subs.data ?? [];
  const mrr = active.reduce((sum, s) => sum + (isPlanId(s.plan) ? PLANS[s.plan].priceCents : 0), 0);
  const s = d.admin.stats;
  return (
    <>
      <PageHeader title={d.admin.nav.overview} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label={s.users} value={users.count ?? 0} />
        <StatCard label={s.businesses} value={businesses.count ?? 0} />
        <StatCard label={s.activeSubs} value={active.length} />
        <StatCard label={s.mrr} value={formatCurrency(mrr, locale)} hint={d.admin.mrrNote} />
        <StatCard label={s.newAudits} value={audits.count ?? 0} />
        <StatCard label={s.openTickets} value={tickets.count ?? 0} />
      </div>
    </>
  );
}
