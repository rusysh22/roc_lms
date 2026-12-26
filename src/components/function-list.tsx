"use client";
import { Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { topicIds, type TopicId } from "@/content/types";
import { useLocale } from "./locale";

export function FunctionList({ items }: { items: { name: string; topic: TopicId; what: string }[] }) {
  const { locale, t } = useLocale();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const found = items.filter((i) => `${i.name} ${i.what}`.toLowerCase().includes(q));
  return (
    <>
      <label className="relative block max-w-md">
        <span className="sr-only">{t.functions.search}</span>
        <Search aria-hidden="true" className="absolute top-3 left-3 size-5 text-muted-foreground" />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.functions.search} className="field pl-10" />
      </label>
      {!found.length && <p className="mt-8 text-muted-foreground">{t.functions.none}</p>}
      <div className="mt-8 space-y-10">
        {topicIds.map((id) => {
          const list = found.filter((i) => i.topic === id);
          return list.length > 0 && (
            <section key={id}>
              <h2 className="text-xl">{t.topics[id]}</h2>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {list.map((i) => (
                  <li key={i.name} className="flex"><Link href={`/${locale}/functions/${i.name.toLowerCase()}`} className="panel w-full p-4 transition-colors hover:border-foreground"><span className="mono block font-bold text-primary-text">{i.name}</span><span className="mt-1 block font-medium">{i.what}</span></Link></li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
