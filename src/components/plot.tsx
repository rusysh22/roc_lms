"use client";
import { useState } from "react";
import type { PlotType, Series } from "@/lib/lab";
import { cn } from "@/lib/cn";
import { useLocale } from "./locale";

const LIMIT = 5;
const paint = (i: number) => `var(--chart-${i % LIMIT})`;
/** Rounded steps for the value axis. */
function ticks(max: number, whole = false) {
  if (max <= 0) return [0, 1];
  // People and exercises are never counted in halves.
  if (whole && max < 4) return Array.from({ length: max + 1 }, (_, i) => i);
  const raw = max / 4;
  const unit = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].find((n) => n * unit >= raw)! * unit;
  return Array.from({ length: Math.ceil(max / step - 1e-9) + 1 }, (_, i) => i * step);
}
/** Series beyond the palette are added together, so no colour is ever used twice. */
function fold({ labels, series }: Series, other: string): Series {
  if (series.length <= LIMIT) return { labels, series };
  const rest = series.slice(LIMIT - 1);
  return { labels, series: [...series.slice(0, LIMIT - 1), { name: other, values: labels.map((_, i) => rest.reduce((n, s) => n + (s.values[i] ?? 0), 0)) }] };
}

/** A small chart drawn in code. Values also appear in the table next to it, and on hover. */
export function Plot({ type, data, title, percent, plain, className }: { /** Hides the title when a heading already says it. */ plain?: boolean;  type: PlotType; data: Series; title: string; percent?: boolean; className?: string }) {
  const { locale, t } = useLocale();
  const [tip, setTip] = useState<{ x: number; y: number; label: string; name: string; value: number; key: string } | null>(null);
  const { labels, series } = fold(data, t.lab.other);
  const fmt = (n: number) => (percent ? new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 }).format(n) : new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(n));
  const brief = (n: number) => (percent ? fmt(n) : new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n));
  const [W, H] = [520, type === "bar" ? Math.max(200, labels.length * (series.length * 16 + 14) + 30) : 280];
  const pad = { l: type === "bar" ? 96 : 52, r: 14, t: 14, b: 30 };
  const [w, h] = [W - pad.l - pad.r, H - pad.t - pad.b];
  const steps = ticks(Math.max(0, ...series.flatMap((s) => s.values.map((v) => v ?? 0))), series.every((s) => s.values.every((v) => Number.isInteger(v ?? 0))));
  const max = steps.at(-1)!;
  const hot = (key: string, label: string, name: string, value: number, x: number, y: number) => ({
    onPointerEnter: () => setTip({ key, label, name, value, x: (x / W) * 100, y: (y / H) * 100 }), onPointerLeave: () => setTip(null),
    opacity: tip && tip.key !== key ? 0.55 : 1,
  });
  const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
  const text = { fontSize: 12, fill: "var(--muted-foreground)" };
  const legend = type === "pie" ? [] : series.length > 1 ? series.map((s) => s.name) : [];

  let marks: React.ReactNode;
  if (type === "pie") {
    // Five slices at most, the smaller ones share the last.
    const all = labels.map((label, i) => ({ label, value: Math.max(0, series[0].values[i] ?? 0) }));
    const slices = all.length > LIMIT ? [...all.slice(0, LIMIT - 1), { label: t.lab.other, value: all.slice(LIMIT - 1).reduce((n, s) => n + s.value, 0) }] : all;
    const sum = slices.reduce((n, s) => n + s.value, 0) || 1;
    const [cx, cy, R] = [140, 140, 112];
    const point = (a: number, r: number) => `${(cx + Math.sin(a * 2 * Math.PI) * r).toFixed(2)} ${(cy - Math.cos(a * 2 * Math.PI) * r).toFixed(2)}`;
    marks = slices.map((s, i) => {
      const from = slices.slice(0, i).reduce((n, x) => n + x.value, 0) / sum;
      const share = s.value / sum;
      const to = from + Math.min(share, 0.9999);
      const mid = (from + to) / 2;
      const [mx, my] = point(mid, R * 0.7).split(" ").map(Number);
      return (
        <g key={s.label} {...hot(s.label, s.label, "", s.value, mx, my)}>
          <path d={`M${cx} ${cy}L${point(from, R)}A${R} ${R} 0 ${share > 0.5 ? 1 : 0} 1 ${point(to, R)}Z`} fill={paint(i)} stroke="var(--surface)" strokeWidth="2" strokeLinejoin="round" />
          <rect x="290" y={52 + i * 34} width="14" height="14" rx="2" fill={paint(i)} />
          <text x="312" y={64 + i * 34} fontSize="14" fill="var(--foreground)">{cut(s.label, 16)}</text><text x={W - 12} y={64 + i * 34} textAnchor="end" fontSize="14" fontWeight="700" fill="var(--foreground)">{Math.round(share * 100)}%</text>
        </g>
      );
    });
  } else if (type === "bar") {
    const band = h / labels.length;
    const thick = Math.min(22, (band - 10) / series.length - 2);
    marks = (
      <>
        {steps.map((s) => <g key={s}><path d={`M${pad.l + (s / max) * w} ${pad.t}v${h}`} stroke="var(--grid-line)" /><text x={pad.l + (s / max) * w} y={H - 10} textAnchor="middle" {...text}>{brief(s)}</text></g>)}
        {labels.map((l, i) => <text key={`${l}${i}`} x={pad.l - 8} y={pad.t + band * (i + 0.5) + 4} textAnchor="end" {...text}>{cut(l, 13)}</text>)}
        {series.flatMap((s, n) => labels.map((l, i) => {
          const v = Math.max(0, s.values[i] ?? 0);
          const [y, len] = [pad.t + band * (i + 0.5) + (n - series.length / 2) * (thick + 2) + 1, (v / max) * w];
          const r = Math.min(4, len);
          return len > 0 && <path key={`${n}${i}`} className="anim-grow [transform-box:fill-box]" d={`M${pad.l} ${y}h${len - r}q${r} 0 ${r} ${r}v${thick - 2 * r}q0 ${r} ${-r} ${r}h${r - len}z`} fill={paint(n)} {...hot(`${n},${i}`, l, s.name, v, pad.l + len, y)} />;
        }))}
      </>
    );
  } else {
    const band = w / labels.length;
    const y = (v: number) => pad.t + h - (v / max) * h;
    const thick = Math.min(44, (band - 10) / series.length - 2);
    const skip = Math.ceil((labels.length * 52) / w);
    marks = (
      <>
        {steps.map((s) => <g key={s}><path d={`M${pad.l} ${y(s)}h${w}`} stroke="var(--grid-line)" /><text x={pad.l - 8} y={y(s) + 4} textAnchor="end" {...text}>{brief(s)}</text></g>)}
        {labels.map((l, i) => i % skip === 0 && <text key={`${l}${i}`} x={pad.l + band * (i + 0.5)} y={H - 10} textAnchor="middle" {...text}>{cut(l, Math.max(4, Math.floor((band * skip) / 7)))}</text>)}
        {type === "line" ? series.map((s, n) => (
          <g key={s.name}>
            <path d={s.values.map((v, i) => (v === null ? "" : `${i && s.values[i - 1] !== null ? "L" : "M"}${pad.l + band * (i + 0.5)} ${y(v)}`)).join("")} fill="none" stroke={paint(n)} strokeWidth="2.500" strokeLinejoin="round" strokeLinecap="round" />
            {s.values.map((v, i) => v !== null && <g key={i} {...hot(`${n},${i}`, labels[i], s.name, v, pad.l + band * (i + 0.5), y(v))}><circle cx={pad.l + band * (i + 0.5)} cy={y(v)} r="14" fill="transparent" /><circle cx={pad.l + band * (i + 0.5)} cy={y(v)} r="4.500" fill={paint(n)} stroke="var(--surface)" strokeWidth="2" /></g>)}
          </g>
        )) : series.flatMap((s, n) => labels.map((l, i) => {
          const v = Math.max(0, s.values[i] ?? 0);
          const [x, tall] = [pad.l + band * (i + 0.5) + (n - series.length / 2) * (thick + 2) + 1, (v / max) * h];
          const r = Math.min(4, tall, thick / 2);
          return tall > 0 && <path key={`${n}${i}`} className="plot-up" d={`M${x} ${pad.t + h}v${r - tall}q0 ${-r} ${r} ${-r}h${thick - 2 * r}q${r} 0 ${r} ${r}v${tall - r}z`} fill={paint(n)} {...hot(`${n},${i}`, l, s.name, v, x + thick / 2, y(v))} />;
        }))}
        <path d={`M${pad.l} ${pad.t + h}h${w}`} stroke="var(--border-strong)" />
      </>
    );
  }
  return (
    <figure className={cn("relative", className)}>
      <figcaption className={plain ? "sr-only" : "mb-1 font-bold"}>{title}</figcaption>
      {legend.length > 0 && <ul className="mb-1 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium">{legend.map((l, i) => <li key={l} className="flex items-center gap-1.5"><span aria-hidden="true" className="size-3 rounded-xs" style={{ background: paint(i) }} />{l}</li>)}</ul>}
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} className="block h-auto w-full max-w-160">{marks}</svg>
        {tip && <div role="status" className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[115%] rounded-md bg-foreground px-2.5 py-1.5 text-sm whitespace-nowrap text-background shadow-lg" style={{ left: `${Math.min(85, Math.max(15, tip.x))}%`, top: `${tip.y}%` }}><p className="font-medium">{tip.label}{tip.name && tip.name !== tip.label ? `, ${tip.name}` : ""}</p><p className="font-bold tabular-nums">{fmt(tip.value)}</p></div>}
      </div>
    </figure>
  );
}
