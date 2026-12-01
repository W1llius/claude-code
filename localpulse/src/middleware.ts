import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { splitLocale, localePath } from "@/i18n/config";

const PROTECTED = ["/dashboard", "/onboarding", "/admin"];
const AUTH_PAGES = ["/login", "/register"];

function matches(path: string, prefixes: string[]) {
  return prefixes.some((p) => path === p || path.startsWith(`${p}/`));
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // Canonical URLs: Lithuanian has no prefix.
  if (pathname === "/lt" || pathname.startsWith("/lt/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(url, 308);
  }

  const { locale, path } = splitLocale(pathname);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-locale", locale);
  requestHeaders.set("x-pathname", path);

  const build = () => {
    if (locale === "en") return NextResponse.next({ request: { headers: requestHeaders } });
    const url = request.nextUrl.clone();
    url.pathname = `/lt${path === "/" ? "" : path}`;
    return NextResponse.rewrite(url, { request: { headers: requestHeaders } });
  };

  let response = build();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  let userId: string | null = null;

  if (supabaseUrl && supabaseKey) {
    const supabase = createServerClient(supabaseUrl, supabaseKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          requestHeaders.set("cookie", request.cookies.toString());
          response = build();
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });
    const { data } = await supabase.auth.getUser();
    userId = data.user?.id ?? null;
  }

  if (!userId && matches(path, PROTECTED)) {
    const url = request.nextUrl.clone();
    url.pathname = localePath(locale, "/login");
    url.search = `?next=${encodeURIComponent(localePath(locale, path) + search)}`;
    return NextResponse.redirect(url);
  }
  if (userId && matches(path, AUTH_PAGES)) {
    const url = request.nextUrl.clone();
    url.pathname = localePath(locale, "/dashboard");
    url.search = "";
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/((?!api|auth|_next/static|_next/image|favicon.ico|icon.svg|apple-icon|opengraph-image|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|ttf|woff2?)$).*)"],
};
