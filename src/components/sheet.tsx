"use client";
import { ArrowDownToLine, Check, CircleAlert, Keyboard, RotateCcw, Undo2 } from "lucide-react";
import { useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { syntax } from "@/content/syntax";
import { evaluateSheet, formatValue, type Cells, type Formats } from "@/lib/sheet/engine";
import { ALL_FUNCTIONS, isErr } from "@/lib/sheet/functions";
import { cycleLock } from "@/lib/sheet/lock";
import { addr, colName, parseAddr, shiftFormula, tokenize } from "@/lib/sheet/parser";
import { cn } from "@/lib/cn";
import { fill } from "@/i18n/messages";
import type { Messages } from "@/i18n/messages";
import { Modal } from "./feedback";
import { useLocale } from "./locale";
import { Keys, Tell, type Tip } from "./tell";

type Pos = { c: number; r: number };
type Edit = {
  text: string;
  /** Which input holds the caret. */
  at: "bar" | "cell";
  /** Address just inserted by pointing at a cell, replaced while dragging. */
  pick?: { from: number; to: number; anchor: Pos; head: Pos };
  /** Started by typing over a cell. Arrows then leave the cell or point at others, like in Excel. */
  typed?: boolean;
};
/** An address in the formula: where it points, and where it is written. */
type Ref = ReturnType<typeof box> & { from: number; to: number };
type TipName = keyof Messages["sheet"]["tips"];
export type SheetProps = {
  cells: Cells;
  formats?: Formats;
  /** Cells that belong to the question and cannot change. */
  locked?: Cells;
  targets?: string[];
  marks?: Record<string, "ok" | "bad">;
  select?: string;
  minCols?: number;
  minRows?: number;
  onChange?: (cells: Cells) => void;
  /** Reports the selected addresses, used by the CMS to format cells. */
  onSelect?: (cells: string[]) => void;
  /** Filled with a function that selects a cell, for buttons outside the sheet. */
  jump?: React.RefObject<((cell: string) => void) | null>;
  /** Types a formula by itself once, until the visitor touches the sheet. */
  demo?: { cell: string; formula: string };
  className?: string;
};

/** Equal colour bands from left to right, one per address. */
const split = (at: number[], strength: (i: number) => number) =>
  `linear-gradient(90deg, ${at.flatMap((i, n) => [n, n + 1].map((k) => `color-mix(in srgb, var(--ref-${i % 4}) ${strength(i)}%, transparent) ${(k / at.length) * 100}%`)).join(", ")})`;
const between = (n: number, a: number, b: number) => n >= Math.min(a, b) && n <= Math.max(a, b);
const box = (a: Pos, b: Pos) => ({
  c1: Math.min(a.c, b.c), c2: Math.max(a.c, b.c), r1: Math.min(a.r, b.r), r2: Math.max(a.r, b.r),
});
const cellAt = (x: number, y: number): Pos | null => {
  const id = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-cell]")?.dataset.cell;
  return id ? parseAddr(id) : null;
};
/** Adds the closing brackets Excel would add. */
function complete(raw: string) {
  if (!raw.startsWith("=")) return raw;
  const toks = tokenize(raw.slice(1), true);
  const open = toks.filter((t) => t.t === "open").length - toks.filter((t) => t.t === "close").length;
  return open > 0 ? raw + ")".repeat(open) : raw;
}
/** Formula text with every address in the colour of its outline. */
function Tinted({ text, refs, near }: { text: string; refs: Ref[]; near: number }) {
  const out: React.ReactNode[] = [];
  let at = 0;
  refs.forEach((r, i) => {
    out.push(text.slice(at, r.from), <span key={i} className={cn(i === near && "underline decoration-2 underline-offset-3")} style={{ color: `var(--ref-${i % 4})` }}>{text.slice(r.from, r.to)}</span>);
    at = r.to;
  });
  return <>{out}{text.slice(at)}</>;
}
/** The function around the caret and which argument the caret is in. */
function callAt(text: string, caret: number) {
  const stack: { name: string; arg: number }[] = [];
  const toks = tokenize(text.slice(1, caret), true);
  toks.forEach((t, i) => {
    if (t.t === "open") stack.push({ name: toks[i - 1]?.t === "name" ? toks[i - 1].s.toUpperCase() : "", arg: 0 });
    else if (t.t === "close") stack.pop();
    else if (t.t === "sep" && stack.length) stack[stack.length - 1].arg++;
  });
  return stack.findLast((s) => syntax[s.name]);
}

