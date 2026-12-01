"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const KEY = "lp_cookie_notice";

export function CookieBanner({ text, more, ok, href }: { text: string; more: string; ok: string; href: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      setShow(localStorage.getItem(KEY) !== "1");
    } catch {
      setShow(true);
    }
  }, []);
  if (!show) return null;
  return (
    <div role="region" aria-label="Cookies" className="no-print fixed inset-x-3 bottom-3 z-40 mx-auto max-w-xl rounded-lg border border-line bg-white p-4 shadow-lg sm:inset-x-auto sm:right-4">
      <p className="text-sm text-forest/85">
        {text}{" "}
        <Link href={href} className="underline underline-offset-2">
          {more}
        </Link>
      </p>
      <div className="mt-3 flex justify-end">
        <Button
          size="sm"
          onClick={() => {
            try {
              localStorage.setItem(KEY, "1");
            } catch {}
            setShow(false);
          }}
        >
          {ok}
        </Button>
      </div>
    </div>
  );
}
