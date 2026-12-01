import Link from "next/link";
import { resolveLocale } from "@/lib/page-locale";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { ConfirmButton } from "@/components/confirm-button";
import { ConfigForm } from "@/components/forms/config-form";
import { SimpleActionForm } from "@/components/forms/simple-forms";
import { updateBusiness, addLocation, deleteLocation, deleteBusiness } from "@/actions/business";
import { setGoogleLocation, syncGoogleReviews } from "@/actions/google";
import { formMsgs, fmt } from "@/i18n";
import { localePath } from "@/i18n/config";
import { BUSINESS_CATEGORIES } from "@/lib/validation";
import { locationLimitFor } from "@/lib/plans";
import { isGoogleBusinessEnabled } from "@/lib/env";

export default async function SettingsPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ google?: string }> }) {
  const { locale, dict: d } = await resolveLocale(params);
  const ctx = await requireBusiness(locale);
  const { google } = await searchParams;
  const s = d.dash.settings;
  const b = ctx.business;
  const msgs = formMsgs(d);
  const supabase = await createClient();
  const [{ data: locations }, { data: members }] = await Promise.all([
    supabase.from("business_locations").select("*").eq("business_id", b.id).order("created_at"),
    supabase.from("business_members").select("role, user_id, profiles(email, full_name)").eq("business_id", b.id),
  ]);
  const limit = locationLimitFor(ctx.tier);
  let gConn: { google_location_name: string | null; status: string } | null = null;
  if (isGoogleBusinessEnabled()) {
    const { data } = await createAdminClient().from("google_connections").select("google_location_name, status").eq("business_id", b.id).maybeSingle();
    gConn = data;
  }

  return (
    <>
      <PageHeader title={s.title} actions={<Link href={localePath(locale, "/onboarding")} className={buttonVariants({ variant: "outline" })}>{s.addBusiness}</Link>} />
      <div className="space-y-6">
        <Card>
          <CardHeader><CardTitle>{s.business}</CardTitle></CardHeader>
          <CardContent>
            <ConfigForm
              action={updateBusiness}
              msgs={msgs}
              submit={d.common.save}
              pending={d.common.saving}
              disabled={!ctx.canEdit}
              fields={[
                { name: "name", label: s.name, required: true, maxLength: 120, defaultValue: b.name },
                { name: "category", label: s.category, type: "select", defaultValue: b.category, options: BUSINESS_CATEGORIES.map((c) => ({ value: c, label: d.onboarding.categories[c] })) },
                { name: "city", label: d.common.city, required: true, maxLength: 80, defaultValue: b.city },
                { name: "website", label: d.common.website, type: "url", defaultValue: b.website },
                { name: "contactEmail", label: s.contactEmail, type: "email", defaultValue: b.contact_email },
                { name: "googleProfileUrl", label: s.googleProfile, type: "url", defaultValue: b.google_profile_url },
                { name: "googleReviewUrl", label: s.googleReview, type: "url", defaultValue: b.google_review_url, span: 2 },
                { name: "isHealthcare", label: s.healthcare, hint: s.healthcareHint, type: "checkbox", defaultValue: b.is_healthcare, span: 2 },
              ]}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{s.locations}</CardTitle>
            <p className="text-xs text-muted">{fmt(s.locationsHint, { limit })}</p>
          </CardHeader>
          <CardContent className="space-y-5">
            <ul className="divide-y divide-line">
              {locations?.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span>
                    {l.name} {l.city && <span className="text-muted">· {l.city}</span>} {l.is_primary && <Badge tone="mint" className="ml-2">{s.primary}</Badge>}
                  </span>
                  {ctx.canEdit && !l.is_primary && (
                    <form action={deleteLocation}>
                      <input type="hidden" name="id" value={l.id} />
                      <ConfirmButton message={d.common.confirmDelete} variant="ghost" size="sm">{d.common.delete}</ConfirmButton>
                    </form>
                  )}
                </li>
              ))}
            </ul>
            {ctx.canEdit && (locations?.length ?? 0) < limit && (
              <ConfigForm
                action={addLocation}
                msgs={msgs}
                submit={s.addLocation}
                pending={d.common.saving}
                resetOnSuccess
                variant="outline"
                fields={[
                  { name: "name", label: s.locationName, required: true, maxLength: 120 },
                  { name: "address", label: s.address, maxLength: 200 },
                  { name: "city", label: d.common.city, maxLength: 80 },
                  { name: "googleReviewUrl", label: s.googleReview, type: "url" },
                ]}
              />
            )}
          </CardContent>
        </Card>

        {isGoogleBusinessEnabled() && (
          <Card>
            <CardHeader><CardTitle>{d.dash.reviews.googleTitle}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {google === "error" && <Alert tone="error">{d.errors.server_error}</Alert>}
              {gConn?.status === "connected" ? (
                <>
                  <Alert tone="success">{d.dash.reviews.googleConnected}</Alert>
                  {ctx.role === "owner" && (
                    <ConfigForm
                      action={setGoogleLocation}
                      msgs={msgs}
                      submit={d.common.save}
                      pending={d.common.saving}
                      columns={1}
                      fields={[{ name: "locationName", label: s.googleLocation, defaultValue: gConn.google_location_name, required: true }]}
                    />
                  )}
                  {gConn.google_location_name && ctx.canEdit && (
                    <SimpleActionForm action={syncGoogleReviews} msgs={msgs} submit={d.dash.reviews.googleSync} pending={d.common.saving} variant="outline" />
                  )}
                </>
              ) : (
                ctx.role === "owner" && (
                  <form action="/api/google/oauth/start" method="post">
                    <button className={buttonVariants({ variant: "outline" })}>{d.dash.reviews.googleConnect}</button>
                  </form>
                )
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>{s.members}</CardTitle>
            <p className="text-xs text-muted">{s.membersHint}</p>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-line text-sm">
              {members?.map((m: any) => (
                <li key={m.user_id} className="flex justify-between py-2.5">
                  <span>{m.profiles?.full_name ?? "—"} <span className="text-muted">{m.profiles?.email}</span></span>
                  <Badge>{d.dash.roles[m.role as "owner"]}</Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {ctx.role === "owner" && (
          <Card className="border-red-200">
            <CardHeader><CardTitle className="text-red-700">{s.danger}</CardTitle></CardHeader>
            <CardContent>
              <p className="mb-4 text-sm text-muted">{s.deleteBusinessText}</p>
              <ConfigForm
                action={deleteBusiness}
                msgs={msgs}
                submit={s.deleteBusiness}
                pending={d.common.saving}
                variant="destructive"
                columns={1}
                fields={[{ name: "confirm", label: s.confirmLabel, required: true, placeholder: s.confirmWord }]}
              />
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}
