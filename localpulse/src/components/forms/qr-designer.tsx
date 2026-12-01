"use client";

import { useMemo, useState } from "react";
import QRCode from "qrcode";
import { Download, Printer } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Input, Label, Select, Textarea, Hint } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { saveQrDesign } from "@/actions/qr";
import { buildQrCardSvg, contrastRatio, TEMPLATE_SIZE, type QrTemplate } from "@/lib/qr-card";

export interface QrDesign {
  id?: string;
  name: string;
  targetUrl: string;
  template: QrTemplate;
  fgColor: string;
  bgColor: string;
  accentColor: string;
  headline: string;
  subheadline: string;
  logoDataUrl: string | null;
}

type L = {
  name: string; link: string; linkHint: string; template: string; templates: Record<QrTemplate, string>; fg: string; bg: string; accent: string;
  logo: string; logoHint: string; removeLogo: string; headline: string; subheadline: string; preview: string; exportPng: string; exportSvg: string;
  exportPdf: string; print: string; saveDesign: string; noLink: string; policyNote: string; contrastWarning: string; saving: string; logoTooLarge: string;
};

const MAX_LOGO_BYTES = 150_000;

function isHttpUrl(v: string) {
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function svgToPngDataUrl(svg: string, w: number, h: number, scale = 4): Promise<string> {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.decoding = "sync";
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error("render failed"));
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = w * scale;
    canvas.height = h * scale;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function QrDesigner({ initial, l, msgs, businessName, canEdit }: { initial: QrDesign; l: L; msgs: Record<string, string>; businessName: string; canEdit: boolean }) {
  const [d, setD] = useState<QrDesign>(initial);
  const [logoError, setLogoError] = useState<string | null>(null);
  const set = <K extends keyof QrDesign>(k: K, v: QrDesign[K]) => setD((s) => ({ ...s, [k]: v }));

  const validLink = isHttpUrl(d.targetUrl);
  const svg = useMemo(() => {
    if (!validLink) return null;
    const qr = QRCode.create(d.targetUrl, { errorCorrectionLevel: "H" });
    const n = qr.modules.size;
    const modules = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => Boolean(qr.modules.get(r, c))));
    return buildQrCardSvg({
      template: d.template, modules, fg: d.fgColor, bg: d.bgColor, accent: d.accentColor,
      headline: d.headline, subheadline: d.subheadline, footer: businessName, logoDataUrl: d.logoDataUrl,
    });
  }, [d, validLink, businessName]);

  const size = TEMPLATE_SIZE[d.template];
  const lowContrast = contrastRatio(d.fgColor, "#FFFFFF") < 4.5;
  const fileBase = `localpulse-qr-${d.template}`;

  const onLogo = (file: File | undefined) => {
    setLogoError(null);
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) return setLogoError(msgs.invalid_logo);
    if (file.size > MAX_LOGO_BYTES) return setLogoError(l.logoTooLarge);
    const reader = new FileReader();
    reader.onload = () => set("logoDataUrl", String(reader.result));
    reader.readAsDataURL(file);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <ActionForm action={saveQrDesign} msgs={msgs} className="space-y-4 rounded-lg border border-line bg-white p-5">
        {d.id && <input type="hidden" name="id" value={d.id} />}
        <input type="hidden" name="logoDataUrl" value={d.logoDataUrl ?? ""} />
        <div>
          <Label htmlFor="qr-name">{l.name}</Label>
          <Input id="qr-name" name="name" value={d.name} onChange={(e) => set("name", e.target.value)} maxLength={80} />
        </div>
        <div>
          <Label htmlFor="qr-link">{l.link}</Label>
          <Input id="qr-link" name="targetUrl" inputMode="url" value={d.targetUrl} onChange={(e) => set("targetUrl", e.target.value)} placeholder="https://g.page/r/…/review" maxLength={500} />
          <Hint>{l.linkHint}</Hint>
        </div>
        <div>
          <Label htmlFor="qr-template">{l.template}</Label>
          <Select id="qr-template" name="template" value={d.template} onChange={(e) => set("template", e.target.value as QrTemplate)}>
            {(Object.keys(l.templates) as QrTemplate[]).map((t) => <option key={t} value={t}>{l.templates[t]}</option>)}
          </Select>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {([["fgColor", l.fg], ["bgColor", l.bg], ["accentColor", l.accent]] as const).map(([k, label]) => (
            <div key={k}>
              <Label htmlFor={`qr-${k}`}>{label}</Label>
              <Input id={`qr-${k}`} type="color" name={k} value={d[k]} onChange={(e) => set(k, e.target.value.toUpperCase())} />
            </div>
          ))}
        </div>
        {lowContrast && <Alert tone="warn">{l.contrastWarning}</Alert>}
        <div>
          <Label htmlFor="qr-headline">{l.headline}</Label>
          <Input id="qr-headline" name="headline" value={d.headline} onChange={(e) => set("headline", e.target.value)} maxLength={80} />
        </div>
        <div>
          <Label htmlFor="qr-sub">{l.subheadline}</Label>
          <Textarea id="qr-sub" name="subheadline" rows={2} value={d.subheadline} onChange={(e) => set("subheadline", e.target.value)} maxLength={160} />
        </div>
        <div>
          <Label htmlFor="qr-logo">{l.logo}</Label>
          <input id="qr-logo" type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => onLogo(e.target.files?.[0])} className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-line file:bg-white file:px-3 file:py-1.5" />
          <Hint>{l.logoHint}</Hint>
          {logoError && <p className="mt-1 text-xs text-red-600">{logoError}</p>}
          {d.logoDataUrl && <button type="button" onClick={() => set("logoDataUrl", null)} className="mt-2 text-xs underline">{l.removeLogo}</button>}
        </div>
        <Alert>{l.policyNote}</Alert>
        {canEdit && <SubmitButton pendingText={l.saving} disabled={!validLink}>{l.saveDesign}</SubmitButton>}
      </ActionForm>

      <div className="space-y-4">
        <div className="rounded-lg border border-line bg-surface p-5">
          <p className="mb-3 text-sm font-medium">{l.preview}</p>
          {svg ? (
            <div
              className="print-area mx-auto w-full overflow-hidden rounded-md border border-line bg-white shadow-sm [&>svg]:h-auto [&>svg]:w-full"
              style={{ maxWidth: d.template === "counter" ? 560 : 380 }}
              dangerouslySetInnerHTML={{ __html: svg }}
            />
          ) : (
            <p className="py-16 text-center text-sm text-muted">{l.noLink}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={!svg} onClick={async () => svg && download(await (await fetch(await svgToPngDataUrl(svg, size.w, size.h))).blob(), `${fileBase}.png`)}>
            <Download aria-hidden /> {l.exportPng}
          </Button>
          <Button type="button" variant="outline" disabled={!svg} onClick={() => svg && download(new Blob([svg], { type: "image/svg+xml" }), `${fileBase}.svg`)}>
            <Download aria-hidden /> {l.exportSvg}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!svg}
            onClick={async () => {
              if (!svg) return;
              const { jsPDF } = await import("jspdf");
              const [mw, mh] = size.mm;
              const pdf = new jsPDF({ unit: "mm", format: [mw, mh], orientation: mw > mh ? "landscape" : "portrait" });
              pdf.addImage(await svgToPngDataUrl(svg, size.w, size.h), "PNG", 0, 0, mw, mh);
              pdf.save(`${fileBase}.pdf`);
            }}
          >
            <Download aria-hidden /> {l.exportPdf}
          </Button>
          <Button type="button" disabled={!svg} onClick={() => window.print()}>
            <Printer aria-hidden /> {l.print}
          </Button>
        </div>
      </div>
    </div>
  );
}
