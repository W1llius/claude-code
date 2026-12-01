"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";
import { localePath, splitLocale } from "@/i18n/config";

const COPY = {
  lt: { title: "Puslapis nerastas", text: "Atsiprašome, tokio puslapio nėra.", home: "Grįžti į pradžią" },
  en: { title: "Page not found", text: "Sorry, this page does not exist.", home: "Back to home" },
};

export default function NotFound() {
  const { locale } = splitLocale(usePathname() || "/");
  const t = COPY[locale];
  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center bg-surface px-4 text-center">
      <Logo />
      <p className="mt-10 text-sm font-semibold text-muted">404</p>
      <h1 className="mt-2 text-3xl font-semibold">{t.title}</h1>
      <p className="mt-3 text-muted">{t.text}</p>
      <Link href={localePath(locale, "/")} className={`${buttonVariants()} mt-8`}>{t.home}</Link>
    </main>
  );
}
