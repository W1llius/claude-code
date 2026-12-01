import { legalDocument, type LegalSlug } from "@/content/legal";
import { isPrelaunch, legalConfig } from "@/config/site";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { Alert } from "@/components/ui/alert";
import { formatDate } from "@/lib/utils";

function Highlight({ text, token }: { text: string; token: string }) {
  const parts = text.split(token);
  return (
    <>
      {parts.map((p, i) => (
        <span key={i}>
          {p}
          {i < parts.length - 1 && <mark className="rounded bg-amber-100 px-1 text-amber-900">{token}</mark>}
        </span>
      ))}
    </>
  );
}

export function LegalPage({ slug, locale }: { slug: LegalSlug; locale: Locale }) {
  const doc = legalDocument(slug, locale);
  const d = getDictionary(locale);
  const token = d.legal.placeholder;
  return (
    <div className="container-page py-16">
      <article className="prose-legal mx-auto max-w-3xl">
        <h1 className="text-4xl font-semibold tracking-tight">{doc.title}</h1>
        {(legalConfig.lastUpdated || !isPrelaunch()) && (
          <p className="mt-3 text-sm text-muted">
            {d.legal.lastUpdated}: {legalConfig.lastUpdated ? formatDate(legalConfig.lastUpdated, locale) : token}
          </p>
        )}
        <Alert tone="warn" className="mt-6">{isPrelaunch() ? d.prelaunch.legalNotice : d.legal.templateNotice}</Alert>
        {doc.sections.map((s) => (
          <section key={s.heading}>
            <h2>{s.heading}</h2>
            {s.paragraphs?.map((p) => (
              <p key={p} className="mt-2"><Highlight text={p} token={token} /></p>
            ))}
            {s.items && (
              <ul>
                {s.items.map((i) => (
                  <li key={i}><Highlight text={i} token={token} /></li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </article>
    </div>
  );
}

export function legalMetadataArgs(slug: LegalSlug, locale: Locale) {
  const doc = legalDocument(slug, locale);
  return [locale, `/${slug}`, doc.title, doc.description] as const;
}
