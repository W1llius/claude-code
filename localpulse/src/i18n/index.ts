import lt, { type Dictionary } from "./dictionaries/lt";
import en from "./dictionaries/en";
import type { Locale } from "./config";

export type { Dictionary };

export function getDictionary(locale: Locale): Dictionary {
  return locale === "en" ? en : lt;
}

/** Replaces {name} placeholders. */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

export function errorMessage(dict: Dictionary, code: string | undefined): string {
  if (!code) return dict.errors.invalid;
  const errors = dict.errors as Record<string, string>;
  const messages = dict.messages as Record<string, string>;
  return errors[code] ?? messages[code] ?? dict.errors.invalid;
}

/** Error + success messages passed to client forms. */
export function formMsgs(dict: Dictionary): Record<string, string> {
  return { ...dict.errors, ...dict.messages };
}
