export const siteConfig = {
  name: "LocalPulse",
  sloganEn: "Your reputation. Your growth.",
  sloganLt: "Jūsų reputacija. Jūsų augimas.",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "",
};

/**
 * Legal entity details. These MUST be completed through environment variables
 * before commercial launch. Nothing here is invented: missing values render as
 * clearly marked placeholders on the legal pages.
 */
export const legalConfig = {
  companyName: process.env.NEXT_PUBLIC_LEGAL_COMPANY_NAME || "",
  /** Optional: the natural person operating the project during pre-launch. */
  ownerName: process.env.NEXT_PUBLIC_LEGAL_OWNER_NAME || "",
  companyCode: process.env.NEXT_PUBLIC_LEGAL_COMPANY_CODE || "",
  vatCode: process.env.NEXT_PUBLIC_LEGAL_VAT_CODE || "",
  address: process.env.NEXT_PUBLIC_LEGAL_ADDRESS || "",
  email: process.env.NEXT_PUBLIC_LEGAL_EMAIL || "",
  phone: process.env.NEXT_PUBLIC_LEGAL_PHONE || "",
  dpoEmail: process.env.NEXT_PUBLIC_LEGAL_DPO_EMAIL || "",
  lastUpdated: process.env.NEXT_PUBLIC_LEGAL_LAST_UPDATED || "",
};

/**
 * Pre-launch mode: active until the legal entity details are complete.
 * The site works (accounts, test payments) but makes no company claims and
 * live payments stay blocked.
 */
export function isPrelaunch(): boolean {
  return !legalDetailsComplete();
}

export function legalDetailsComplete(): boolean {
  return Boolean(legalConfig.companyName && legalConfig.companyCode && legalConfig.address && legalConfig.email);
}
