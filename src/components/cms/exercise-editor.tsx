"use client";
import { Check, CircleAlert, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { levelPoints, topicIds, type Exercise, type Level, type Locale, type TopicId } from "@/content/types";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import type { Cells, Format } from "@/lib/sheet/engine";
import { unfair } from "@/lib/sheet/fair";
import { functionsIn } from "@/lib/sheet/parser";
import { deleteExercise, saveExercise } from "@/server/cms-actions";
import { Sheet } from "../sheet";
import { Flow, shift } from "../flow";
import { Combo, Segmented, Switch } from "../controls";
import { Button } from "../ui";
import { drop, EditorBar, LangSwitch, Move, put, TextL, useCms, type Status } from "./fields";

type Tab = "table" | "key" | "vary";
export function ExerciseEditor({ exercise: first, status }: { exercise: Exercise; status: Status }) {
  const { c, t, locale } = useCms();
  const x = c.ex;
  const [ex, setEx] = useState(first);
  const [lang, setLang] = useState<Locale>("id");
  const [tab, setTab] = useState<Tab>("table");
  const [picked, setPicked] = useState<string[]>([]);
  const [round, setRound] = useState(0);
  // Hints have no id of their own, so stable keys travel beside them.
  const [keys, setKeys] = useState(() => first.hints.map((_, i) => i));
  const move = (from: number, to: number) => { setKeys(shift(keys, from, to)); set({ hints: shift(ex.hints, from, to) }); };
  const set = (v: Partial<Exercise>) => setEx((e) => ({ ...e, ...v }));
  const used = useMemo(() => [...new Set(Object.values(ex.solution).flatMap(functionsIn))], [ex.solution]);
  const problems = useMemo(() => unfair({ ...ex, requires: ex.requires.filter((f) => used.includes(f)) }), [ex, used]);
  // Each tab opens the same table with a different part editable.
  const start = useMemo<Cells>(() => (tab === "table" ? ex.cells : tab === "key" ? { ...ex.solution, ...ex.cells } : { ...ex.cells, ...ex.vary }), [tab, round]);
  const onSheet = (cells: Cells) => {
    if (tab === "table") return set({ cells });
    if (tab === "key") return set({ solution: Object.fromEntries(Object.entries(cells).filter(([k]) => !(k in ex.cells))) });
    const changed = [...new Set([...Object.keys(cells), ...Object.keys(ex.cells)])].filter((k) => (cells[k] ?? "") !== (ex.cells[k] ?? ""));
    set({ vary: changed.length ? Object.fromEntries(changed.map((k) => [k, cells[k] ?? ""])) : undefined });
  };
  const format = (f: Format | "none") => {
    const next = { ...ex.formats };
    for (const k of picked) if (f === "none") delete next[k]; else next[k] = f;
    set({ formats: next });
  };
  const current = ex.formats?.[picked[0]] ?? "none";
  return (
    <>
      <EditorBar
        title={ex.title.id || c.editor.title} back={`/${locale}/admin/exercises`} preview={`/${locale}/practice/${first.id}`} status={status} value={ex}
        save={(v, s) => saveExercise(first.id, { ...v, requires: v.requires.filter((f) => used.includes(f)) }, s)} remove={() => deleteExercise(first.id)}
      />
      <div className="wrap space-y-8 pt-6">
        <LangSwitch lang={lang} onChange={setLang} />
        <section className="panel grid gap-5 p-5 sm:p-6 lg:grid-cols-2">
          <TextL eg="exercise" label={c.editor.title} lang={lang} max={120} value={ex.title} onChange={(title) => set({ title })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Combo label={x.level} value={ex.level} onChange={(v) => set({ level: v as Level })} options={(Object.keys(levelPoints) as Level[]).map((l) => ({ value: l, label: t.levels[l], note: `${levelPoints[l]} ${t.points}` }))} />
            <Combo label={x.topic} value={ex.topic} onChange={(v) => set({ topic: v as TopicId })} options={topicIds.map((k) => ({ value: k, label: t.topics[k] }))} />
          </div>
          <TextL eg="story" label={x.story} lang={lang} rows={3} value={ex.story} onChange={(story) => set({ story })} />
          <TextL eg="task" label={x.task} lang={lang} rows={3} hint={c.editor.code} value={ex.task} onChange={(task) => set({ task })} />
          <Switch checked={Boolean(ex.free)} onChange={(free) => set({ free })} label={x.free} />
        </section>

        <section>
          <Segmented label={x.check} value={tab} onChange={setTab} className="w-fit max-sm:w-full" options={(["table", "key", "vary"] as const).map((k) => ({ value: k, label: x.tabs[k] }))} />
          <p className="my-3 font-medium">{{ table: x.tableHint, key: x.keyHint, vary: x.varyHint }[tab]}</p>
          <Sheet key={`${tab}-${round}`} cells={start} formats={ex.formats} locked={tab === "key" ? ex.cells : undefined} targets={Object.keys(ex.solution)} select="A1" minCols={9} minRows={14} onChange={onSheet} onSelect={setPicked} />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {tab !== "vary" ? <><span className="mr-1 font-semibold">{x.format}</span><Segmented label={x.format} value={current} onChange={format} options={(["none", "idr", "num", "pct", "date"] as const).map((f) => ({ value: f, label: x.formats[f] }))} /></>
              : ex.vary && <Button type="button" variant="outline" onClick={() => { set({ vary: undefined }); setRound((n) => n + 1); }}>{x.varyReset}</Button>}
          </div>
        </section>

        <div className="grid gap-5 lg:grid-cols-2">
          <section aria-live="polite" className={cn("rounded-lg border-2 p-5", problems.length ? "border-points bg-points-soft" : "border-primary bg-primary-soft")}>
            <h2 className="text-xl">{x.check}</h2>
            {problems.length ? (
              <ul className="mt-3 space-y-2 font-medium">{problems.map((p) => <li key={p.code} className="flex gap-2.5"><CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-points" />{fill(x.problems[p.code], { cells: p.cells.join(", ") })}</li>)}</ul>
            ) : <p className="mt-3 flex gap-2.5 font-semibold"><Check aria-hidden="true" className="size-5 shrink-0 text-primary-text" />{x.good}</p>}
            {used.length > 0 && <fieldset className="mt-5"><legend className="mb-2 font-semibold">{x.requires}</legend><div className="flex flex-wrap gap-x-5 gap-y-1">{used.map((f) => <label key={f} className="mono flex min-h-10 items-center gap-2 text-sm font-semibold"><input type="checkbox" className="size-5 accent-primary" checked={ex.requires.includes(f)} onChange={(e) => set({ requires: e.target.checked ? [...ex.requires, f] : ex.requires.filter((r) => r !== f) })} />{f}</label>)}</div></fieldset>}
          </section>
          <section className="panel space-y-4 p-5">
            <h2 className="text-xl">{x.hints}</h2>
            <Flow className="space-y-4" onMove={move}>{ex.hints.map((h, i) => (
              <div key={keys[i] ?? i} className="flex items-end gap-2"><div className="flex-1"><TextL eg="hint" label={`${i + 1}`} lang={lang} max={400} value={h} onChange={(v) => set({ hints: put(ex.hints, i, v) })} /></div><Move at={i} count={ex.hints.length} name={`${x.hints} ${i + 1}`} onMove={(by) => move(i, i + by)} onRemove={() => { setKeys(drop(keys, i)); set({ hints: drop(ex.hints, i) }); }} /></div>
            ))}</Flow>
            {ex.hints.length < 6 && <Button type="button" variant="outline" onClick={() => { setKeys([...keys, Math.max(0, ...keys) + 1]); set({ hints: [...ex.hints, { id: "", en: "" }] }); }}><Plus aria-hidden="true" />{x.addHint}</Button>}
          </section>
        </div>
      </div>
    </>
  );
}
