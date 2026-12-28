"use client";
import { Play } from "lucide-react";
import Image from "next/image";
import { useCallback, useState } from "react";
import type { Cover } from "@/content/types";
import { cn } from "@/lib/cn";
import { useLocale } from "./locale";

/** A picture that steps aside when it cannot be loaded, also when that happened before the page was ready. */
export function usePicture(src?: string) {
  const [bad, setBad] = useState("");
  const check = useCallback((el: HTMLImageElement | null) => { if (el?.complete && !el.naturalWidth) setBad(el.getAttribute("src") ?? ""); }, []);
  return [Boolean(src) && bad !== src, { alt: "", ref: check, onError: () => setBad(src ?? "") }] as const;
}

/** YouTube loads only after a click, which keeps the page light and private. */
export function Video({ id, title, color = "forest", className, poster, onPlay }: { id: string; title: string; color?: Cover; className?: string; poster?: string; onPlay?: () => void }) {
  const { t } = useLocale();
  const [on, setOn] = useState(false);
  const [shown, image] = usePicture(poster);
  return (
    <div data-color={color} className={cn("cover aspect-video overflow-hidden rounded-lg", className)}>
      {on ? (
        <iframe className="size-full" src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1`} title={title} allow="autoplay; encrypted-media; fullscreen" />
      ) : (
        <button type="button" onClick={() => { setOn(true); onPlay?.(); }} aria-label={`${t.lesson.video}: ${title}`} className="group relative flex size-full flex-col items-center justify-center gap-4 p-6 text-center text-lg leading-snug font-bold sm:text-2xl">
          {shown && poster && <Image {...image} src={poster} unoptimized fill loading="eager" className="object-cover" />}
          <span className="relative flex size-16 items-center justify-center rounded-full bg-white text-[#0b2e1b] shadow-xl transition-transform group-hover:scale-110 sm:size-20"><Play aria-hidden="true" className="ml-1 size-7 fill-current sm:size-9" /></span>
          {!shown && <span className="max-w-lg text-balance">{title}</span>}
        </button>
      )}
    </div>
  );
}
