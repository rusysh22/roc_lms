"use client";
import { Search } from "lucide-react";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import type { Course, L } from "@/content/types";
import { fill } from "@/i18n/messages";
import { moveCourse, setAccess, setCourseLive, setExerciseLive } from "@/server/cms-actions";
import { Cover } from "../cover";
import { Switch } from "../controls";
import { ask, toast } from "../feedback";
import { Flow, shift } from "../flow";
import { Pager, ScrollBox, usePages } from "../pager";
import { Move, useCms, useProblem, type Status } from "./fields";

type Saved = { ok: true } | { ok: false; code: string; where?: string };
/** Live or hidden, switched right in the list. */
export function LiveSwitch({ status, name, save }: { status: Status; name: string; save: (on: boolean) => Promise<Saved> }) {
  const { c } = useCms();
  const problem = useProblem();
  const [pending, start] = useTransition();
  const on = status === "PUBLISHED";
  return <Switch checked={on} disabled={pending} hideLabel label={`${c.status.PUBLISHED}: ${name}`} onChange={(next) => start(async () => {
    const r = await save(next).catch(() => null);
    if (!r?.ok) return problem(r);
    toast("success", fill(next ? c.editor.live : c.editor.hidden, { name }));
  })} />;
}

export function CourseRows({ items: saved }: { items: { slug: string; title: L; color: Course["color"]; cover: string; kind: Course["kind"]; lessons: number; status: Status }[] }) {
  const { c, locale } = useCms();
  const [, start] = useTransition();
  const [items, reorder] = useOptimistic(saved, (list, [from, to]: [number, number]) => shift(list, from, to));
  const problem = useProblem();
  const move = (from: number, to: number) => start(async () => {
    reorder([from, to]);
    await moveCourse(items[from].slug, to - from).catch(() => problem(null));
  });
  if (!items.length) return <p className="mt-6">{c.list.empty}</p>;
  return (
    <ScrollBox className="panel mt-6">
    <Flow as="ul" onMove={move} className="divide-y">
      {items.map((i, n) => (
        <li key={i.slug} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-3 sm:flex-nowrap">
          <Link href={`/${locale}/admin/${i.kind === "case" ? "cases" : "courses"}/${i.slug}`} className="group flex min-w-0 flex-1 basis-full items-center gap-4 sm:basis-auto">
            <Cover color={i.color} text={i.cover} className="w-28 shrink-0 rounded-md p-2 sm:w-32 [&_span]:px-1.5 [&_span]:py-0.5 [&_span]:text-[0.6875rem] sm:[&_span]:text-xs" />
            <span className="min-w-0"><span className="block text-lg leading-snug font-bold group-hover:text-primary-text">{i.title[locale]}</span><span className="font-medium text-muted-foreground">{fill(i.kind === "case" ? c.list.stages : c.list.lessons, { n: i.lessons })}</span></span>
          </Link>
          <LiveSwitch status={i.status} name={i.title[locale]} save={(on) => setCourseLive(i.slug, on)} />
          <Move at={n} count={items.length} name={i.title[locale]} onMove={(by) => move(n, n + by)} />
        </li>
      ))}
    </Flow>
    </ScrollBox>
  );
}

export function ExerciseRows({ items }: { items: { id: string; title: string; fn: string; topic: string; level: string; used: string; status: Status }[] }) {
  const { c, locale } = useCms();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const found = items.filter((i) => `${i.title} ${i.fn} ${i.topic} ${i.used}`.toLowerCase().includes(q));
  const pages = usePages(found.length, 25);
  return (
    <>
      <label className="relative block max-w-md"><span className="sr-only">{c.list.search}</span><Search aria-hidden="true" className="absolute top-3 left-3 size-5" /><input type="search" className="field pl-10" value={query} placeholder={c.list.search} onChange={(e) => { setQuery(e.target.value); pages.go(0); }} /></label>
      <ScrollBox key={pages.page} className="panel mt-5">
      <Flow as="ul" className="divide-y">
        {found.slice(pages.from, pages.to).map((i) => (
          <li key={i.id} className="flex items-center gap-3 pr-4 hover:bg-primary-soft">
            <Link href={`/${locale}/admin/exercises/${i.id}`} className="flex min-h-16 min-w-0 flex-1 items-center gap-4 py-2 pl-4">
              <span className="min-w-0 flex-1"><span className="block font-bold">{i.title}</span><span className="block truncate text-sm font-medium text-muted-foreground">{i.topic}, {i.level.toLowerCase()}{i.used && `. ${fill(c.list.used, { name: i.used })}`}</span></span>
              {i.fn && <span className="mono rounded-sm bg-muted px-2 py-1 text-xs font-semibold max-sm:hidden">{i.fn}</span>}
            </Link>
            <LiveSwitch status={i.status} name={i.title} save={(on) => setExerciseLive(i.id, on)} />
          </li>
        ))}
      </Flow>
      </ScrollBox>
      <Pager {...pages} className="mt-4" />
    </>
  );
}

export function AccessSwitch({ id, name, on }: { id: string; name: string; on: boolean }) {
  const { c, t } = useCms();
  const l = c.learners;
  const [pending, start] = useTransition();
  return <Switch checked={on} disabled={pending} hideLabel label={`${t.settings.fullAccess}: ${name}`} onChange={async (next) => {
    if (!next && !(await ask({ title: fill(l.revokeAsk, { name }), body: l.revokeBody, yes: l.revoke, danger: true }))) return;
    start(async () => {
      const ok = await setAccess(id, next).then(() => true, () => false);
      toast(ok ? "success" : "error", ok ? fill(next ? l.granted : l.revoked, { name }) : c.editor.failed);
    });
  }} />;
}
