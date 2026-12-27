"use client";
import { Check, Lock, Search, Trophy } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { topicIds, type Level, type TopicId } from "@/content/types";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import { Combo, Segmented, Switch } from "./controls";
import { Flow } from "./flow";
import { useLocale } from "./locale";
import { Pager, usePages } from "./pager";
import { Button } from "./ui";

type Item = { id: string; fn: string; topic: TopicId; level: Level; title: string; names: string[]; points: number; solved: boolean; locked: boolean };

export function PracticeList({ items }: { items: Item[] }) {
  const { locale, t } = useLocale();
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState<Level | "all">("all");
  const [open, setOpen] = useState(false);
  const p = t.practice;
  const q = query.trim().toLowerCase();
  const found = items.filter((i) => (!topic || i.topic === topic) && (level === "all" || i.level === level) && (!open || !i.solved) && (!q || `${i.title} ${i.fn} ${i.names.join(" ")}`.toLowerCase().includes(q)));
  const pages = usePages(found.length, 12);
  const first = <T,>(set: (v: T) => void) => (v: T) => { set(v); pages.go(0); };
  const count = (list: Item[]) => `${list.filter((i) => i.solved).length} / ${list.length}`;
  const topics = [{ value: "", label: p.allTopics, note: count(items) }, ...topicIds.map((k) => ({ value: k as string, label: t.topics[k], note: count(items.filter((i) => i.topic === k)) }))];
  return (
    <>
      <div className="panel grid items-center gap-3 p-3 md:grid-cols-[1fr_17rem]">
        <label className="relative block">
          <span className="sr-only">{p.search}</span>
          <Search aria-hidden="true" className="absolute top-3 left-3 size-5" />
          <input type="search" value={query} onChange={(e) => first(setQuery)(e.target.value)} placeholder={p.search} className="field pl-10" />
        </label>
        <Combo hideLabel label={p.topic} value={topic} onChange={first(setTopic)} options={topics} />
        <Segmented label={p.level} value={level} onChange={first(setLevel)} className="md:justify-self-start" options={[{ value: "all", label: p.everything }, ...(Object.keys(t.levels) as Level[]).map((l) => ({ value: l, label: t.levels[l] }))]} />
        <Switch checked={open} onChange={first(setOpen)} label={p.open} className="px-1 md:justify-self-end" />
      </div>
      <p aria-live="polite" className="mt-5 font-bold">{fill(p.found, { n: found.length })}</p>
      {!found.length && <div className="mt-8"><p>{t.practice.none}</p><Button variant="outline" className="mt-3" onClick={() => { setQuery(""); setTopic(""); setLevel("all"); setOpen(false); }}>{t.practice.reset}</Button></div>}
      <Flow as="ul" className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {found.slice(pages.from, pages.to).map((i) => (
          <li key={i.id} className="flex">
            <Link href={`/${locale}/practice/${i.id}`} className={cn("panel flex w-full gap-4 p-4 transition-[transform,border-color] hover:-translate-y-0.5 hover:border-foreground", i.solved && "border-primary bg-primary-soft")}>
              <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-sm", i.solved ? "bg-primary text-primary-foreground" : i.locked ? "bg-muted" : "border-2 border-border-strong")}>
                {i.solved ? <Check className="size-6" aria-label={t.done} /> : i.locked && <Lock className="size-5" aria-label={t.paid} />}
              </span>
              <span className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                <span className="text-[1.0625rem] leading-snug font-bold">{i.title}</span>
                <span className="flex items-center gap-2 text-sm font-semibold"><span className="mono truncate rounded-sm bg-primary-soft px-2 py-0.5 text-xs text-primary-text">{i.level === "case" ? i.names.slice(0, 2).join(", ") : i.fn}</span><span className="shrink-0 rounded-sm bg-muted px-2 py-0.5">{t.levels[i.level]}</span><span className="ml-auto flex shrink-0 items-center gap-1 text-points tabular-nums"><Trophy aria-label={t.points} className="size-4" />{i.points}</span></span>
              </span>
            </Link>
          </li>
        ))}
      </Flow>
      <Pager {...pages} className="mt-6" />
    </>
  );
}
