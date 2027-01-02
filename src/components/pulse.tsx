"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import type { Arrival } from "@/lib/traffic";

const KEY = "eh_from";
const MONTH = 30 * 86_400_000;
/** People who ask not to be followed are left out completely. */
const quiet = () => navigator.doNotTrack === "1" || (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

let came: Arrival | undefined;
/** How this tab was opened. Read once, because moving between pages keeps the old referrer. */
function arrival(): Arrival {
  if (came) return came;
  const q = new URLSearchParams(location.search);
  const get = (k: string) => q.get(k)?.slice(0, 200) || undefined;
  const click = ["gclid", "ttclid"].find((k) => q.has(k));
  let ref: string | undefined;
  try { ref = document.referrer && new URL(document.referrer).host !== location.host ? document.referrer.slice(0, 900) : undefined; } catch { /* No usable address. */ }
  return (came = { ref, source: get("utm_source"), medium: get("utm_medium"), campaign: get("utm_campaign"), click });
}
/** The visit that brought someone here, kept for a month. A named source replaces a direct one. */
function first(now: Arrival): Arrival {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? "null") as { at: number; from: Arrival } | null;
    const fresh = kept && Date.now() - kept.at < MONTH;
    if (fresh && !(now.source || now.click || now.ref)) return kept.from;
    localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), from: now }));
  } catch { /* Storage can be closed. The visit still counts. */ }
  return now;
}
export function pulse(tried = false) {
  if (quiet()) return;
  const now = arrival();
  const body = JSON.stringify({ path: location.pathname, now, first: first(now), ...(tried && { tried }) });
  navigator.sendBeacon?.("/api/pulse", new Blob([body], { type: "application/json" }));
}

/** Tells the site's own studio that a page was opened. Nothing goes to another company. */
export function Pulse() {
  const path = usePathname();
  useEffect(() => { if (!/^\/\w+\/admin(\/|$)/.test(path)) pulse(); }, [path]);
  return null;
}
