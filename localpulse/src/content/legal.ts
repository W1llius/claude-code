import { isPrelaunch, legalConfig, siteConfig } from "@/config/site";
import type { Locale } from "@/i18n/config";

export type LegalSlug = "privacy" | "terms" | "cookies" | "subscription-policy";

export interface LegalSection {
  heading: string;
  paragraphs?: string[];
  items?: string[];
}

export interface LegalDocument {
  title: string;
  description: string;
  sections: LegalSection[];
}

/**
 * EDITABLE LEGAL TEMPLATES for a Lithuanian SaaS business.
 * They must be reviewed by a qualified lawyer before commercial launch.
 * Company details are injected from environment variables (see .env.example);
 * missing values render as a visible placeholder — nothing is invented.
 */
export function legalDocument(slug: LegalSlug, locale: Locale): LegalDocument {
  const ph = locale === "lt" ? "[UŽPILDYTI PRIEŠ PALEIDIMĄ]" : "[COMPLETE BEFORE LAUNCH]";
  const c = {
    name: legalConfig.companyName || ph,
    code: legalConfig.companyCode || ph,
    vat: legalConfig.vatCode || ph,
    address: legalConfig.address || ph,
    email: legalConfig.email || siteConfig.supportEmail || ph,
    dpo: legalConfig.dpoEmail || legalConfig.email || siteConfig.supportEmail || ph,
    phone: legalConfig.phone,
    owner: legalConfig.ownerName,
    prelaunch: isPrelaunch(),
  };
  const docs = locale === "lt" ? lt(c) : en(c);
  return docs[slug];
}

type C = { name: string; code: string; vat: string; address: string; email: string; dpo: string; phone: string; owner: string; prelaunch: boolean };

