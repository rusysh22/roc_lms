"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Children, useRef, useState } from "react";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import { useLocale } from "./locale";
import { Button } from "./ui";

/** No list grows without end: a fixed number per page, and the page bar below it. */
export function usePages(count: number, size: number) {
  const [at, setAt] = useState(0);
  const pages = Math.max(1, Math.ceil(count / size));
  const page = Math.min(at, pages - 1);
  return { page, pages, from: page * size, to: Math.min(count, (page + 1) * size), go: setAt };
}
export type Pages = ReturnType<typeof usePages>;

export function Pager({ page, pages, go, className, onGo }: Pages & { className?: string; onGo?: () => void }) {
  const { t } = useLocale();
  if (pages < 2) return null;
  const move = (n: number) => { go(n); onGo?.(); };
  // First, last, and the neighbours of the current page.
  const near = Array.from({ length: pages }, (_, i) => i).filter((i) => pages <= 5 || i === 0 || i === pages - 1 || Math.abs(i - page) <= 1);
  return (
    <nav aria-label={t.ui.pages} className={cn("flex items-center justify-center gap-1.5", className)}>
      <Button type="button" variant="outline" size="icon" aria-label={t.ui.prevPage} disabled={!page} onClick={() => move(page - 1)}><ChevronLeft aria-hidden="true" /></Button>
      {near.map((i, n) => (
        <button key={i} type="button" aria-current={i === page ? "page" : undefined} aria-label={fill(t.ui.pageOf, { n: i + 1, total: pages })} onClick={() => move(i)}
          className={cn("flex size-11 items-center justify-center rounded-md font-bold tabular-nums hover:bg-muted aria-[current=page]:bg-foreground aria-[current=page]:text-background", n > 0 && i - near[n - 1] > 1 && "ml-5")}>{i + 1}</button>
      ))}
      <Button type="button" variant="outline" size="icon" aria-label={t.ui.nextPage} disabled={page === pages - 1} onClick={() => move(page + 1)}><ChevronRight aria-hidden="true" /></Button>
    </nav>
  );
}

/** Pages through children made on the server. */
export function Paged({ size, as: Tag = "ul", className, children }: { size: number; as?: "ul" | "ol" | "div"; className?: string; children: React.ReactNode }) {
  const list = Children.toArray(children);
  const p = usePages(list.length, size);
  const top = useRef<HTMLDivElement>(null);
  return (
    <div ref={top} className="scroll-mt-24">
      <Tag key={p.page} className={cn("stagger", className)}>{list.slice(p.from, p.to)}</Tag>
      <Pager {...p} className="mt-6" onGo={() => { if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ block: "start" }); }} />
    </div>
  );
}

/** Long lists scroll in their own frame, so the title and the filters stay in view. */
export const ScrollBox = ({ className, ...props }: React.ComponentProps<"div">) => <div data-scroll-box="" className={cn("scroll-box relative", className)} {...props} />;
