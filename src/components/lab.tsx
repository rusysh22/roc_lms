"use client";
import { ArrowDownAZ, ArrowUpAZ, Calculator, ChartColumn, ChartLine, ChartPie, ChartBar, Check, Columns3, Eye, Funnel, Rows3, Target, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { Block } from "@/content/types";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import {
  calcs, chartSeries, filtered, filterOps, isNumeric, met, painted, paints, pivot, pivotSeries, plots, readData, rules, valuesOf,
  type LabData, type LabKind, type LabState, type LabValue, type PlotType,
} from "@/lib/lab";
import { Combo, Segmented, Switch } from "./controls";
import { useLocale } from "./locale";
import { mascot, Ninja } from "./ninja";
import { Plot } from "./plot";
import { Button, Rich } from "./ui";
import { useViewer } from "./viewer";

type Tool = { data: LabData; state: LabState; onChange: (s: LabState) => void };
const plotIcons = { column: ChartColumn, bar: ChartBar, line: ChartLine, pie: ChartPie };
const useNumber = () => {
  const { locale } = useLocale();
  return (v: LabValue | null, share?: boolean) => (typeof v !== "number" ? (v ?? "") : new Intl.NumberFormat(locale, share ? { style: "percent", maximumFractionDigits: 1 } : { maximumFractionDigits: 2 }).format(v));
};

/** The source data. Boards add their own colours, order, and hidden rows. */
function DataTable({ data, rows, paint, className }: { data: LabData; rows?: number[]; paint?: ReturnType<typeof painted>; className?: string }) {
  const show = useNumber();
  const { t } = useLocale();
  const list = rows ?? data.rows.map((_, i) => i);
  return (
    <div className={cn("max-h-80 overflow-auto rounded-md border border-border-strong", className)} tabIndex={0} role="region" aria-label={t.lab.data}>
      <table className="w-full border-separate border-spacing-0 text-[0.9375rem] tabular-nums">
        <thead><tr>{data.fields.map((f) => <th key={f} scope="col" className="sticky top-0 z-1 border-r border-b border-border-strong bg-grid-head px-3 py-1.5 text-left font-bold whitespace-nowrap last:border-r-0">{f}</th>)}</tr></thead>
        <tbody>
          {list.map((r) => (
            <tr key={r} className="anim-rise">
              {data.rows[r].map((v, c) => {
                const key = `${r},${c}`;
                const [tone, bar, shade] = [paint?.cells.get(key), paint?.bars.get(key), paint?.scale.get(key)];
                return (
                  <td key={c} data-paint={tone} className={cn("relative border-r border-b border-grid-line px-3 py-1 whitespace-nowrap last:border-r-0", typeof v === "number" && "text-right", tone && "lab-paint font-bold")} style={shade === undefined ? undefined : { background: `color-mix(in srgb, var(--on) ${Math.round(shade * 70)}%, var(--surface))` }}>
                    {bar !== undefined && <span aria-hidden="true" className="anim-grow absolute inset-y-1 left-1 rounded-xs bg-[color-mix(in_srgb,var(--chart-1)_38%,transparent)]" style={{ width: `calc(${bar * 100}% - 0.5rem)` }} />}
                    <span className="relative">{show(v)}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const zones = [["slicer", Funnel], ["cols", Columns3], ["rows", Rows3], ["vals", Calculator]] as const;
function PivotTool({ data, state, onChange }: Tool) {
  const { t } = useLocale();
  const l = t.lab;
  const show = useNumber();
  const [held, setHeld] = useState<string | null>(null);
  const p = useMemo(() => pivot(data, state), [data, state]);
  const set = (v: LabState) => onChange({ ...state, ...v });
  const drop = (zone: string, field: string | null) => {
    if (!field || !data.fields.includes(field)) return;
    // Like in Excel, a field moves between rows, columns, and filter. Values may repeat it.
    const rest = zone === "vals" ? {} : Object.fromEntries(["rows", "cols", "slicer"].filter((z) => z !== zone && state[z] === field).map((z) => [z, ""]));
    set({ ...rest, [zone]: field, ...(zone === "vals" ? { calc: isNumeric(data, field) ? "sum" : "count" } : {}), ...(zone === "slicer" || rest.slicer === "" ? { pick: "" } : {}) });
    setHeld(null);
  };
  const calc = state.calc || "sum";
  const chart = (plots as readonly string[]).includes(state.chart) ? (state.chart as PlotType) : null;
  const name = state.vals ? `${l.calcs[calc as keyof typeof l.calcs]} ${state.vals}` : "";
  return (
    <div className="grid gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <div className="space-y-4">
        <div>
          <p className="mb-1.5 font-bold">{l.fields}</p>
          <ul className="flex flex-wrap gap-2">
            {data.fields.map((f) => (
              <li key={f}><button type="button" draggable aria-pressed={held === f} onDragStart={(e) => { e.dataTransfer.setData("text/plain", f); setHeld(f); }} onDragEnd={() => setHeld(null)} onClick={() => setHeld(held === f ? null : f)}
                className="min-h-10 cursor-grab rounded-sm border-2 border-primary bg-surface px-3 font-semibold transition-transform hover:-translate-y-0.5 aria-pressed:scale-105 aria-pressed:bg-primary aria-pressed:text-primary-foreground">{f}</button></li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-muted-foreground" aria-live="polite">{held ? fill(l.place, { name: held }) : l.pickUp}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {zones.map(([z, Icon]) => (
            <div key={z} data-zone={z} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); drop(z, e.dataTransfer.getData("text/plain")); }}
              className={cn("relative min-h-22 rounded-md border-2 p-2 transition-colors", held ? "border-dashed border-primary bg-primary-soft" : "border-border-strong bg-surface-2")}>
              <p className="flex items-center gap-1.5 text-sm font-bold"><Icon aria-hidden="true" className="size-4" />{l.zones[z]}</p>
              {held && <button type="button" aria-label={fill(l.drop, { name: held, zone: l.zones[z] })} onClick={() => drop(z, held)} className="absolute inset-0 z-1 rounded-md" />}
              {state[z] && (
                <span key={state[z]} className="anim-burst mt-2 flex min-h-9 items-center justify-between gap-1 rounded-sm bg-primary pl-2 font-semibold text-primary-foreground">
                  <span className="truncate">{state[z]}</span>
                  <button type="button" aria-label={fill(l.takeOut, { name: state[z] })} onClick={() => set({ [z]: "", ...(z === "slicer" ? { pick: "" } : {}) })} className="flex size-9 shrink-0 items-center justify-center hover:bg-black/15"><X aria-hidden="true" className="size-4" /></button>
                </span>
              )}
            </div>
          ))}
        </div>
        {state.vals && <Combo label={l.calc} value={calc} onChange={(v) => set({ calc: v })} options={calcs.filter((c) => c === "count" || isNumeric(data, state.vals)).map((c) => ({ value: c, label: l.calcs[c] }))} />}
        {state.vals && (calc === "sum" || calc === "count") && <Switch checked={state.show === "pct"} onChange={(on) => set({ show: on ? "pct" : "" })} label={l.percent} />}
      </div>
      <div className="min-w-0 space-y-4">
        {state.slicer && (
          <div role="group" aria-label={`${l.zones.slicer}: ${state.slicer}`} className="anim-rise rounded-md border-2 border-border-strong p-3">
            <p className="mb-2 flex items-center gap-2 font-bold"><Funnel aria-hidden="true" className="size-4.5" />{state.slicer}</p>
            <div className="flex flex-wrap gap-2">
              {["", ...valuesOf(data, state.slicer).map(String)].map((v) => <button key={v} type="button" aria-pressed={(state.pick ?? "") === v} onClick={() => set({ pick: v })} className="min-h-10 rounded-sm border border-border-strong px-3 font-semibold hover:border-foreground aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">{v || l.everything}</button>)}
            </div>
          </div>
        )}
        {p ? (
          <div className="max-h-96 overflow-auto rounded-md border border-border-strong" data-testid="pivot" tabIndex={0} role="region" aria-label={l.result}>
            <table className="w-full border-separate border-spacing-0 text-[0.9375rem] tabular-nums">
              <thead><tr className="bg-grid-head">
                <th scope="col" className="sticky top-0 border-b border-border-strong bg-grid-head px-3 py-2 text-left font-bold">{state.rows || name}</th>
                {p.colKeys.length ? p.colKeys.map((k) => <th key={k} scope="col" className="sticky top-0 border-b border-border-strong bg-grid-head px-3 py-2 text-right font-bold">{k}</th>) : <th scope="col" className="sticky top-0 border-b border-border-strong bg-grid-head px-3 py-2 text-right font-bold">{name}</th>}
                {p.colKeys.length > 0 && p.rowKeys.length > 0 && <th scope="col" className="sticky top-0 border-b border-border-strong bg-grid-head px-3 py-2 text-right font-bold">{l.total}</th>}
              </tr></thead>
              <tbody>
                {p.body.map((row, r) => (
                  <tr key={p.rowKeys[r] ?? "all"} className="anim-rise hover:bg-primary-soft" style={{ animationDelay: `${Math.min(r, 8) * 45}ms` }}>
                    <th scope="row" className="border-b border-grid-line px-3 py-1.5 text-left font-medium">{p.rowKeys[r] ?? name}</th>
                    {row.map((v, c) => <td key={c} className="border-b border-grid-line px-3 py-1.5 text-right">{show(v, p.share)}</td>)}
                    {p.colKeys.length > 0 && p.rowKeys.length > 0 && <td className="border-b border-grid-line px-3 py-1.5 text-right font-bold">{show(p.rowTotals[r], p.share)}</td>}
                  </tr>
                ))}
              </tbody>
              {p.rowKeys.length > 0 && (
                <tfoot><tr className="font-bold"><th scope="row" className="bg-primary-soft px-3 py-2 text-left">{l.total}</th>
                  {p.colKeys.length ? <>{p.colTotals.map((v, c) => <td key={c} className="bg-primary-soft px-3 py-2 text-right">{show(v, p.share)}</td>)}<td className="bg-primary-soft px-3 py-2 text-right">{show(p.grand, p.share)}</td></> : <td className="bg-primary-soft px-3 py-2 text-right">{show(p.grand, p.share)}</td>}
                </tr></tfoot>
              )}
            </table>
          </div>
        ) : <p className="flex min-h-44 items-center justify-center rounded-md border-2 border-dashed border-border-strong p-6 text-center font-medium text-muted-foreground">{l.emptyPivot}</p>}
        {p && (
          <>
            <Segmented label={l.chart} value={state.chart ?? ""} onChange={(v) => set({ chart: v })} className="w-fit" options={[{ value: "", label: l.noChart }, ...plots.map((k) => { const Icon = plotIcons[k]; return { value: k as string, name: l.plots[k], label: <Icon aria-hidden="true" className="size-5" /> }; })]} />
            {chart && <Plot type={chart} data={pivotSeries(p, name)} percent={p.share} title={name} className="anim-rise" />}
          </>
        )}
        <details className="group"><summary className="flex min-h-11 w-fit items-center gap-2 font-semibold hover:underline">{l.source}</summary><DataTable data={data} className="max-h-60" /></details>
      </div>
    </div>
  );
}

function ChartTool({ data, state, onChange }: Tool) {
  const { t } = useLocale();
  const l = t.lab;
  const set = (v: LabState) => onChange({ ...state, ...v });
  const series = chartSeries(data, state);
  const numbers = data.fields.filter((f) => isNumeric(data, f));
  return (
    <div className="grid gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <div className="space-y-4">
        <div role="group" aria-label={l.chart} className="grid grid-cols-2 gap-2">
          {plots.map((k) => { const Icon = plotIcons[k]; return <button key={k} type="button" aria-pressed={state.type === k} onClick={() => set({ type: k })} className="flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-md border-2 border-border-strong font-semibold transition-transform hover:-translate-y-0.5 hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"><Icon aria-hidden="true" className="size-7" />{l.plots[k]}</button>; })}
        </div>
        <Combo label={l.axis} value={state.label ?? ""} onChange={(v) => set({ label: v })} options={data.fields.filter((f) => !numbers.includes(f)).map((f) => ({ value: f, label: f }))} />
        <Combo label={l.values} value={state.value ?? ""} onChange={(v) => set({ value: v })} options={numbers.map((f) => ({ value: f, label: f }))} />
      </div>
      <div className="min-w-0 space-y-4">
        {series ? <Plot key={`${state.type}${state.label}${state.value}`} type={state.type as PlotType} data={series} title={fill(l.per, { a: state.value, b: state.label })} /> : <p className="flex min-h-60 items-center justify-center rounded-md border-2 border-dashed border-border-strong p-6 text-center font-medium text-muted-foreground">{l.emptyChart}</p>}
        <DataTable data={data} className="max-h-60" />
      </div>
    </div>
  );
}

function FormatTool({ data, state, onChange }: Tool) {
  const { t } = useLocale();
  const l = t.lab;
  const set = (v: LabState) => onChange({ ...state, ...v });
  const paint = useMemo(() => painted(data, state), [data, state]);
  const input = (k: "a" | "b", label: string) => <label className="block"><span className="mb-1.5 block font-semibold">{label}</span><input className="field" value={state[k] ?? ""} placeholder={state.rule === "contains" ? l.egText : l.egNumber} onChange={(e) => set({ [k]: e.target.value })} /></label>;
  const plain = state.rule && !["bars", "scale"].includes(state.rule);
  return (
    <div className="grid gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <div className="space-y-4">
        <Combo label={l.column} value={state.field ?? ""} onChange={(v) => set({ field: v })} options={data.fields.map((f) => ({ value: f, label: f }))} />
        <Combo label={l.rule} value={state.rule ?? ""} onChange={(v) => set({ rule: v, a: "", b: "" })} options={rules.map((r) => ({ value: r, label: l.rules[r] }))} />
        {["gt", "lt", "between", "contains", "top"].includes(state.rule) && <div className={cn("grid gap-3", state.rule === "between" && "grid-cols-2")}>{input("a", state.rule === "between" ? l.from : state.rule === "contains" ? l.text : state.rule === "top" ? l.howMany : l.number)}{state.rule === "between" && input("b", l.to)}</div>}
        {plain && (
          <>
            <fieldset><legend className="mb-1.5 font-semibold">{l.color}</legend><div className="flex gap-2">{paints.map((c) => <button key={c} type="button" data-paint={c} aria-pressed={(state.color || "green") === c} aria-label={l.colors[c]} title={l.colors[c]} onClick={() => set({ color: c })} className="lab-paint flex h-11 flex-1 items-center justify-center rounded-md border-2 border-transparent font-bold aria-pressed:border-foreground">{(state.color || "green") === c ? <Check aria-hidden="true" className="size-5" strokeWidth={3} /> : "123"}</button>)}</div></fieldset>
            <Switch checked={Boolean(state.whole)} onChange={(on) => set({ whole: on ? "row" : "" })} label={l.whole} />
          </>
        )}
      </div>
      <DataTable data={data} paint={paint} />
    </div>
  );
}

function FilterTool({ data, state, onChange }: Tool) {
  const { t } = useLocale();
  const l = t.lab;
  const set = (v: LabState) => onChange({ ...state, ...v });
  const rows = useMemo(() => filtered(data, state), [data, state]);
  const none = { value: "", label: l.none };
  const op = state.op || "is";
  const field = state.field ?? "";
  return (
    <div className="grid gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <div className="space-y-4">
        <Combo label={l.filterBy} value={field} onChange={(v) => set({ field: v, value: "", op: "is" })} options={[none, ...data.fields.map((f) => ({ value: f, label: f }))]} />
        {field && (
          <div className="anim-rise space-y-3">
            <Combo hideLabel label={l.condition} value={op} onChange={(v) => set({ op: v, value: "" })} options={filterOps.filter((o) => (isNumeric(data, field) ? o !== "contains" : o === "is" || o === "contains")).map((o) => ({ value: o, label: l.ops[o] }))} />
            {op === "is" ? <Combo label={l.value} value={state.value ?? ""} onChange={(v) => set({ value: v })} options={valuesOf(data, field).map((v) => ({ value: String(v), label: String(v) }))} />
              : <label className="block"><span className="mb-1.5 block font-semibold">{l.value}</span><input className="field" value={state.value ?? ""} placeholder={op === "contains" ? l.egText : l.egNumber} onChange={(e) => set({ value: e.target.value })} /></label>}
          </div>
        )}
        <Combo label={l.sortBy} value={state.sort ?? ""} onChange={(v) => set({ sort: v, dir: state.dir || "asc" })} options={[none, ...data.fields.map((f) => ({ value: f, label: f }))]} />
        {state.sort && <Segmented label={l.direction} value={state.dir || "asc"} onChange={(v) => set({ dir: v })} options={[{ value: "asc", label: <><ArrowDownAZ aria-hidden="true" className="size-4.5" />{l.asc}</> }, { value: "desc", label: <><ArrowUpAZ aria-hidden="true" className="size-4.5" />{l.desc}</> }]} />}
        <Combo label={l.unique} value={state.unique ?? ""} onChange={(v) => set({ unique: v })} options={[none, ...data.fields.map((f) => ({ value: f, label: f }))]} />
      </div>
      <div className="min-w-0"><DataTable key={rows.join()} data={data} rows={rows} /><p className="mt-2 font-semibold tabular-nums" aria-live="polite">{fill(l.shown, { n: rows.length, total: data.rows.length })}</p></div>
    </div>
  );
}

const tools: Record<LabKind, (p: Tool) => React.ReactNode> = { pivot: PivotTool, chart: ChartTool, format: FormatTool, filter: FilterTool };
/** The bare board. The studio uses it to set the goal by doing it. */
export function LabTool({ lab, data, state, onChange }: { lab: LabKind; data: string; state: LabState; onChange: (s: LabState) => void }) {
  const parsed = useMemo(() => readData(data), [data]);
  const Pick = tools[lab];
  return <Pick data={parsed} state={state} onChange={onChange} />;
}

/** A board inside a lesson: a task, the tools, and a ninja who notices when it is right. */
export function Lab({ block: b }: { block: Extract<Block, { k: "lab" }> }) {
  const { locale, t } = useLocale();
  const look = useViewer() ?? mascot;
  const [state, setState] = useState<LabState>({});
  const [shown, setShown] = useState(false);
  const ok = useMemo(() => met(b.lab, readData(b.data), state, b.goal), [b, state]);
  const l = t.lab;
  return (
    <section data-lab={b.lab} data-done={ok || undefined} className={cn("mt-7 overflow-clip rounded-lg border-2 bg-surface text-[0.9375rem] leading-6 transition-colors lg:-mx-24 xl:-mx-40", ok ? "border-on" : "border-foreground")}>
      <header className={cn("flex items-start gap-3 px-4 py-3 transition-colors sm:px-5", ok ? "bg-on text-primary-foreground" : "bg-foreground text-background")}>
        {ok ? <Check aria-hidden="true" className="mt-0.5 size-6 shrink-0" strokeWidth={3} /> : <Target aria-hidden="true" className="mt-0.5 size-6 shrink-0" />}
        <div className="min-w-0 flex-1"><h3 className="text-base">{l.kinds[b.lab]}</h3><Rich className="mt-0.5 text-[1.0625rem] font-medium [&_code]:text-foreground" text={b.task[locale]} /></div>
      </header>
      <div className="p-4 sm:p-5"><LabTool lab={b.lab} data={b.data} state={state} onChange={setState} /></div>
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 sm:px-5" aria-live="polite">
        {ok ? <p className="anim-burst flex items-center gap-3 text-lg font-bold text-on-text"><Ninja look={look} alive className="size-12 rounded-md" />{shown ? l.shownDone : l.right}</p> : <p className="font-medium text-muted-foreground">{l.wait}</p>}
        <span className="flex gap-2">
          {Object.values(state).some(Boolean) && <Button type="button" variant="ghost" onClick={() => { setState({}); setShown(false); }}>{l.reset}</Button>}
          {!ok && <Button type="button" variant="outline" onClick={() => { setState(b.goal); setShown(true); }}><Eye aria-hidden="true" />{l.show}</Button>}
        </span>
      </footer>
    </section>
  );
}