export function Sheet({ cells: start, formats = {}, locked = {}, targets = [], marks, select, minCols = 6, minRows = 8, onChange, onSelect, jump, demo, className }: SheetProps) {
  const { locale, t } = useLocale();
  const [cells, setCells] = useState(start);
  const [past, setPast] = useState<Cells[]>([]);
  const [future, setFuture] = useState<Cells[]>([]);
  const [active, setActive] = useState<Pos>(() => parseAddr(select ?? targets[0] ?? "A1")!);
  const [end, setEnd] = useState<Pos>(active);
  const [edit, setEdit] = useState<Edit | null>(null);
  /** The entry that was already saved or dropped. Leaving the input fires once more for it. */
  const closed = useRef<Edit | null>(null);
  const [caret, setCaret] = useState(0);
  const [hint, setHint] = useState(0);
  const [flash, setFlash] = useState<{ ids: Set<string>; n: number }>({ ids: new Set(), n: 0 });
  const [refused, setRefused] = useState({ on: false, n: 0 });
  const [tip, setTip] = useState<Tip | null>(null);
  const [help, setHelp] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLInputElement>(null);
  const inCell = useRef<HTMLInputElement>(null);
  const tint = useRef<HTMLDivElement>(null);
  const drag = useRef<"select" | "pick" | "fill" | null>(null);
  const [fillTo, setFillTo] = useState<Pos | null>(null);
  const clip = useRef<{ text: string; from: Pos; raw: string[][] } | null>(null);
  const [touched, setTouched] = useState(!demo);

  const id = addr(active.c, active.r);
  const value = useMemo(() => evaluateSheet(cells), [cells]);
  const show = (cell: string) => formatValue(value(cell), formats[cell], locale);

  const [cols, rows] = useMemo(() => {
    let [c, r] = [minCols, minRows];
    for (const key of [...Object.keys(start), ...targets]) {
      const p = parseAddr(key)!;
      c = Math.max(c, p.c + 1);
      r = Math.max(r, p.r + 2);
    }
    return [Math.min(c, 26), r];
  }, [start, targets, minCols, minRows]);

  const widths = useMemo(() => {
    const get = evaluateSheet(start);
    return Array.from({ length: cols }, (_, c) => {
      let chars = 6;
      // Columns also grow for results typed by the learner, so no number is cut off.
      for (let r = 0; r < rows; r++) for (const read of [get, value]) chars = Math.max(chars, formatValue(read(addr(c, r)), formats[addr(c, r)], locale).length + 1);
      return Math.min(230, chars * 8.4 + 16);
    });
  }, [start, value, cols, rows, formats, locale]);

  /** Coloured outlines for the cells a formula reads. */
  const source = edit ? edit.text : (cells[id] ?? "");
  const refs = useMemo(() => {
    if (!source.startsWith("=")) return [];
    const toks = tokenize(source.slice(1), true);
    const out: Ref[] = [];
    for (let i = 0; i < toks.length; i++) {
      const a = toks[i].t === "ref" ? parseAddr(toks[i].s) : null;
      if (!a) continue;
      const b = toks[i + 1]?.s === ":" && toks[i + 2]?.t === "ref" ? parseAddr(toks[i + 2].s) : null;
      const from = toks[i].from + 1;
      if (b) i += 2;
      out.push({ ...box(a, b ?? a), from, to: toks[i].to + 1 });
    }
    return out;
  }, [source]);

  /** The address the caret is in, so its outline can stand out. */
  const outlines = useMemo(() => {
    const found = new Map<string, { b: Ref; at: number[] }>();
    refs.forEach((b, i) => {
      const key = [b.c1, b.r1, b.c2, b.r2].join();
      const same = found.get(key);
      if (same) same.at.push(i); else found.set(key, { b, at: [i] });
    });
    return [...found.values()];
  }, [refs]);
  const near = edit ? refs.findIndex((r) => caret >= r.from && caret <= r.to) : -1;

  /** The ninja explains a shortcut that worked, right at the cell. */
  function say(name: TipName, cell = id, more: { text?: string; bad?: boolean } = {}) {
    const [keys, title, text] = t.sheet.tips[name];
    setTip((x) => ({ n: (x?.n ?? 0) + 1, cell, keys, title, text: more.text ?? text, bad: more.bad }));
  }
  function refuse(cell = id) {
    setRefused((x) => ({ on: true, n: x.n + 1 }));
    setTip((x) => ({ n: (x?.n ?? 0) + 1, cell, title: t.sheet.lockedTitle, text: t.sheet.lockedHelp, bad: true }));
  }
  const calm = () => setRefused((x) => (x.on ? { ...x, on: false } : x));

  function apply(changes: Cells) {
    const allowed = Object.entries(changes).filter(([k]) => !(k in locked));
    if (allowed.length < Object.keys(changes).length) refuse(Object.keys(changes).find((k) => k in locked));
    if (!allowed.length) return false;
    const next = { ...cells };
    for (const [k, v] of allowed) {
      if (v === "") delete next[k];
      else next[k] = v;
    }
    commitState(next);
    setPast((p) => [...p.slice(-49), cells]);
    setFuture([]);
    return allowed.length === Object.keys(changes).length;
  }
  function commitState(next: Cells) {
    const now = evaluateSheet(next);
    const ids = new Set(
      [...new Set([...Object.keys(next), ...Object.keys(cells)])].filter(
        (k) => JSON.stringify(value(k)) !== JSON.stringify(now(k)),
      ),
    );
    setFlash((f) => ({ ids, n: f.n + 1 }));
    setCells(next);
    onChange?.(next);
  }
  function undo() {
    if (!past.length) return false;
    commitState(past[past.length - 1]);
    setPast(past.slice(0, -1));
    setFuture((f) => [cells, ...f]);
    return true;
  }
  function redo() {
    if (!future.length) return false;
    commitState(future[0]);
    setFuture(future.slice(1));
    setPast((p) => [...p, cells]);
    return true;
  }
  function reset() {
    setEdit(null);
    calm();
    setTip(null);
    setFuture([]);
    setPast((p) => [...p.slice(-49), cells]);
    commitState(Object.keys(locked).length ? locked : start);
  }

  const inside = (p: Pos) => ({ c: Math.min(cols - 1, Math.max(0, p.c)), r: Math.min(rows - 1, Math.max(0, p.r)) });
  function goto(p: Pos, extend = false) {
    const q = inside(p);
    calm();
    if (!extend) setActive(q);
    setEnd(q);
    reveal(q);
  }
  function reveal(q: Pos) {
    // Scroll only the sheet itself, never the page.
    const host = grid.current;
    const el = host?.querySelector<HTMLElement>(`[data-cell="${addr(q.c, q.r)}"]`);
    if (!host || !el) return;
    const [headW, headH] = [40, 28];
    if (el.offsetLeft - headW < host.scrollLeft) host.scrollLeft = el.offsetLeft - headW;
    else if (el.offsetLeft + el.offsetWidth > host.scrollLeft + host.clientWidth) host.scrollLeft = el.offsetLeft + el.offsetWidth - host.clientWidth;
    if (el.offsetTop - headH < host.scrollTop) host.scrollTop = el.offsetTop - headH;
    else if (el.offsetTop + el.offsetHeight > host.scrollTop + host.clientHeight) host.scrollTop = el.offsetTop + el.offsetHeight - host.clientHeight;
  }

  useImperativeHandle(jump, () => (cell: string) => {
    const p = parseAddr(cell);
    if (!p) return;
    goto(p);
    grid.current?.focus({ preventScroll: true });
  });

  function begin(text: string, at: Edit["at"], typed = false) {
    setTouched(true);
    if (id in locked) return refuse();
    calm();
    setTip(null);
    setEdit({ text, at, typed });
    setCaret(text.length);
  }
  function commit(move?: Pos) {
    if (edit && closed.current !== edit) {
      closed.current = edit;
      const text = complete(edit.text);
      if (text !== (cells[id] ?? "")) apply({ [id]: text });
      setEdit(null);
    }
    if (move) {
      goto({ c: active.c + move.c, r: active.r + move.r });
      grid.current?.focus({ preventScroll: true });
    }
  }
  function type(text: string, position: number, pick?: Edit["pick"]) {
    setEdit((e) => ({ text, at: e?.at ?? "bar", pick, typed: e?.typed }));
    setCaret(position);
    // Wait for React to write the value before moving the caret.
    requestAnimationFrame(() => {
      const el = edit?.at === "cell" ? inCell.current : bar.current;
      el?.focus({ preventScroll: true });
      el?.setSelectionRange(position, position);
    });
  }
  function insert(s: string) {
    if (!edit) {
      if (id in locked) return refuse();
      const old = cells[id] ?? "";
      const base = old || (s === "=" ? "" : "=");
      return type(base + s, base.length + s.length);
    }
    // A symbol tapped into an empty cell starts a formula.
    const lead = edit.text === "" && s !== "=" ? "=" : "";
    type(lead + edit.text.slice(0, caret) + s + edit.text.slice(caret), caret + lead.length + s.length);
  }

  /** True when a tap on a cell should write its address into the formula. */
  function canPick() {
    if (!edit?.text.startsWith("=")) return false;
    if (edit.pick && edit.pick.to === caret) return true;
    const before = edit.text.slice(0, caret).trimEnd();
    return (before.match(/"/g)?.length ?? 0) % 2 === 0 && /[=(,;+\-*/^&<>:]$/.test(before);
  }
  function pick(p: Pos, extend: boolean) {
    if (!edit) return;
    const old = edit.pick && edit.pick.to === caret ? edit.pick : null;
    const from = old ? old.from : caret;
    const anchor = extend && old ? old.anchor : p;
    const b = box(anchor, p);
    const ref = b.c1 === b.c2 && b.r1 === b.r2 ? addr(b.c1, b.r1) : `${addr(b.c1, b.r1)}:${addr(b.c2, b.r2)}`;
    const to = from + ref.length;
    type(edit.text.slice(0, from) + ref + edit.text.slice(old ? old.to : caret), to, { from, to, anchor, head: p });
  }

  /** F4: locks the address at the caret, one step further each time. */
  function lock() {
    const next = edit && cycleLock(edit.text, caret);
    if (!next) return say("f4", id, { text: t.sheet.lockNone, bad: true });
    // An address that was just pointed at can still be replaced by pointing at another cell.
    type(next.text, next.to, edit.pick && edit.pick.to === caret ? { ...edit.pick, to: next.to } : undefined);
    say("f4", id, { text: fill(t.sheet.locks[next.lock], { ref: next.ref }) });
  }
  /** Alt and equals: adds up the numbers above, or else to the left. */
  function autoSum() {
    if (id in locked) return refuse();
    const run = (c: number, r: number) => {
      let n = 0;
      while (active.c - c * (n + 1) >= 0 && active.r - r * (n + 1) >= 0 && typeof value(addr(active.c - c * (n + 1), active.r - r * (n + 1))) === "number") n++;
      return n;
    };
    const [up, left] = [run(0, 1), run(1, 0)];
    if (!up && !left) return say("sum", id, { text: t.sheet.sumNone, bad: true });
    const from = up ? addr(active.c, active.r - up) : addr(active.c - left, active.r);
    begin(`=SUM(${from}:${up ? addr(active.c, active.r - 1) : addr(active.c - 1, active.r)})`, "cell");
    say("sum");
  }
  /** Where Ctrl and an arrow end up: the edge of the filled cells. */
  function edge(from: Pos, by: Pos) {
    const has = (p: Pos) => Boolean(cells[addr(p.c, p.r)]);
    const next = (p: Pos) => ({ c: p.c + by.c, r: p.r + by.r });
    const ok = (p: Pos) => p.c >= 0 && p.r >= 0 && p.c < cols && p.r < rows;
    let p = from;
    if (ok(next(p)) && has(p) && has(next(p))) while (ok(next(p)) && has(next(p))) p = next(p);
    else do p = ok(next(p)) ? next(p) : p; while (!has(p) && ok(next(p)));
    return p;
  }
  /** The same jump while a range grows: it follows the line of the first cell and keeps the width, like in Excel. */
  function stretch(anchor: Pos, head: Pos, by: Pos): Pos {
    return by.r ? { c: head.c, r: edge({ c: anchor.c, r: head.r }, by).r } : { c: edge({ c: head.c, r: anchor.r }, by).c, r: head.r };
  }
  function fillRight() {
    const s = box(active, end);
    const changes: Cells = {};
    for (let r = s.r1; r <= s.r2; r++) for (let c = s.c1 + 1; c <= s.c2; c++) changes[addr(c, r)] = shiftFormula(cells[addr(s.c1, r)] ?? "", c - s.c1, 0);
    return apply(changes);
  }
  /** Ctrl and Enter: the same entry in every selected cell. */
  function fillAll() {
    if (!edit) return;
    closed.current = edit;
    const s = box(active, end);
    const text = complete(edit.text);
    const changes: Cells = {};
    for (let r = s.r1; r <= s.r2; r++) for (let c = s.c1; c <= s.c2; c++) changes[addr(c, r)] = shiftFormula(text, c - active.c, r - active.r);
    setEdit(null);
    if (apply(changes)) say("all");
    grid.current?.focus({ preventScroll: true });
  }

  function fillRange(target: Pos) {
    const s = box(active, end);
    const down = Math.max(0, target.r - s.r2);
    const right = Math.max(0, target.c - s.c2);
    const vertical = down >= right;
    const changes: Cells = {};
    const height = s.r2 - s.r1 + 1;
    const width = s.c2 - s.c1 + 1;
    for (let n = 1; n <= (vertical ? down : right); n++)
      for (let k = 0; k < (vertical ? width : height); k++) {
        const to = vertical ? { c: s.c1 + k, r: s.r2 + n } : { c: s.c2 + n, r: s.r1 + k };
        const from = vertical ? { c: to.c, r: s.r1 + ((n - 1) % height) } : { c: s.c1 + ((n - 1) % width), r: to.r };
        changes[addr(to.c, to.r)] = shiftFormula(cells[addr(from.c, from.r)] ?? "", to.c - from.c, to.r - from.r);
      }
    const ok = apply(changes);
    setActive({ c: s.c1, r: s.r1 });
    setEnd(vertical ? { c: s.c2, r: s.r2 + down } : { c: s.c2 + right, r: s.r2 });
    return ok;
  }
  /** Fills through the selection, or down to the next matching empty target. */
  function fillDown() {
    const s = box(active, end);
    if (s.r2 > s.r1) {
      const changes: Cells = {};
      for (let c = s.c1; c <= s.c2; c++)
        for (let r = s.r1 + 1; r <= s.r2; r++) changes[addr(c, r)] = shiftFormula(cells[addr(c, s.r1)] ?? "", 0, r - s.r1);
      return apply(changes);
    }
    let r = s.r2;
    if (targets.length) while (targets.includes(addr(s.c1, r + 1))) r++;
    else r++;
    return r > s.r2 && r < rows && fillRange({ c: s.c2, r });
  }

  const step: Record<string, Pos> = {
    ArrowUp: { c: 0, r: -1 }, ArrowDown: { c: 0, r: 1 }, ArrowLeft: { c: -1, r: 0 }, ArrowRight: { c: 1, r: 0 },
  };
  /** Arrow keys while a formula is open. Returns false when the caret should move instead. */
  function onEditArrow(e: React.KeyboardEvent<HTMLInputElement>) {
    const move = step[e.key];
    const ctrl = e.ctrlKey || e.metaKey;
    if (!move || !edit || e.altKey) return false;
    if (suggestions.length && move.r && !ctrl) {
      setHint((n) => (Math.min(n, suggestions.length - 1) + move.r + suggestions.length) % suggestions.length);
      return true;
    }
    if (caret === edit.text.length && canPick()) {
      const now = edit.pick && edit.pick.to === caret ? edit.pick : null;
      const from = now ? now.head : active;
      const to = !ctrl ? inside({ c: from.c + move.c, r: from.r + move.r }) : now && e.shiftKey ? stretch(now.anchor, from, move) : edge(from, move);
      pick(to, e.shiftKey);
      reveal(to);
      return true;
    }
    if (ctrl || !edit.typed || e.shiftKey) return false;
    commit(move);
    return true;
  }
  function onGridKey(e: React.KeyboardEvent) {
    if (edit || e.target !== grid.current) return;
    const ctrl = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    if (step[e.key] && ctrl) {
      setTouched(true);
      const to = e.shiftKey ? stretch(active, end, step[e.key]) : edge(active, step[e.key]);
      goto(to, e.shiftKey);
      say("edge", addr(to.c, to.r));
    } else if (e.altKey && e.key === "=") autoSum();
    else if (e.key === "F4") lock();
    else if (e.key === "Home") {
      goto(ctrl ? { c: 0, r: 0 } : { c: 0, r: active.r }, e.shiftKey);
      if (ctrl) say("home", "A1");
    } else if (ctrl && key === "a") {
      const used = Object.keys(cells).map((k) => parseAddr(k)!);
      setActive({ c: 0, r: 0 });
      setEnd({ c: Math.max(0, ...used.map((p) => p.c)), r: Math.max(0, ...used.map((p) => p.r)) });
      say("select", "A1");
    } else if (step[e.key]) {
      const from = e.shiftKey ? end : active;
      setTouched(true);
      goto({ c: from.c + step[e.key].c, r: from.r + step[e.key].r }, e.shiftKey);
    } else if (e.key === "Enter" && ctrl) return; // Nothing is being typed, so the page may check the answer.
    else if (e.key === "Enter") goto({ c: active.c, r: active.r + (e.shiftKey ? -1 : 1) });
    else if (e.key === "F2") {
      begin(cells[id] ?? "", "cell");
      if (!(id in locked)) say("f2");
    }
    else if (e.key === "Delete" || e.key === "Backspace") {
      const s = box(active, end);
      const changes: Cells = {};
      for (let r = s.r1; r <= s.r2; r++) for (let c = s.c1; c <= s.c2; c++) if (cells[addr(c, r)]) changes[addr(c, r)] = "";
      apply(changes);
    } else if (ctrl && (key === "y" || (key === "z" && e.shiftKey))) {
      if (redo()) say("redo");
    } else if (ctrl && key === "z") {
      if (undo()) say("undo");
    } else if (ctrl && key === "d") {
      if (fillDown()) say("down");
    } else if (ctrl && key === "r" && range.c2 > range.c1) {
      // With one column selected the browser keeps its own reload.
      if (fillRight()) say("right");
    }
    else if (!ctrl && !e.altKey && e.key.length === 1) begin(e.key, "cell", true);
    else return;
    e.preventDefault();
  }
  function onEditKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "F4") {
      lock();
      return e.preventDefault();
    }
    if (e.key === "F2" && edit) {
      setEdit({ ...edit, typed: !edit.typed });
      say("f2", id, { text: edit.typed ? undefined : t.sheet.pointing });
      return e.preventDefault();
    }
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      fillAll();
      return e.preventDefault();
    }
    if (onEditArrow(e)) return e.preventDefault();
    if (e.key === "Enter") commit({ c: 0, r: e.shiftKey ? -1 : 1 });
    else if (e.key === "Tab" && suggestions.length) accept(suggestions[Math.min(hint, suggestions.length - 1)]);
    else if (e.key === "Tab" && edit) commit({ c: e.shiftKey ? -1 : 1, r: 0 });
    else if (e.key === "Escape") {
      closed.current = edit;
      setEdit(null);
      grid.current?.focus({ preventScroll: true });
    } else return;
    e.preventDefault();
  }
  function onCopy(e: React.ClipboardEvent) {
    if (edit) return;
    const s = box(active, end);
    const raw: string[][] = [];
    const shown: string[] = [];
    for (let r = s.r1; r <= s.r2; r++) {
      const line = Array.from({ length: s.c2 - s.c1 + 1 }, (_, k) => addr(s.c1 + k, r));
      raw.push(line.map((k) => cells[k] ?? ""));
      shown.push(line.map(show).join("\t"));
    }
    const text = shown.join("\n");
    clip.current = { text, from: { c: s.c1, r: s.r1 }, raw };
    e.clipboardData.setData("text/plain", text);
    e.preventDefault();
    say("copy");
  }
  function onCut(e: React.ClipboardEvent) {
    if (edit) return;
    onCopy(e);
    const s = box(active, end);
    const changes: Cells = {};
    for (let r = s.r1; r <= s.r2; r++) for (let c = s.c1; c <= s.c2; c++) if (cells[addr(c, r)]) changes[addr(c, r)] = "";
    if (Object.keys(changes).length && apply(changes)) say("cut");
  }
  function onPaste(e: React.ClipboardEvent) {
    if (edit) return;
    const text = e.clipboardData.getData("text/plain").replaceAll("\r", "");
    const own = clip.current?.text === text ? clip.current : null;
    const data = own ? own.raw : text.replace(/\n$/, "").split("\n").map((l) => l.split("\t"));
    const s = box(active, end);
    // One copied cell fills the whole selection, like in Excel.
    const single = data.length === 1 && data[0].length === 1;
    const [h, w] = single ? [s.r2 - s.r1 + 1, s.c2 - s.c1 + 1] : [data.length, data[0].length];
    const changes: Cells = {};
    for (let i = 0; i < h; i++)
      for (let j = 0; j < w; j++) {
        const to = { c: s.c1 + j, r: s.r1 + i };
        if (to.c >= cols || to.r >= rows) continue;
        const [si, sj] = single ? [0, 0] : [i, j];
        const raw = (data[si][sj] ?? "").slice(0, 400);
        changes[addr(to.c, to.r)] = own ? shiftFormula(raw, to.c - own.from.c - sj, to.r - own.from.r - si) : raw;
      }
    if (apply(changes)) say("paste");
    e.preventDefault();
  }

  function onPointerDown(e: React.PointerEvent) {
    const target = e.target as HTMLElement;
    if (target.closest("input")) {
      // Clicking into the text means editing it, so arrows move the caret from now on.
      setEdit((x) => x && { ...x, typed: false });
      return;
    }
    setTouched(true);
    setTip(null);
    if (target.closest("[data-handle]")) {
      drag.current = "fill";
      target.setPointerCapture?.(e.pointerId);
      return;
    }
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const p = cellAt(e.clientX, e.clientY);
    if (p) press(p, e.shiftKey, true);
  }
  function press(p: Pos, extend: boolean, dragging: boolean) {
    if (canPick()) {
      if (dragging) drag.current = "pick";
      return pick(p, extend);
    }
    commit();
    goto(p, extend);
    if (dragging) drag.current = "select";
    grid.current?.focus({ preventScroll: true });
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!drag.current) return;
    const p = cellAt(e.clientX, e.clientY);
    if (!p) return;
    if (drag.current === "select" && (p.c !== end.c || p.r !== end.r)) goto(p, true);
    if (drag.current === "pick") pick(p, true);
    if (drag.current === "fill") setFillTo(p);
  }
  function onPointerUp() {
    if (drag.current === "fill" && fillTo) fillRange(fillTo);
    drag.current = null;
    setFillTo(null);
  }
  // Touch selects on tap, so a swipe still scrolls the sheet.
  function onClick(e: React.MouseEvent) {
    const pointer = (e.nativeEvent as PointerEvent).pointerType;
    if (pointer === "mouse" || (e.target as HTMLElement).closest("input,[data-handle]")) return;
    const p = cellAt(e.clientX, e.clientY);
    if (!p) return;
    if (!canPick() && !edit && p.c === active.c && p.r === active.r) return begin(cells[id] ?? "", "bar");
    press(p, false, false);
  }

  // Narrow screens may start with the selected cell out of view.
  useEffect(() => {
    goto(active);
    // Only once, when the sheet appears.
  }, []);

  // Put the caret in the right input when editing starts.
  const editing = edit !== null;
  useEffect(() => {
    if (!editing) return;
    const el = edit?.at === "cell" ? inCell.current : bar.current;
    if (el && document.activeElement !== el) {
      el.focus({ preventScroll: true });
      el.setSelectionRange(el.value.length, el.value.length);
    }
    // Only when editing starts, not on every keystroke.
  }, [editing]);

  const picked = useRef(onSelect);
  useEffect(() => {
    picked.current = onSelect;
  });
  useEffect(() => {
    const s = box(active, end);
    const list: string[] = [];
    for (let r = s.r1; r <= s.r2; r++) for (let c = s.c1; c <= s.c2; c++) list.push(addr(c, r));
    picked.current?.(list);
  }, [active, end]);

  const [demoText, setDemoText] = useState("");
  const latest = useRef({ cells, apply });
  useEffect(() => {
    latest.current = { cells, apply };
  });
  useEffect(() => {
    if (!demo || touched) return;
    const finish = () => {
      setDemoText("");
      if (!latest.current.cells[demo.cell]) latest.current.apply({ [demo.cell]: demo.formula });
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const once = setTimeout(finish);
      return () => clearTimeout(once);
    }
    let n = 0;
    let timer = setTimeout(function step() {
      n++;
      setDemoText(demo.formula.slice(0, n));
      timer = setTimeout(n < demo.formula.length ? step : finish, n < demo.formula.length ? 110 : 600);
    }, 1100);
    return () => {
      clearTimeout(timer);
      setDemoText("");
    };
  }, [demo, touched]);

  const word = edit?.text.startsWith("=") ? /(^|[^A-Za-z0-9_."$])([A-Za-z]{1,12})$/.exec(edit.text.slice(1, caret))?.[2] : undefined;
  const quoted = ((edit?.text.slice(0, caret).match(/"/g)?.length ?? 0) % 2) === 1;
  const suggestions = word && !quoted ? ALL_FUNCTIONS.filter((f) => f.startsWith(word.toUpperCase())).slice(0, 5) : [];
  function accept(name: string) {
    if (!edit || !word) return;
    const from = caret - word.length;
    const next = `${name}(`;
    type(edit.text.slice(0, from) + next + edit.text.slice(caret), from + next.length);
  }
  const call = edit?.text.startsWith("=") && !quoted ? callAt(edit.text, caret) : undefined;
  const current = value(id);
  const status = refused.on ? t.sheet.locked : isErr(current) ? (t.sheet.errors[current.err] ?? "") : "";

  const range = box(active, end);
  const many = range.c1 !== range.c2 || range.r1 !== range.r2;
  const filling = fillTo && box(active, { c: Math.max(end.c, fillTo.c), r: Math.max(end.r, fillTo.r) });
  const barText = edit ? edit.text : demoText || (cells[id] ?? "");
  const inputProps = {
    value: barText,
    maxLength: 400,
    spellCheck: false,
    autoComplete: "off",
    autoCapitalize: "off",
    autoCorrect: "off",
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const at = e.target === bar.current ? "bar" : "cell";
      if (!edit && id in locked) return refuse();
      setTip(null);
      setTouched(true);
      setHint(0);
      setEdit({ text: e.target.value, at, typed: edit?.typed });
      setCaret(e.target.selectionStart ?? e.target.value.length);
    },
    onSelect: (e: React.SyntheticEvent<HTMLInputElement>) => setCaret(e.currentTarget.selectionStart ?? 0),
    onKeyDown: onEditKey,
    onScroll: (e: React.UIEvent<HTMLInputElement>) => { if (e.currentTarget === bar.current && tint.current) tint.current.scrollLeft = e.currentTarget.scrollLeft; },
    onBlur: (e: React.FocusEvent) => {
      if (e.relatedTarget !== bar.current && e.relatedTarget !== inCell.current) commit();
    },
  };
  const tool = "inline-flex size-10 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-35 [&_svg]:size-4.5";
  const keep = (e: React.MouseEvent) => e.preventDefault();

  return (
    <div className={cn("flex min-h-0 flex-col overflow-hidden rounded-lg border border-border-strong bg-surface", className)}>
      <div className="flex items-center gap-1 border-b pr-1">
        <span className="mono w-14 shrink-0 border-r py-3 text-center text-xs font-medium" aria-live="polite">{id}</span>
        <div className="relative min-w-0 flex-1" data-tour="formula">
        {refs.length > 0 && !demoText && <div ref={tint} aria-hidden="true" className="mono pointer-events-none absolute inset-0 overflow-hidden px-2 text-base leading-11 whitespace-pre sm:text-[0.8125rem]"><Tinted text={barText} refs={refs} near={near} /></div>}
        <input ref={bar} {...inputProps} onPointerDown={() => setEdit((x) => x && { ...x, typed: false })} aria-label={`${t.sheet.formula} ${id}`} enterKeyHint="done" className={cn("mono relative h-11 w-full bg-transparent px-2 text-base outline-none sm:text-[0.8125rem]", refs.length > 0 && !demoText && "text-transparent caret-foreground")} />
        </div>
        {edit ? (
          <>
            {refs.length > 0 && <button type="button" onMouseDown={keep} onClick={lock} aria-label={`F4: ${t.sheet.tips.f4[1]}`} title={t.sheet.tips.f4[1]} className="mono min-h-10 rounded-md border border-b-3 border-border-strong px-2.5 text-xs font-bold hover:border-primary hover:text-primary-text">F4</button>}
            <button type="button" className={cn(tool, "text-primary-text")} onMouseDown={keep} onClick={() => commit({ c: 0, r: 1 })} aria-label={t.sheet.ok}><Check /></button>
          </>
        ) : (
          <>
            <button type="button" className={tool} onClick={() => { if (fillDown()) say("down"); }} aria-label={t.sheet.fill} title={`${t.sheet.fill} (Ctrl+D)`}><ArrowDownToLine /></button>
            <button type="button" className={tool} onClick={undo} disabled={!past.length} aria-label={t.sheet.undo} title={`${t.sheet.undo} (Ctrl+Z)`}><Undo2 /></button>
            <button type="button" className={tool} onClick={reset} aria-label={t.sheet.reset} title={t.sheet.reset}><RotateCcw /></button>
            <button type="button" data-tour="keys" className={cn(tool, "pointer-coarse:hidden")} onClick={() => setHelp(true)} aria-label={t.sheet.shortcuts} title={t.sheet.shortcuts}><Keyboard /></button>
          </>
        )}
      </div>

      <div className={cn("flex min-h-9 items-center gap-1 overflow-x-auto border-b bg-surface-2 px-2 text-[0.8125rem] whitespace-nowrap text-muted-foreground transition-colors", status && !edit && "bg-danger-soft font-semibold text-danger", refused.on && "bg-[#c4301a] text-white")} aria-live="polite">
        {suggestions.length ? (
          suggestions.map((f, i) => (
            <button key={f} type="button" onMouseDown={keep} onClick={() => accept(f)} className={cn("mono rounded-sm px-2 py-1.5 text-xs font-medium text-primary-text hover:bg-primary-soft", i === Math.min(hint, suggestions.length - 1) && "bg-primary-soft ring-1 ring-primary")}>{f}</button>
          ))
        ) : call ? (
          <span className="mono text-xs">
            {call.name}(
            {syntax[call.name].split(", ").map((a, i, all) => (
              <span key={i} className={cn(i === Math.min(call.arg, all.length - 1) && "font-bold text-foreground")}>{a}{i < all.length - 1 && ", "}</span>
            ))}
            )
          </span>
        ) : (
          <span key={refused.on ? refused.n : 0} data-refused={refused.on || undefined} className={cn("flex items-center gap-2", refused.on && "anim-deny")}>{status && <CircleAlert aria-hidden="true" className="size-4.5 shrink-0" />}{status || t.sheet.idle}</span>
        )}
      </div>

      <div className="flex gap-1 overflow-x-auto border-b px-1.5 py-1 pointer-fine:hidden" role="group" aria-label={t.sheet.keys}>
        {["=", "SUM(", "(", ")", ":", ",", '"', "$", "+", "-", "*", "/", ">", "<", "&"].map((k) => (
          <button key={k} type="button" onMouseDown={keep} onClick={() => insert(k)} className="mono min-h-11 min-w-11 shrink-0 rounded-md bg-muted px-2 text-sm font-medium">{k.replace("SUM(", "SUM")}</button>
        ))}
      </div>

      <div
        ref={grid} data-tour="sheet" role="grid" tabIndex={0} aria-label={t.sheet.label} aria-activedescendant={`cell-${id}`}
        className="relative min-h-0 flex-1 overflow-auto outline-none [scrollbar-width:thin]"
        onKeyDown={onGridKey} onCopy={onCopy} onCut={onCut} onPaste={onPaste}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
        onMouseDown={(e) => { if (!(e.target as HTMLElement).closest("input")) e.preventDefault(); }}
        onClick={onClick}
        onDoubleClick={() => { if (!edit) begin(cells[id] ?? "", "cell"); }}
      >
        <table className="min-w-full table-fixed border-separate border-spacing-0 text-[0.84375rem] select-none" style={{ width: widths.reduce((a, b) => a + b, 40) }}>
          <colgroup>
            <col style={{ width: 40 }} />
            {widths.map((w, c) => <col key={c} style={{ width: w }} />)}
          </colgroup>
          <thead>
            <tr role="row">
              <th className="sticky top-0 left-0 z-20 h-7 border-r border-b border-grid-line bg-grid-head" />
              {widths.map((_, c) => (
                <th key={c} scope="col" className={cn("sticky top-0 z-10 h-7 border-r border-b border-grid-line bg-grid-head text-xs font-medium text-muted-foreground", between(c, range.c1, range.c2) && "bg-primary-soft text-primary-text")}>{colName(c)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }, (_, r) => (
              <tr key={r} role="row">
                <th scope="row" className={cn("sticky left-0 z-10 h-8 border-r border-b border-grid-line bg-grid-head text-xs font-medium text-muted-foreground", between(r, range.r1, range.r2) && "bg-primary-soft text-primary-text")}>{r + 1}</th>
                {widths.map((_, c) => {
                  const cell = addr(c, r);
                  const v = value(cell);
                  const isActive = c === active.c && r === active.r;
                  const selected = between(c, range.c1, range.c2) && between(r, range.r1, range.r2);
                  const inFill = filling && between(c, filling.c1, filling.c2) && between(r, filling.r1, filling.r2);
                  // One outline per range. Written more than once, the outline splits into the colour of each address.
                  const hits = outlines.filter(({ b }) => between(c, b.c1, b.c2) && between(r, b.r1, b.r2));
                  const times = hits.find(({ b, at }) => at.length > 1 && r === b.r1 && c === (typeof v === "number" ? b.c1 : b.c2))?.at.length;
                  const mark = marks?.[cell];
                  const typing = isActive && (edit || demoText);
                  const corner = c === range.c2 && r === range.r2 && !edit;
                  const wave = marks && Object.values(marks).every((m) => m === "ok") ? Object.keys(marks).map((k) => parseAddr(k)!) : null;
                  return (
                    <td
                      key={c} id={`cell-${cell}`} role="gridcell" data-cell={cell} aria-selected={selected}
                      className={cn(
                        "relative h-8 border-r border-b border-grid-line p-0",
                        targets.includes(cell) && "bg-task",
                        mark === "bad" && "anim-shake bg-danger-soft",
                        selected && !isActive && "bg-[color-mix(in_srgb,var(--primary)_26%,var(--surface))]",
                        inFill && "outline outline-1 -outline-offset-1 outline-primary outline-dashed",
                      )}
                    >
                      <span
                        key={flash.ids.has(cell) ? flash.n : 0}
                        className={cn(
                          "block h-full truncate px-2 leading-8 tabular-nums",
                          typeof v === "number" && "text-right",
                          typeof v === "boolean" && "text-center",
                          isErr(v) && "text-center text-danger",
                          r === 0 && cell in start && typeof v === "string" && "font-semibold",
                          flash.n > 0 && flash.ids.has(cell) && "anim-flash",
                          wave && "anim-wave",
                        )}
                        style={wave ? { animationDelay: `${Math.min(...wave.map((w) => Math.hypot(w.c - c, w.r - r))) * 55}ms` } : undefined}
                      >
                        {typing && !edit ? demoText : show(cell)}
                      </span>
                      {hits.map(({ b, at }, level) => {
                        const [gap, wide] = [Math.min(level, 3) * 3, at.includes(near) || at.length > 1 ? 3 : 2];
                        const parts = at.slice(0, 4);
                        const [top, right, bottom, left] = [r === b.r1, c === b.c2, r === b.r2, c === b.c1];
                        return (
                          <span
                            key={at[0]} data-ref={at.join(" ")} className={cn("pointer-events-none absolute", at.length === 1 && at[0] === near && "anim-ref")}
                            style={{
                              // Only the outer edge of the range gets a line, like in Excel.
                              borderStyle: "solid", borderColor: `var(--ref-${at[0] % 4})`, borderImage: at.length > 1 ? `${split(parts, () => 100)} 1` : undefined,
                              borderWidth: [top, right, bottom, left].map((on) => `${on ? wide : 0}px`).join(" "),
                              inset: [top, right, bottom, left].map((on) => `${on ? gap : 0}px`).join(" "),
                              background: split(parts, (i) => (i === near ? 32 : at.length > 1 ? 20 : 10)),
                            }}
                          />
                        );
                      })}
                      {times && <span className={cn("mono pointer-events-none absolute top-1/2 z-4 -translate-y-1/2 rounded-xs bg-foreground px-1 text-[0.625rem] leading-4 font-bold text-background", typeof v === "number" ? "left-1.5" : "right-1.5")}>{times}x</span>}
                      {many && selected && !edit && <span className={cn("pointer-events-none absolute -inset-px z-4 border-primary", r === range.r1 && "border-t-2", r === range.r2 && "border-b-2", c === range.c1 && "border-l-2", c === range.c2 && "border-r-2")} />}
                      {isActive && refused.on && <span key={refused.n} className="anim-deny pointer-events-none absolute -inset-px z-6 border-3 border-danger bg-danger/20" />}
                      {isActive && (!many || edit) && <span className="pointer-events-none absolute -inset-px z-5 border-2 border-primary" />}
                      {isActive && edit && (
                        edit.at === "cell" ? (
                          <>
                            <span aria-hidden="true" style={{ width: `max(100%, ${edit.text.length + 3}ch)` }} className="mono pointer-events-none absolute inset-y-0 left-0 z-10 bg-surface px-2 text-xs leading-8 whitespace-pre ring-2 ring-primary"><Tinted text={edit.text} refs={refs} near={near} /></span>
                            <input ref={inCell} {...inputProps} aria-label={`${t.sheet.formula} ${id}`} style={{ width: `max(100%, ${edit.text.length + 3}ch)` }} className="mono absolute inset-y-0 left-0 z-11 bg-transparent px-2 text-xs text-transparent caret-foreground outline-none" />
                          </>
                        ) : (
                          <span className="mono pointer-events-none absolute inset-y-0 left-0 z-10 min-w-full bg-surface px-2 text-xs leading-8 whitespace-nowrap ring-2 ring-primary"><Tinted text={edit.text} refs={refs} near={near} /><span className="anim-caret">|</span></span>
                        )
                      )}
                      {corner && <span data-handle="" className="absolute -right-1 -bottom-1 z-10 size-2.5 cursor-crosshair touch-none border-2 border-surface bg-primary before:absolute before:-inset-2.5 pointer-coarse:-right-1.5 pointer-coarse:-bottom-1.5 pointer-coarse:size-3.5" />}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {tip && <Tell tip={tip} grid={grid} onClose={() => setTip(null)} />}
      {help && (
        <Modal label={t.sheet.shortcuts} onClose={() => setHelp(false)} className="max-w-xl">
          <h2 className="pr-10 text-2xl">{t.sheet.shortcuts}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t.sheet.fnHint}</p>
          <dl className="stagger mt-4 max-h-[60dvh] divide-y overflow-y-auto rounded-md border bg-surface px-4">
            {Object.values(t.sheet.tips).map(([keys, title]) => <div key={keys} className="flex min-h-11 items-center justify-between gap-4 py-1.5"><dd className="font-semibold">{title}</dd><dt className="shrink-0"><Keys keys={keys} /></dt></div>)}
          </dl>
        </Modal>
      )}
    </div>
  );
}
