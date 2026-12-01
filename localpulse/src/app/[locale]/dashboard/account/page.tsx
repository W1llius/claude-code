import { resolveLocale } from "@/lib/page-locale";
import { requireBusiness } from "@/lib/auth";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfigForm } from "@/components/forms/config-form";
import { PasswordForm } from "@/components/forms/auth-forms";
import { updateProfile, deleteAccount } from "@/actions/account";
import { formMsgs } from "@/i18n";

export default async function AccountPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, dict: d } = await resolveLocale(params);
  const ctx = await requireBusiness(locale);
  const a = d.dash.account;
  const msgs = formMsgs(d);
  return (
    <>
      <PageHeader title={a.title} subtitle={ctx.user.email} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>{a.profile}</CardTitle></CardHeader>
          <CardContent>
            <ConfigForm
              action={updateProfile}
              msgs={msgs}
              submit={d.common.save}
              pending={d.common.saving}
              columns={1}
              fields={[
                { name: "fullName", label: a.fullName, required: true, maxLength: 120, defaultValue: ctx.profile.full_name },
                { name: "locale", label: a.locale, type: "select", defaultValue: ctx.profile.locale, options: [{ value: "lt", label: "Lietuvių" }, { value: "en", label: "English" }] },
              ]}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>{a.password}</CardTitle></CardHeader>
          <CardContent>
            <PasswordForm msgs={msgs} l={{ ...d.auth.reset, hint: d.auth.register.passwordHint, sending: d.common.saving }} />
          </CardContent>
        </Card>
        <Card className="border-red-200 lg:col-span-2">
          <CardHeader><CardTitle className="text-red-700">{a.deleteTitle}</CardTitle></CardHeader>
          <CardContent>
            <p className="mb-4 max-w-2xl text-sm text-muted">{a.deleteText}</p>
            <ConfigForm
              action={deleteAccount}
              msgs={msgs}
              submit={a.deleteButton}
              pending={d.common.saving}
              variant="destructive"
              columns={1}
              fields={[{ name: "confirm", label: d.dash.settings.confirmLabel, required: true, placeholder: d.dash.settings.confirmWord }]}
            />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
