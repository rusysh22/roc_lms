"use client";
import { useEffect, useRef } from "react";
import { useViewerId } from "@/components/viewer";

/**
 * Keeps unfinished work in this tab, so a reload or another language never throws it away.
 * `restore` runs once after the page appears, only when something was kept.
 */
export function useDraft<T>(name: string, value: T, restore: (kept: T) => void) {
  const key = `eh_draft:${useViewerId() ?? "guest"}:${name}`;
  const last = useRef(value);
  const back = useRef(restore);
  useEffect(() => {
    try {
      const kept = sessionStorage.getItem(key);
      if (kept) back.current(JSON.parse(kept) as T);
    } catch { /* Private windows may refuse storage. */ }
  }, [key]);
  useEffect(() => {
    if (last.current === value) return;
    last.current = value;
    try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* See above. */ }
  }, [key, value]);
}
