"use client";
import { CalendarX, CircleCheck, Clock, Hourglass, Radio, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { talkKinds, type Locale, type Talk } from "@/content/types";
import { formatTime } from "@/lib/day";
import { fromField, phaseOf, toField, youtubeId, type Phase } from "@/lib/talks";
import { deleteTalk, saveTalk, setTalkLive } from "@/server/cms-actions";
import { Segmented } from "../controls";
import { Pager, ScrollBox, usePages } from "../pager";
import { Badge, Button } from "../ui";
import { Video } from "../video";
import { CoverPick, EditorBar, LangSwitch, TextL, useCms, WhoPick, type Status } from "./fields";
import { LiveSwitch } from "./lists";

const looks = { soon: { tone: "info", icon: Clock }, live: { tone: "bad", icon: Radio }, video: { tone: "ok", icon: CircleCheck }, wait: { tone: "wait", icon: Hourglass } } as const;
function PhaseBadge({ phase }: { phase: Phase }) {
  const { c } = useCms();
  return <Badge tone={looks[phase].tone} icon={looks[phase].icon}>{c.talks.phases[phase]}</Badge>;
}

export function TalkRows({ items }: { items: (Talk & { status: Status; phase: Phase })[] }) {
  const { c, t, locale } = useCms();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const found = items.filter((i) => `${i.title.id} ${i.title.en} ${i.speaker}`.toLowerCase().includes(q));
  const pages = usePages(found.length, 20);
  if (!items.length) return <p className="panel p-8 text-center font-medium">{c.talks.empty}</p>;
  return (
    <>
      {items.length > 5 && <label className="relative mb-4 block max-w-md"><span className="sr-only">{c.list.search}</span><Search aria-hidden="true" className="absolute top-3 left-3 size-5" /><input type="search" className="field pl-10" value={query} placeholder={t.talks.search} onChange={(e) => { setQuery(e.target.value); pages.go(0); }} /></label>}
      <ScrollBox className="panel">
        <ul className="divide-y">
          {found.slice(pages.from, pages.to).map((i) => (
            <li key={i.slug} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 hover:bg-surface-2">
              <Link href={`/${locale}/admin/webinars/${i.slug}`} className="group flex min-w-0 flex-1 basis-64 items-center gap-4">
                <span data-color={i.color} aria-hidden="true" className="cover h-12 w-3 shrink-0 rounded-xs" />
                <span className="min-w-0"><span className="block text-lg leading-snug font-bold group-hover:text-primary-text">{i.title[locale]}</span><span className="block text-sm font-medium text-muted-foreground">{[t.talks.kinds[i.kind], i.speaker, i.start && formatTime(new Date(i.start), locale)].filter(Boolean).join(", ")}</span></span>
              </Link>
              {(i.start || i.youtubeId) && <PhaseBadge phase={i.phase} />}
              <LiveSwitch status={i.status} name={i.title[locale]} save={(on) => setTalkLive(i.slug, on)} />
            </li>
          ))}
        </ul>
      </ScrollBox>
      {!found.length && <p className="mt-4 font-medium">{t.talks.none}</p>}
      <Pager {...pages} className="mt-4" />
    </>
  );
}

export function TalkEditor({ talk: first, status }: { talk: Talk; status: Status }) {
  const { c, t, locale } = useCms();
  const k = c.talks;
  const [talk, setTalk] = useState(first);
  const [lang, setLang] = useState<Locale>("id");
  const [link, setLink] = useState(first.youtubeId && `https://youtu.be/${first.youtubeId}`);
  const set = (v: Partial<Talk>) => setTalk((x) => ({ ...x, ...v }));
  const label = "mb-1.5 block font-semibold";
  const hint = "mt-1 block text-sm text-muted-foreground";
  return (
    <>
      <EditorBar title={talk.title.id || c.editor.title} back={`/${locale}/admin/webinars`} preview={`/${locale}/webinars/${first.slug}`} status={status} value={talk} save={(v, s) => saveTalk(first.slug, v, s)} remove={() => deleteTalk(first.slug)} />
      <div className="wrap space-y-6 pt-6 pb-10">
        <div className="flex flex-wrap items-center justify-between gap-3"><LangSwitch lang={lang} onChange={setLang} />{(talk.start || talk.youtubeId) && <PhaseBadge phase={phaseOf(talk)} />}</div>
        <div className="grid items-start gap-5 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-5">
            <section className="panel space-y-5 p-5 sm:p-6">
              <h2 className="text-xl">{k.info}</h2>
              <TextL eg="talk" label={c.editor.title} lang={lang} max={120} value={talk.title} onChange={(title) => set({ title })} />
              <div><p className={label}>{k.kind}</p><Segmented label={k.kind} value={talk.kind} onChange={(kind) => set({ kind })} className="w-fit" options={talkKinds.map((v) => ({ value: v, label: t.talks.kinds[v] }))} /></div>
              <TextL eg="talkSummary" label={c.editor.summary} lang={lang} rows={2} max={240} value={talk.summary} onChange={(summary) => set({ summary })} />
              <TextL eg="talkAbout" label={k.about} lang={lang} rows={6} max={4000} value={talk.about} onChange={(about) => set({ about })} />
              <CoverPick label={c.editor.color} name="talk-color" value={talk.color} onChange={(color) => set({ color })} />
            </section>
            <section className="panel grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
              <h2 className="text-xl sm:col-span-2">{k.people}</h2>
              <label className="block"><span className={label}>{k.speaker}</span><input className="field" maxLength={80} value={talk.speaker} placeholder={c.eg.speaker} onChange={(e) => set({ speaker: e.target.value })} /></label>
              <TextL eg="speakerRole" label={k.role} lang={lang} max={120} value={talk.role} onChange={(role) => set({ role })} />
            </section>
          </div>
          <div className="space-y-5">
            <section className="panel space-y-5 p-5 sm:p-6">
              <h2 className="text-xl">{k.schedule}</h2>
              <div>
                <label className="block"><span className={label}>{k.start}</span><input type="datetime-local" className="field" value={toField(talk.start)} onChange={(e) => set({ start: fromField(e.target.value) })} /></label>
                {talk.start ? <Button type="button" variant="ghost" className="mt-1 px-2" onClick={() => set({ start: "" })}><CalendarX aria-hidden="true" />{k.clear}</Button> : <span className={hint}>{k.startHint}</span>}
              </div>
              <label className="block"><span className={label}>{k.minutes}</span><input inputMode="numeric" className="field" value={talk.minutes || ""} placeholder={c.eg.minutes} onChange={(e) => set({ minutes: Number(e.target.value.replace(/\D/g, "").slice(0, 3)) })} /></label>
              {talk.start && <label className="block"><span className={label}>{k.room}</span><input type="url" maxLength={500} className="field" value={talk.join} placeholder={c.eg.room} onChange={(e) => set({ join: e.target.value.trim() })} /><span className={hint}>{k.roomHint}</span></label>}
              <div>
                <label className="block"><span className={label}>{k.video}</span><input className="field" value={link} placeholder={c.eg.youtube} onChange={(e) => { setLink(e.target.value); set({ youtubeId: youtubeId(e.target.value) }); }} /></label>
                {talk.youtubeId ? <Video key={talk.youtubeId} id={talk.youtubeId} title={talk.title[lang]} color={talk.color} className="mt-3" /> : <span className={hint}>{link ? k.badVideo : k.videoHint}</span>}
              </div>
            </section>
            <section className="panel p-5 sm:p-6"><WhoPick value={talk.who} onChange={(who) => set({ who })} /></section>
          </div>
        </div>
      </div>
    </>
  );
}