function lt(c: C): Record<LegalSlug, LegalDocument> {
  const controller = c.prelaunch
    ? `LocalPulse projekto vykdytojas${c.owner ? ` ${c.owner}` : ""} (fizinis asmuo; projektas yra bandomajame etape, verslas dar neįregistruotas), el. paštas ${c.email}${c.phone ? `, tel. ${c.phone}` : ""}`
    : `${c.name}, juridinio asmens kodas ${c.code}, PVM mokėtojo kodas ${c.vat}, buveinės adresas ${c.address}, el. paštas ${c.email}`;
  return {
    privacy: {
      title: "Privatumo politika",
      description: "Kaip LocalPulse tvarko asmens duomenis pagal BDAR.",
      sections: [
        { heading: "1. Duomenų valdytojas", paragraphs: [`Asmens duomenų valdytojas yra ${controller} (toliau – „mes“). Duomenų apsaugos klausimais rašykite ${c.dpo}.`] },
        {
          heading: "2. Kokius duomenis tvarkome ir kodėl",
          items: [
            "Paskyros duomenys (vardas, el. paštas, slaptažodžio maiša) – paslaugos teikimui pagal sutartį (BDAR 6 str. 1 d. b p.).",
            "Verslo duomenys (pavadinimas, kategorija, miestas, svetainė, kontaktinis el. paštas, Google nuorodos) – paslaugos teikimui.",
            "Atsiliepimų duomenys, kuriuos importuojate (autoriaus rodomas vardas, įvertinimas, tekstas, data) – paslaugos teikimui; šių duomenų atžvilgiu jūs esate valdytojas, o mes – duomenų tvarkytojas.",
            "Mokėjimų duomenys (prenumeratos būsena, Stripe kliento identifikatorius). Kortelių duomenų nesaugome – juos tvarko Stripe.",
            "Audito ir kontaktų formų duomenys (vardas, el. paštas, telefonas, žinutė) – atsakymui į jūsų užklausą (6 str. 1 d. b p.) ir teisėtam interesui (6 str. 1 d. f p.).",
            "Techniniai ir saugumo duomenys (IP adresas užklausų ribojimui, veiksmų žurnalas) – teisėtam interesui užtikrinti saugumą.",
            "Potencialių verslo klientų vieši kontaktiniai duomenys (verslo pavadinimas, viešas verslo el. paštas, svetainė, šaltinis) – teisėtam interesui rankiniu būdu pasiūlyti paslaugą; galite bet kada nesutikti ir būsite įtraukti į draudžiamųjų sąrašą.",
          ],
        },
        {
          heading: "3. Duomenų gavėjai ir tvarkytojai",
          paragraphs: ["Duomenis perduodame tik paslaugai teikti būtiniems tvarkytojams, su kuriais sudarytos duomenų tvarkymo sutartys:"],
          items: [
            "Supabase (duomenų bazė ir autentifikacija; rekomenduojamas ES regionas).",
            "Vercel (svetainės talpinimas).",
            "Stripe (mokėjimai ir sąskaitos).",
            "Resend (sisteminiai el. laiškai).",
            "Anthropic (AI atsakymų juodraščių generavimas – perduodamas tik atsiliepimo tekstas, įvertinimas ir verslo pavadinimas).",
            "Google (tik jei prijungiate Google Business Profile integraciją).",
          ],
        },
        { heading: "4. Duomenų perdavimas už EEE ribų", paragraphs: ["Jei tvarkytojas duomenis tvarko už EEE ribų, taikome Europos Komisijos patvirtintas standartines sutarčių sąlygas arba kitas BDAR V skyriuje numatytas apsaugos priemones."] },
        {
          heading: "5. Saugojimo terminai",
          items: [
            "Paskyros ir verslo duomenys – kol paskyra aktyvi; ištrynus paskyrą – ištrinami nedelsiant, atsarginėse kopijose – per 30 dienų.",
            "Apskaitos dokumentai (sąskaitos) – 10 metų, kaip reikalauja Lietuvos Respublikos buhalterinės apskaitos įstatymas.",
            "Audito ir kontaktų užklausos – 12 mėnesių nuo paskutinio bendravimo.",
            "Pagalbos užklausos – 24 mėnesius.",
            "Veiksmų žurnalas – 12 mėnesių.",
            "Potencialių klientų duomenys – iki prieštaravimo arba 12 mėnesių be kontakto; draudžiamųjų sąrašas saugomas, kad būtų užtikrintas jūsų prieštaravimas.",
          ],
        },
        {
          heading: "6. Jūsų teisės",
          paragraphs: [
            "Turite teisę susipažinti su savo duomenimis, juos ištaisyti, ištrinti, apriboti tvarkymą, nesutikti su tvarkymu, gauti duomenis perkeliamu formatu ir atšaukti sutikimą. Paskyrą galite ištrinti patys skiltyje „Paskyra“.",
            `Prašymus siųskite ${c.dpo}. Atsakysime per 1 mėnesį. Taip pat turite teisę pateikti skundą Valstybinei duomenų apsaugos inspekcijai (vdai.lrv.lt).`,
          ],
        },
        { heading: "7. Saugumas", paragraphs: ["Taikome šifruotą ryšį (HTTPS), eilučių lygio prieigos kontrolę tarp verslų, slaptų raktų laikymą tik serveryje, užklausų ribojimą ir prieigos žurnalus."] },
        { heading: "8. Automatizuoti sprendimai", paragraphs: ["Nepriimame sprendimų, sukeliančių jums teisinių pasekmių, vien automatizuotu būdu. AI juodraščius visada peržiūri ir patvirtina žmogus."] },
        { heading: "9. Pakeitimai", paragraphs: ["Apie esminius šios politikos pakeitimus informuosime el. paštu arba platformoje."] },
      ],
    },
    terms: {
      title: "Paslaugų teikimo sąlygos",
      description: "LocalPulse platformos naudojimo sąlygos.",
      sections: [
        { heading: "1. Šalys", paragraphs: [`Paslaugas teikia ${controller}. Sąlygos taikomos kiekvienam platformos naudotojui (toliau – „Klientas“).`] },
        { heading: "2. Paslauga", paragraphs: ["LocalPulse – programinė įranga kaip paslauga (SaaS), skirta internetinių atsiliepimų ir reputacijos valdymui: atsiliepimų importui ir analizei, QR kodų kūrimui, AI atsakymų juodraščiams, ataskaitoms ir susijusioms paslaugoms pagal pasirinktą planą."] },
        {
          heading: "3. Kliento įsipareigojimai",
          items: [
            "Pateikti teisingą informaciją ir saugoti prisijungimo duomenis.",
            "Neskelbti netikrų atsiliepimų, nesiūlyti atlygio už atsiliepimus ir nefiltruoti klientų pagal jų pasitenkinimą (angl. review gating).",
            "Prieš skelbiant peržiūrėti ir patvirtinti kiekvieną AI sugeneruotą juodraštį; už paskelbtą turinį atsako Klientas.",
            "Laikytis Google ir kitų platformų taisyklių bei taikomų teisės aktų, įskaitant BDAR ir vartotojų teisių apsaugos reikalavimus.",
            "Nebandyti pažeisti platformos saugumo ar gauti prieigos prie kitų klientų duomenų.",
          ],
        },
        { heading: "4. Garantijų ribojimas", paragraphs: ["Negarantuojame konkretaus įvertinimo, atsiliepimų skaičiaus ar verslo rezultatų. Rodikliai skaičiuojami iš Kliento pateiktų duomenų; įverčiai (pvz., temų analizė) yra apytiksliai ir taip pažymėti."] },
        { heading: "5. Trečiųjų šalių paslaugos", paragraphs: ["Google Business Profile integracija veikia tik gavus oficialią Google prieigą ir Kliento leidimą. Google Maps duomenų nenuskaitome. Už trečiųjų šalių paslaugų veikimą neatsakome."] },
        { heading: "6. Intelektinė nuosavybė", paragraphs: ["Platforma ir jos turinys priklauso mums. Kliento duomenys ir jo sukurtas turinys priklauso Klientui; suteikiate mums teisę juos tvarkyti tik tiek, kiek reikia paslaugai teikti."] },
        { heading: "7. Atsakomybės ribojimas", paragraphs: ["Kiek leidžia teisės aktai, mūsų atsakomybė ribojama Kliento per paskutinius 12 mėnesių sumokėta suma. Neatsakome už netiesioginius nuostolius ir negautą pelną."] },
        { heading: "8. Sutarties nutraukimas", paragraphs: ["Klientas gali bet kada nutraukti naudojimąsi paslauga ir ištrinti paskyrą. Mes galime sustabdyti paskyrą, jei šiurkščiai pažeidžiamos šios sąlygos."] },
        { heading: "9. Taikoma teisė", paragraphs: ["Taikoma Lietuvos Respublikos teisė. Ginčai sprendžiami derybomis, o nepavykus – Lietuvos Respublikos teismuose. Vartotojai taip pat gali kreiptis į Valstybinę vartotojų teisių apsaugos tarnybą (vvtat.lrv.lt)."] },
      ],
    },
    cookies: {
      title: "Slapukų politika",
      description: "Kokius slapukus naudoja LocalPulse.",
      sections: [
        { heading: "1. Ką naudojame", paragraphs: ["Naudojame tik būtinuosius slapukus. Jiems nereikia sutikimo pagal Elektroninių ryšių įstatymo 61 str., nes be jų paslauga negalėtų veikti."] },
        {
          heading: "2. Slapukų sąrašas",
          items: [
            "sb-*-auth-token – prisijungimo sesija (Supabase). Galioja iki atsijungimo arba sesijos pabaigos.",
            "lp_business – pasirinkto verslo identifikatorius valdymo skyde. Galioja 1 metus.",
            "lp_cookie_notice (vietinė saugykla) – įsimena, kad uždarėte slapukų pranešimą.",
          ],
        },
        { heading: "3. Analitika ir reklama", paragraphs: ["Analitikos, reklamos ar trečiųjų šalių sekimo slapukų nenaudojame. Jei tai pasikeis, prieš įjungdami paprašysime jūsų sutikimo."] },
        { heading: "4. Valdymas", paragraphs: ["Slapukus galite ištrinti naršyklės nustatymuose, tačiau tada būsite atjungti nuo paskyros."] },
      ],
    },
    "subscription-policy": {
      title: "Prenumeratos ir atsisakymo sąlygos",
      description: "Kaip veikia LocalPulse prenumeratos, atnaujinimas ir atšaukimas.",
      sections: [
        { heading: "1. Planai ir kainos", paragraphs: ["Planai: Starter – 19 €/mėn., Growth – 49 €/mėn., Pro – 99 €/mėn. PVM taikomas pagal galiojančius teisės aktus. Aktualios kainos skelbiamos puslapyje „Kainos“."] },
        { heading: "2. Mokėjimas ir automatinis atnaujinimas", paragraphs: ["Mokama iš anksto kas mėnesį per Stripe. Prenumerata automatiškai atsinaujina kiekvieno mėnesio laikotarpio pabaigoje, kol jos neatšaukiate. Sąskaitos pateikiamos klientų portale."] },
        { heading: "3. Plano keitimas", paragraphs: ["Planą galite pakeisti bet kada klientų portale. Keičiant planą, kaina perskaičiuojama proporcingai likusiam laikotarpiui, kaip nurodo Stripe."] },
        {
          heading: "4. Atšaukimas",
          items: [
            "Prenumeratą atšaukiate patys: Valdymo skydas → Prenumerata → „Valdyti prenumeratą“ → „Atšaukti“.",
            "Atšaukta prenumerata galioja iki apmokėto laikotarpio pabaigos; vėliau mokesčiai nebeimami.",
            `Jei negalite atšaukti per portalą, parašykite ${c.email} – atšauksime per 2 darbo dienas.`,
          ],
        },
        { heading: "5. Grąžinimai", paragraphs: ["Už nepilną mėnesį pinigai negrąžinami, išskyrus atvejus, kai to reikalauja teisės aktai arba paslauga nebuvo suteikta dėl mūsų kaltės."] },
        { heading: "6. Vartotojų teisė atsisakyti sutarties", paragraphs: ["Jei esate vartotojas (fizinis asmuo, veikiantis ne verslo tikslais), turite teisę per 14 dienų nuo sutarties sudarymo atsisakyti sutarties nenurodydami priežasties. Jei prašote pradėti teikti paslaugą anksčiau, sumokate už iki atsisakymo suteiktas paslaugas proporcingai."] },
        { heading: "7. Nesumokėjimas", paragraphs: ["Nepavykus nuskaityti mokėjimo, Stripe bandys pakartotinai. Nesumokėjus per 14 dienų, mokamos funkcijos gali būti apribotos; duomenys neištrinami be atskiro įspėjimo."] },
        { heading: "8. Kainų pakeitimai", paragraphs: ["Apie kainų pakeitimus informuosime bent prieš 30 dienų. Pakeitimas taikomas nuo kito atsiskaitymo laikotarpio; galite atšaukti prenumeratą prieš jam įsigaliojant."] },
      ],
    },
  };
}

