"use client";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown } from "lucide-react";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import { Segmented } from "../controls";
import { Button } from "../ui";
import { useCms } from "./fields";

/** Parts of every table in the studio, so sorting and paging look and work the same everywhere. */
export function SortHead({ label, dir, onClick, className, end }: { label: string; dir: "asc" | "desc" | null; onClick: () => void; className?: string; end?: boolean }) {
  const Icon = !dir ? ChevronsUpDown : dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <th scope="col" aria-sort={dir ? (dir === "asc" ? "ascending" : "descending") : "none"} className={cn("p-0", className)}>
      <button type="button" onClick={onClick} className={cn("flex min-h-12 w-full items-center gap-1.5 px-3 font-bold hover:text-primary-text", end && "justify-end", dir ? "text-primary-text" : "text-muted-foreground")}>{label}<Icon aria-hidden="true" className="size-4 shrink-0" /></button>
    </th>
  );
}

export function TablePager<S extends number>({ page, pages, size, sizes, onPage, onSize }: { page: number; pages: number; size: S; sizes: readonly S[]; onPage: (n: number) => void; onSize: (n: S) => void }) {
  const { c, locale } = useCms();
  const l = c.learners;
  const num = (n: number) => n.toLocaleString(locale === "id" ? "id-ID" : "en-GB");
  return (
    <nav aria-label={l.pages} className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <Segmented label={l.perPage} value={String(size)} onChange={(v) => onSize(Number(v) as S)} options={sizes.map((s) => ({ value: String(s), label: s, name: fill(l.sizeOf, { n: s }) }))} />
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" aria-label={l.prev} disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft aria-hidden="true" /></Button>
        <span className="px-1 font-semibold tabular-nums">{fill(l.pageOf, { n: num(page), total: num(pages) })}</span>
        <Button variant="outline" size="icon" aria-label={l.next} disabled={page >= pages} onClick={() => onPage(page + 1)}><ChevronRight aria-hidden="true" /></Button>
      </div>
    </nav>
  );
}
