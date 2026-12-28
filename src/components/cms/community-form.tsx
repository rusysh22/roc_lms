"use client";
import { Check, ExternalLink, MessagesSquare, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { channelKinds, type Channel, type ChannelKind, type Locale } from "@/content/types";
import { fill } from "@/i18n/messages";
import { channelKind, channelNames } from "@/lib/talks";
import { saveCommunity } from "@/server/cms-actions";
import { ChannelIcon } from "../channel-icon";
import { Combo } from "../controls";
import { toast } from "../feedback";
import { Flow, shift } from "../flow";
import { Button } from "../ui";
import { drop, LangSwitch, Move, put, TextL, useCms, useProblem, WhoPick } from "./fields";

/** A recognised address picks the platform. Anything else keeps what the owner chose. */
const known = (href: string, now: ChannelKind) => { const kind = channelKind(href); return kind === "link" ? now : kind; };

export function CommunityForm({ channels: first }: { channels: Channel[] }) {
  const { c, locale } = useCms();
  const k = c.community;
  const problem = useProblem();
  const [list, setList] = useState(first);
  const [keys, setKeys] = useState(() => first.map((_, i) => i));
  const [lang, setLang] = useState<Locale>("id");
  const [pending, start] = useTransition();
  const set = (i: number, v: Partial<Channel>) => setList((x) => put(x, i, { ...x[i], ...v }));
  const move = (from: number, to: number) => { setKeys(shift(keys, from, to)); setList(shift(list, from, to)); };
  const add = () => { setKeys([...keys, Math.max(0, ...keys) + 1]); setList([...list, { kind: "link", name: { id: "", en: "" }, text: { id: "", en: "" }, href: "", who: "all" }]); };
  return (
    <form className="space-y-5" onSubmit={(e) => {
      e.preventDefault();
      start(async () => {
        const r = await saveCommunity(list).catch(() => null);
        if (!r?.ok) return problem(r);
        setList(r.data);
        toast("success", c.editor.saved);
      });
    }}>
      {list.length > 0 && <LangSwitch lang={lang} onChange={setLang} />}
      {!list.length && <div className="panel flex flex-col items-center gap-3 p-10 text-center"><MessagesSquare aria-hidden="true" className="size-10 text-primary-text" /><p className="max-w-sm text-lg font-medium">{k.empty}</p></div>}
      <Flow className="space-y-4" onMove={move}>
        {list.map((x, i) => (
          <section key={keys[i] ?? i} className="panel p-5">
            <div className="flex items-center gap-3">
              <span data-channel={x.kind} className="cover flex size-11 shrink-0 items-center justify-center rounded-md"><ChannelIcon kind={x.kind} className="size-6" /></span>
              <h2 className="min-w-0 flex-1 truncate text-xl">{x.name[lang] || fill(k.item, { n: i + 1 })}</h2>
              <Move at={i} count={list.length} name={x.name[lang] || fill(k.item, { n: i + 1 })} onMove={(by) => move(i, i + by)} onRemove={() => { setKeys(drop(keys, i)); setList(drop(list, i)); }} />
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block"><span className="mb-1.5 block font-semibold">{k.link}</span><input type="url" required maxLength={500} className="field" value={x.href} placeholder={c.eg.channelLink} onChange={(e) => set(i, { href: e.target.value.trim(), kind: known(e.target.value, x.kind) })} /></label>
              <Combo label={k.kind} value={x.kind} onChange={(kind) => set(i, { kind: kind as ChannelKind })} options={channelKinds.map((v) => ({ value: v, label: channelNames[v] || k.other, icon: <ChannelIcon kind={v} className="size-5" /> }))} />
              <TextL eg="channel" label={k.name} lang={lang} max={60} value={x.name} onChange={(name) => set(i, { name })} />
              <TextL eg="channelText" label={k.text} lang={lang} max={160} value={x.text} onChange={(text) => set(i, { text })} />
              <div className="sm:col-span-2"><WhoPick value={x.who} onChange={(who) => set(i, { who })} /></div>
            </div>
          </section>
        ))}
      </Flow>
      {list.length < 12 && <Button type="button" variant="outline" onClick={add}><Plus aria-hidden="true" />{k.add}</Button>}
      <div data-dock="" className="sticky bottom-16 z-20 flex flex-wrap items-center gap-3 rounded-lg border border-border-strong bg-surface p-3 shadow-lg lg:bottom-4"><Button size="lg" busy={pending}><Check aria-hidden="true" />{c.editor.save}</Button><Button asChild size="lg" variant="ghost"><a href={`/${locale}/community`} target="_blank" rel="noopener"><ExternalLink aria-hidden="true" />{k.preview}</a></Button></div>
    </form>
  );
}
