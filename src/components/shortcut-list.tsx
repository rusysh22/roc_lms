"use client";
import { ChartColumn, FileText, Keyboard, Lock, MoveRight, PencilLine, Search, Sigma, SquareDashedMousePointer, Type } from "lucide-react";
import { useState } from "react";
import { groupNames, shortcutGroups, stepsOf, type ShortcutGroup, type ShortcutRow } from "@/content/shortcuts";
import { Segmented } from "./controls";
import { KeyTrainer } from "./key-trainer";
import { useLocale } from "./locale";
import { ScrollBox } from "./pager";
import { Badge, Button } from "./ui";

const icons = { formula: Sigma, move: MoveRight, select: SquareDashedMousePointer, edit: PencilLine, format: Type, data: ChartColumn, ribbon: Keyboard, file: FileText };
const kinds = ["all", "Ctrl", "Alt", "Shift", "F"] as const;
type Kind = (typeof kinds)[number];
const fits = (keys: string, kind: Kind) => kind === "all" || (kind === "F" ? /\bF\d/.test(keys) : stepsOf(keys)[0].includes(kind));

export function KeyCaps({ keys }: { keys: string }) {
  return <span className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1">{stepsOf(keys).map((step, i) => <span key={i} className="inline-flex gap-1">{step.map((k) => <kbd key={k} className="mono flex h-8 min-w-8 items-center justify-center rounded-sm border border-b-3 border-border-strong bg-surface-2 px-2 text-sm font-bold">{k}</kbd>)}</span>)}</span>;
}

/** Every shortcut by purpose. A search or a key filter looks through all groups. Locked rows only say what they do. */
export function ShortcutList({ all }: { all: Record<ShortcutGroup, ShortcutRow[]> }) {
  const { locale, t } = useLocale();
  const k = t.keys;
  const [group, setGroup] = useState<ShortcutGroup>("formula");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<Kind>("all");
  const q = query.trim().toLowerCase();
  const wide = q !== "" || kind !== "all";
  const rows = shortcutGroups.flatMap((g) => (wide || g === group ? all[g].map((x) => ({ ...x, g })) : [])).filter((x) => (kind === "all" || (x.keys !== null && fits(x.keys, kind))) && `${x.keys ?? ""} ${(x.keys ?? "").replaceAll(" ", "")} ${x.what[locale]}`.toLowerCase().includes(q));
  return (
    <div className="space-y-5">
      <ul className="stagger grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {shortcutGroups.map((g) => {
          const Icon = icons[g];
          return <li key={g}><button type="button" aria-pressed={!wide && group === g} onClick={() => { setGroup(g); setQuery(""); setKind("all"); }} className="flex min-h-14 w-full items-center gap-3 rounded-md border-2 border-border-strong bg-surface px-3 text-left leading-tight font-bold transition-transform hover:-translate-y-0.5 hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"><Icon aria-hidden="true" className="size-5 shrink-0" />{groupNames[g].title[locale]}</button></li>;
        })}
      </ul>
      <div className="grid items-start gap-5 lg:grid-cols-[1.15fr_1fr]">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap gap-2">
            <label className="relative min-w-48 flex-1"><span className="sr-only">{k.search}</span><Search aria-hidden="true" className="absolute top-3 left-3 size-5 text-muted-foreground" /><input className="field pl-10" value={query} placeholder={k.search} onChange={(e) => setQuery(e.target.value)} /></label>
            <Segmented label={k.byKey} value={kind} onChange={setKind} options={kinds.map((x) => ({ value: x, label: x === "all" ? k.all : x === "F" ? "F1 F12" : x }))} />
          </div>
          <ScrollBox className="panel">
            {rows.length ? (
              <ul className="divide-y">{rows.map((x) => <li key={`${x.g}${x.what.en}`} className="flex min-h-14 items-center justify-between gap-4 px-4 py-2"><span className={x.keys ? "font-medium" : "font-medium text-muted-foreground"}>{x.what[locale]}{wide && <span className="block text-sm text-muted-foreground">{groupNames[x.g].title[locale]}</span>}</span>{x.keys ? <KeyCaps keys={x.keys} /> : <Badge tone="wait" icon={Lock}>{t.paid}</Badge>}</li>)}</ul>
            ) : <div className="p-8 text-center"><p className="font-medium">{k.none}</p><Button type="button" variant="outline" className="mt-3" onClick={() => { setQuery(""); setKind("all"); }}>{k.clear}</Button></div>}
          </ScrollBox>
        </div>
        <div className="space-y-3"><KeyTrainer key={group} group={group} rows={all[group]} /><p className="text-sm text-muted-foreground">{k.note}</p></div>
      </div>
    </div>
  );
}
