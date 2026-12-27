"use client";
import { ClipboardList, BookOpen, CircleCheck, CirclePlus, Equal, FileDown, FileSpreadsheet, FileUp, PencilLine, ReceiptText, TriangleAlert, UsersRound, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import type { DataKind } from "@/lib/workbook";
import type { Item } from "@/server/transfer";
import { ask, toast } from "../feedback";
import { ScrollBox } from "../pager";
import { Badge, Button } from "../ui";
import { useCms } from "./fields";

const kinds = [["exercises", ClipboardList], ["courses", BookOpen], ["learners", UsersRound], ["orders", ReceiptText]] as const;
const looks = { new: ["ok", CirclePlus], update: ["info", PencilLine], same: ["off", Equal], bad: ["bad", TriangleAlert] } as const;
const states = ["bad", "new", "update", "same"] as const;
type Answer = { ok: true; items: Item[] } | { ok: false; code: string; where?: string };

/** Pick the data, take the file, bring it back. Nothing is written before the owner has seen the report. */
export function DataDesk({ counts }: { counts: Record<DataKind, number> }) {
  const { c, locale } = useCms();
  const d = c.data;
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<DataKind>("exercises");
  const [file, setFile] = useState<File | null>(null);
  const [report, setReport] = useState<{ items: Item[]; done: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const clear = () => { setFile(null); setReport(null); if (input.current) input.current.value = ""; };
  const why = (x: { code: string; where?: string }) => fill(d.errors[x.code] ?? c.errors[x.code] ?? c.editor.failed, { where: x.where ?? "" });

  async function send(f: File, apply: boolean) {
    setBusy(true);
    const body = new FormData();
    body.set("kind", kind);
    body.set("file", f);
    if (apply) body.set("apply", "yes");
    const r: Answer | null = await fetch("/api/cms/import", { method: "POST", body }).then((x) => x.json(), () => null).catch(() => null);
    setBusy(false);
    if (!r?.ok) { toast("error", r ? why(r) : c.editor.failed); if (!apply) clear(); return; }
    setReport({ items: r.items, done: apply });
    if (apply) { toast("success", fill(d.done, { n: r.items.filter((x) => x.state === "new" || x.state === "update").length })); router.refresh(); }
  }
  const take = (f?: File) => { if (!f || busy) return; setFile(f); setReport(null); void send(f, false); };
  const count = (s: Item["state"]) => report?.items.filter((x) => x.state === s).length ?? 0;
  const ready = count("new") + count("update");
  const lost = report?.items.reduce((n, x) => n + (x.lost ?? 0), 0) ?? 0;
  const apply = async () => {
    if (!file) return;
    const body = [kind === "orders" && d.askOrders, lost > 0 && fill(d.askLost, { n: lost })].filter(Boolean).join(" ") || d.askBody;
    if (await ask({ title: fill(d.ask, { n: ready }), body, yes: d.apply, danger: lost > 0 })) void send(file, true);
  };
  const href = (template: boolean) => `/api/cms/export?kind=${kind}&locale=${locale}${template ? "&template" : ""}`;
  const withFormat = kind === "exercises" || kind === "courses";

  return (
    <div className="space-y-6">
      <div role="radiogroup" aria-label={d.pick} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kinds.map(([k, Icon]) => (
          <button key={k} type="button" role="radio" aria-checked={kind === k} disabled={busy} onClick={() => { setKind(k); clear(); }}
            className="group flex min-h-20 cursor-pointer flex-col gap-2 rounded-lg border-2 bg-surface p-4 sm:flex-row sm:items-center sm:gap-3 text-left transition-colors hover:border-foreground/40 aria-checked:border-primary aria-checked:bg-primary-soft">
            <Icon aria-hidden="true" className="size-6 shrink-0 text-muted-foreground group-aria-checked:text-primary-text" />
            <span className="min-w-0"><span className="block font-bold">{d.kinds[k]}</span><span className="block text-sm text-muted-foreground">{fill(d.count, { n: counts[k] })}</span></span>
          </button>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="panel flex flex-col p-6">
          <h2 className="text-xl">{d.export}</h2>
          <p className="mt-2 mb-5 text-muted-foreground">{d.hints[kind]}</p>
          <div className="mt-auto flex flex-wrap gap-3">
            <Button asChild><a href={href(false)} download><FileDown aria-hidden="true" />{d.download}</a></Button>
            {withFormat && <Button asChild variant="outline"><a href={href(true)} download><FileSpreadsheet aria-hidden="true" />{d.format}</a></Button>}
          </div>
        </section>
        <section className="panel p-6">
          <h2 className="text-xl">{d.import}</h2>
          <label onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}
            className={cn("mt-4 flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border-strong p-5 text-center transition-colors focus-within:border-primary hover:border-primary hover:bg-primary-soft", over && "border-primary bg-primary-soft", busy && "pointer-events-none opacity-60")}>
            <FileUp aria-hidden="true" className="size-7 text-primary-text" />
            <span className="font-bold break-all">{busy ? d.reading : (file?.name ?? d.drop)}</span>
            <span className="text-sm text-muted-foreground">{d.dropHint}</span>
            <input ref={input} type="file" accept=".xlsx" aria-label={d.drop} disabled={busy} className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; take(f); }} />
          </label>
        </section>
      </div>
      {report && (
        <section aria-live="polite" className="panel anim-rise overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b p-5">
            <div>
              <h2 className="flex items-center gap-2 text-xl">{report.done && <CircleCheck aria-hidden="true" className="size-6 text-on-text" />}{report.done ? d.result : d.preview}</h2>
              <p className="mt-2 flex flex-wrap gap-2">{states.filter(count).map((s) => <Badge key={s} tone={looks[s][0]} icon={looks[s][1]}>{count(s)} {d.states[s]}</Badge>)}</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" disabled={busy} onClick={clear}><X aria-hidden="true" />{report.done ? d.close : d.cancel}</Button>
              {!report.done && <Button busy={busy} disabled={!ready} onClick={apply}><FileUp aria-hidden="true" />{fill(d.run, { n: ready })}</Button>}
            </div>
          </div>
          {report.done && count("new") > 0 && withFormat && <p className="border-b bg-info-soft px-5 py-3 font-semibold text-info">{d.drafts}</p>}
          <ScrollBox><ul className="divide-y">
            {[...report.items].sort((a, b) => states.indexOf(a.state) - states.indexOf(b.state)).map((x, i) => (
              <li key={i} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3">
                <span className="min-w-0 flex-1 basis-60"><span className="block font-bold break-words">{x.name}</span><span className="mono block text-sm break-all text-muted-foreground">{x.code}</span>
                  {x.why && <span className="mt-1 block font-semibold text-danger">{why({ code: x.why, where: x.where })}</span>}
                  {x.lost && <span className="mt-1 block font-semibold text-danger">{fill(d.lost, { n: x.lost })}</span>}
                  {x.check && <span className="mt-1 block font-semibold text-points">{d.check}</span>}
                </span>
                <Badge tone={looks[x.state][0]} icon={looks[x.state][1]}>{d.states[x.state]}</Badge>
              </li>
            ))}
            {!report.items.length && <li className="p-5 font-medium">{d.onlyExample}</li>}
          </ul></ScrollBox>
        </section>
      )}
    </div>
  );
}
