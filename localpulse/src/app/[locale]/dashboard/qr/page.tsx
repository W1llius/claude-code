import Link from "next/link";
import { resolveLocale } from "@/lib/page-locale";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { ConfirmButton } from "@/components/confirm-button";
import { QrDesigner, type QrDesign } from "@/components/forms/qr-designer";
import { deleteQrDesign } from "@/actions/qr";
import { formMsgs } from "@/i18n";
import { localePath } from "@/i18n/config";
import { formatDate, isUuid } from "@/lib/utils";
import type { QrTemplate } from "@/lib/qr-card";

export default async function QrPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ id?: string }> }) {
  const { locale, dict: d } = await resolveLocale(params);
  const ctx = await requireBusiness(locale);
  const { id } = await searchParams;
  const q = d.dash.qr;
  const supabase = await createClient();
  const { data: saved } = await supabase.from("qr_codes").select("*").eq("business_id", ctx.business.id).order("updated_at", { ascending: false });
  const selected = isUuid(id) ? saved?.find((s) => s.id === id) : undefined;
  const initial: QrDesign = selected
    ? {
        id: selected.id, name: selected.name, targetUrl: selected.target_url, template: selected.template as QrTemplate,
        fgColor: selected.fg_color, bgColor: selected.bg_color, accentColor: selected.accent_color,
        headline: selected.headline ?? "", subheadline: selected.subheadline ?? "", logoDataUrl: selected.logo_data_url,
      }
    : {
        name: q.templates.table, targetUrl: ctx.business.google_review_url ?? "", template: "table",
        fgColor: "#111C17", bgColor: "#FFFFFF", accentColor: "#A4F5BC", headline: q.defaultHeadline, subheadline: q.defaultSub, logoDataUrl: null,
      };
  const base = localePath(locale, "/dashboard/qr");

  return (
    <>
      <PageHeader title={q.title} subtitle={q.subtitle} actions={selected ? <Link href={base} className={buttonVariants({ variant: "outline" })}>{d.common.create}</Link> : undefined} />
      <QrDesigner
        key={selected?.id ?? "new"}
        initial={initial}
        businessName={ctx.business.name}
        canEdit={ctx.canEdit}
        msgs={formMsgs(d)}
        l={{ ...q, saving: d.common.saving, logoTooLarge: d.errors.logo_too_large }}
      />
      <Card className="mt-8">
        <CardHeader><CardTitle>{q.saved}</CardTitle></CardHeader>
        <CardContent>
          {!saved?.length ? (
            <p className="text-sm text-muted">{q.noSaved}</p>
          ) : (
            <ul className="divide-y divide-line">
              {saved.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-medium">{s.name}</p>
                    <p className="text-xs text-muted">{q.templates[s.template as QrTemplate]} · {formatDate(s.updated_at, locale)}</p>
                  </div>
                  <div className="flex gap-2">
                    <Link href={`${base}?id=${s.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>{q.load}</Link>
                    {ctx.canEdit && (
                      <form action={deleteQrDesign}>
                        <input type="hidden" name="id" value={s.id} />
                        <ConfirmButton message={d.common.confirmDelete} variant="ghost" size="sm">{d.common.delete}</ConfirmButton>
                      </form>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  );
}