function en(c: C): Record<LegalSlug, LegalDocument> {
  const controller = c.prelaunch
    ? `the LocalPulse project operator${c.owner ? ` ${c.owner}` : ""} (a natural person; the project is in a pre-launch testing phase and no business is registered yet), email ${c.email}${c.phone ? `, phone ${c.phone}` : ""}`
    : `${c.name}, company code ${c.code}, VAT code ${c.vat}, registered address ${c.address}, email ${c.email}`;
  return {
    privacy: {
      title: "Privacy policy",
      description: "How LocalPulse processes personal data under the GDPR.",
      sections: [
        { heading: "1. Data controller", paragraphs: [`The data controller is ${controller} ("we"). For data protection questions write to ${c.dpo}.`] },
        {
          heading: "2. What we process and why",
          items: [
            "Account data (name, email, password hash) — to provide the service under contract (GDPR Art. 6(1)(b)).",
            "Business data (name, category, city, website, contact email, Google links) — to provide the service.",
            "Review data you import (reviewer display name, rating, text, date) — to provide the service; for this data you are the controller and we act as your processor.",
            "Billing data (subscription status, Stripe customer ID). We do not store card data — Stripe handles it.",
            "Audit and contact form data (name, email, phone, message) — to answer your request (Art. 6(1)(b)) and our legitimate interest (Art. 6(1)(f)).",
            "Technical and security data (IP address for rate limiting, activity log) — legitimate interest in security.",
            "Public business contact data of prospective customers (business name, public business email, website, source) — legitimate interest in manually offering our service; you can object at any time and will be added to our suppression list.",
          ],
        },
        {
          heading: "3. Recipients and processors",
          paragraphs: ["We only share data with processors necessary to provide the service, under data processing agreements:"],
          items: [
            "Supabase (database and authentication; EU region recommended).",
            "Vercel (hosting).",
            "Stripe (payments and invoices).",
            "Resend (transactional email).",
            "Anthropic (AI reply drafts — only the review text, rating and business name are sent).",
            "Google (only if you connect the Google Business Profile integration).",
          ],
        },
        { heading: "4. Transfers outside the EEA", paragraphs: ["Where a processor handles data outside the EEA we rely on the European Commission's standard contractual clauses or other safeguards under Chapter V of the GDPR."] },
        {
          heading: "5. Retention",
          items: [
            "Account and business data — while the account is active; deleted immediately on account deletion and from backups within 30 days.",
            "Accounting records (invoices) — 10 years as required by the Lithuanian Law on Accounting.",
            "Audit and contact requests — 12 months after the last communication.",
            "Support tickets — 24 months.",
            "Activity log — 12 months.",
            "Prospect data — until objection or 12 months without contact; the suppression list is kept to honour your objection.",
          ],
        },
        {
          heading: "6. Your rights",
          paragraphs: [
            "You have the right to access, rectify and erase your data, restrict processing, object, receive your data in a portable format and withdraw consent. You can delete your account yourself under “Account”.",
            `Send requests to ${c.dpo}. We reply within one month. You may also lodge a complaint with the State Data Protection Inspectorate of Lithuania (vdai.lrv.lt).`,
          ],
        },
        { heading: "7. Security", paragraphs: ["We use encrypted connections (HTTPS), row-level access control between businesses, server-only secret keys, rate limiting and access logs."] },
        { heading: "8. Automated decisions", paragraphs: ["We do not make decisions with legal effects based solely on automated processing. AI drafts are always reviewed and approved by a person."] },
        { heading: "9. Changes", paragraphs: ["We will notify you of material changes by email or in the platform."] },
      ],
    },
    terms: {
      title: "Terms of service",
      description: "Terms for using the LocalPulse platform.",
      sections: [
        { heading: "1. Parties", paragraphs: [`The service is provided by ${controller}. These terms apply to every user of the platform (the "Customer").`] },
        { heading: "2. The service", paragraphs: ["LocalPulse is software as a service for online review and reputation management: review import and analysis, QR code creation, AI reply drafts, reports and related services according to the selected plan."] },
        {
          heading: "3. Customer obligations",
          items: [
            "Provide accurate information and keep login credentials safe.",
            "Not publish fake reviews, offer incentives for reviews or filter customers by satisfaction (review gating).",
            "Review and approve every AI-generated draft before publishing; the Customer is responsible for published content.",
            "Comply with Google's and other platforms' policies and applicable law, including the GDPR and consumer protection rules.",
            "Not attempt to breach platform security or access other customers' data.",
          ],
        },
        { heading: "4. No guarantees", paragraphs: ["We do not guarantee any rating, review count or business result. Metrics are calculated from data supplied by the Customer; estimates (e.g. theme analysis) are approximate and labelled as such."] },
        { heading: "5. Third-party services", paragraphs: ["The Google Business Profile integration only works once official Google access and the Customer's authorisation exist. We do not scrape Google Maps. We are not responsible for third-party services."] },
        { heading: "6. Intellectual property", paragraphs: ["The platform and its content belong to us. Customer data and content belong to the Customer; you grant us the right to process them only as needed to provide the service."] },
        { heading: "7. Limitation of liability", paragraphs: ["To the extent permitted by law, our liability is limited to the amount paid by the Customer in the preceding 12 months. We are not liable for indirect losses or lost profits."] },
        { heading: "8. Termination", paragraphs: ["The Customer may stop using the service and delete the account at any time. We may suspend an account for serious breaches of these terms."] },
        { heading: "9. Governing law", paragraphs: ["Lithuanian law applies. Disputes are resolved by negotiation and, failing that, by the courts of the Republic of Lithuania. Consumers may also contact the State Consumer Rights Protection Authority (vvtat.lrv.lt)."] },
      ],
    },
    cookies: {
      title: "Cookie policy",
      description: "Which cookies LocalPulse uses.",
      sections: [
        { heading: "1. What we use", paragraphs: ["We only use strictly necessary cookies. They do not require consent under Art. 61 of the Lithuanian Law on Electronic Communications because the service cannot work without them."] },
        {
          heading: "2. Cookie list",
          items: [
            "sb-*-auth-token — sign-in session (Supabase). Valid until sign-out or session expiry.",
            "lp_business — selected business in the dashboard. Valid for 1 year.",
            "lp_cookie_notice (local storage) — remembers that you dismissed the cookie notice.",
          ],
        },
        { heading: "3. Analytics and advertising", paragraphs: ["We do not use analytics, advertising or third-party tracking cookies. If that changes, we will ask for your consent first."] },
        { heading: "4. Managing cookies", paragraphs: ["You can delete cookies in your browser settings, but you will be signed out."] },
      ],
    },
    "subscription-policy": {
      title: "Subscription and cancellation policy",
      description: "How LocalPulse subscriptions, renewals and cancellations work.",
      sections: [
        { heading: "1. Plans and prices", paragraphs: ["Plans: Starter — €19/month, Growth — €49/month, Pro — €99/month. VAT applies according to applicable law. Current prices are shown on the Pricing page."] },
        { heading: "2. Payment and automatic renewal", paragraphs: ["Payment is made monthly in advance via Stripe. Subscriptions renew automatically at the end of each monthly period until cancelled. Invoices are available in the customer portal."] },
        { heading: "3. Changing plans", paragraphs: ["You can change plans at any time in the customer portal. Prices are prorated for the remaining period as calculated by Stripe."] },
        {
          heading: "4. Cancellation",
          items: [
            "Cancel yourself: Dashboard → Subscription → “Manage subscription” → “Cancel”.",
            "A cancelled subscription remains active until the end of the paid period; no further charges are made.",
            `If you cannot cancel in the portal, email ${c.email} — we will cancel within 2 business days.`,
          ],
        },
        { heading: "5. Refunds", paragraphs: ["Partial months are not refunded unless required by law or the service was not provided due to our fault."] },
        { heading: "6. Consumer right of withdrawal", paragraphs: ["If you are a consumer (a natural person acting outside business purposes) you may withdraw from the contract within 14 days without giving a reason. If you ask us to start the service earlier, you pay proportionally for the service provided until withdrawal."] },
        { heading: "7. Non-payment", paragraphs: ["If a payment fails, Stripe will retry. If unpaid after 14 days, paid features may be restricted; data is not deleted without separate notice."] },
        { heading: "8. Price changes", paragraphs: ["We will announce price changes at least 30 days in advance. Changes apply from the next billing period; you may cancel before they take effect."] },
      ],
    },
  };
}
