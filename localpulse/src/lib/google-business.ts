import "server-only";
import { siteConfig } from "@/config/site";

/**
 * Google Business Profile API integration.
 *
 * DISABLED unless FEATURE_GOOGLE_BUSINESS_PROFILE=true and OAuth credentials
 * exist (see isGoogleBusinessEnabled). Access to the Business Profile APIs must
 * be requested from Google and approved before enabling. This module never
 * scrapes Google Maps and never simulates a connection: every call goes to the
 * official API and surfaces real errors.
 */
export const GBP_SCOPE = "https://www.googleapis.com/auth/business.manage";

export function googleRedirectUri() {
  return `${siteConfig.url}/api/google/oauth/callback`;
}

export function buildGoogleAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: googleRedirectUri(),
    response_type: "code",
    scope: GBP_SCOPE,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

export async function exchangeCode(code: string): Promise<{ refresh_token?: string; access_token: string }> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: googleRedirectUri(),
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) throw new Error(`Google token exchange failed (${res.status})`);
  return res.json();
}

export async function refreshAccessToken(refreshToken: string): Promise<string> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) throw new Error(`Google token refresh failed (${res.status})`);
  return (await res.json()).access_token;
}

export interface GoogleReview {
  reviewId: string;
  reviewer?: { displayName?: string };
  starRating?: "ONE" | "TWO" | "THREE" | "FOUR" | "FIVE";
  comment?: string;
  createTime?: string;
}

const STAR: Record<string, number> = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };
export function starToNumber(s: string | undefined): number | null {
  return s ? (STAR[s] ?? null) : null;
}

/** Lists reviews for `accounts/{a}/locations/{l}` via the official v4 reviews endpoint. */
export async function listReviews(accessToken: string, locationName: string): Promise<GoogleReview[]> {
  if (!/^accounts\/\d+\/locations\/\d+$/.test(locationName)) throw new Error("Invalid location name");
  const res = await fetch(`https://mybusiness.googleapis.com/v4/${locationName}/reviews?pageSize=50`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`Google reviews request failed (${res.status})`);
  const json = await res.json();
  return json.reviews ?? [];
}

/** Publishes an approved reply. Only called after human approval. */
export async function publishReply(accessToken: string, locationName: string, reviewId: string, comment: string) {
  if (!/^accounts\/\d+\/locations\/\d+$/.test(locationName)) throw new Error("Invalid location name");
  const res = await fetch(
    `https://mybusiness.googleapis.com/v4/${locationName}/reviews/${encodeURIComponent(reviewId)}/reply`,
    {
      method: "PUT",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ comment }),
    },
  );
  if (!res.ok) throw new Error(`Google reply request failed (${res.status})`);
}
