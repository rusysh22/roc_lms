"use client";
import { Lock, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { topicIds, type TopicId } from "@/content/types";
import { useLocale } from "./locale";
import { Combo } from "./controls";
import { Flow } from "./flow";
import { Pager, usePages } from "./pager";

export function FunctionList({ items }: { items: { name: string; topic: TopicId; what: string; locked: boolean }[] }) {
  const { locale, t } = useLocale();
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("");
  const q = query.trim().toLowerCase();
  const found = topicIds.flatMap((id) => items.filter((i) => i.topic === id && (!topic || id === topic) && `${i.name} ${i.what}`.toLowerCase().includes(q))).sort((a, b) => Number(a.locked) - Number(b.locked));
  const pages = usePages(found.length, 12);
  return (
    <>
      <div className="panel grid gap-3 p-3 md:grid-cols-[1fr_17rem]">
        <label className="relative block">
          <span className="sr-only">{t.functions.search}</span>
          <Search aria-hidden="true" className="absolute top-3 left-3 size-5 text-muted-foreground" />
          <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); pages.go(0); }} placeholder={t.functions.search} className="field pl-10" />
        </label>
        <Combo hideLabel label={t.practice.topic} value={topic} onChange={(v) => { setTopic(v); pages.go(0); }} options={[{ value: "", label: t.practice.allTopics, note: String(items.length) }, ...topicIds.map((id) => ({ value: id as string, label: t.topics[id], note: String(items.filter((i) => i.topic === id).length) }))]} />
      </div>
      {!found.length && <p className="mt-8 text-muted-foreground">{t.functions.none}</p>}
      <Flow as="ul" className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {found.slice(pages.from, pages.to).map((i) => (
          <li key={i.name} className="flex"><Link href={`/${locale}/functions/${i.name.toLowerCase()}`} className="panel flex w-full flex-col gap-1 p-4 transition-colors hover:border-foreground"><span className="flex items-baseline justify-between gap-3"><span className={i.locked ? "mono font-bold text-muted-foreground" : "mono font-bold text-primary-text"}>{i.name}</span>{i.locked ? <span className="flex items-center gap-1 text-sm font-semibold text-points"><Lock aria-hidden="true" className="size-4" />{t.paid}</span> : <span className="text-sm text-muted-foreground">{t.topics[i.topic]}</span>}</span><span className="font-medium">{i.what}</span></Link></li>
        ))}
      </Flow>
      <Pager {...pages} className="mt-6" />
    </>
  );
}
