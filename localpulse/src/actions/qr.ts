"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionState } from "@/lib/action";
import { handleActionError } from "@/lib/action-auth";
import { authorizeBusiness } from "@/lib/auth";
import { fieldErrors, formToObject, qrSchema } from "@/lib/validation";
import { logActivity } from "@/lib/activity";
import { isUuid } from "@/lib/utils";

export async function saveQrDesign(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const ctx = await authorizeBusiness({ edit: true });
    const raw = formToObject(formData);
    const parsed = qrSchema.safeParse(raw);
    if (!parsed.success) return fail("invalid", fieldErrors(parsed.error));
    const v = parsed.data;
    const row = {
      business_id: ctx.business.id,
      name: v.name,
      target_url: v.targetUrl,
      template: v.template,
      fg_color: v.fgColor,
      bg_color: v.bgColor,
      accent_color: v.accentColor,
      headline: v.headline,
      subheadline: v.subheadline,
      logo_data_url: v.logoDataUrl,
      created_by: ctx.user.id,
    };
    const supabase = await createClient();
    const { error } = isUuid(raw.id)
      ? await supabase.from("qr_codes").update(row).eq("id", raw.id).eq("business_id", ctx.business.id)
      : await supabase.from("qr_codes").insert(row);
    if (error) return fail("server_error");
    await logActivity({ actorId: ctx.user.id, businessId: ctx.business.id, action: "qr.saved" });
    revalidatePath("/[locale]/dashboard/qr", "page");
    return ok("saved");
  } catch (e) {
    return handleActionError(e);
  }
}

export async function deleteQrDesign(formData: FormData): Promise<void> {
  const ctx = await authorizeBusiness({ edit: true });
  const id = formData.get("id");
  if (!isUuid(id)) return;
  const supabase = await createClient();
  await supabase.from("qr_codes").delete().eq("id", id).eq("business_id", ctx.business.id);
  revalidatePath("/[locale]/dashboard/qr", "page");
}
