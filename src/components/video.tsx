"use client";
import { Play } from "lucide-react";
import { useState } from "react";
import type { Cover } from "@/content/types";
import { cn } from "@/lib/cn";
import { useLocale } from "./locale";

/** YouTube loads only after a click, which keeps the page light and private. */
export function Video({ id, title, color = "forest", className }: { id: string; title: string; color?: Cover; className?: string }) {
  const { t } = useLocale();
  const [on, setOn] = useState(false);
  return (
    <div data-color={color} className={cn("cover aspect-video overflow-hidden rounded-lg", className)}>
      {on ? (
        <iframe className="size-full" src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1`} title={title} allow="autoplay; encrypted-media; fullscreen" />
      ) : (
        <button type="button" onClick={() => setOn(true)} aria-label={`${t.lesson.video}: ${title}`} className="group flex size-full flex-col items-center justify-center gap-4 p-6 text-center text-lg leading-snug font-bold sm:text-2xl">
          <span className="flex size-16 items-center justify-center rounded-full bg-white text-[#0b2e1b] shadow-xl transition-transform group-hover:scale-110 sm:size-20"><Play aria-hidden="true" className="ml-1 size-7 fill-current sm:size-9" /></span>
          <span className="max-w-lg text-balance">{title}</span>
        </button>
      )}
    </div>
  );
}
