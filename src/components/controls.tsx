"use client";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "./locale";

/** On or off, readable at a glance: colour, icon, and position all change. */
export function Switch({ checked, onChange, label, hint, disabled, hideLabel, className }: { checked: boolean; onChange: (on: boolean) => void; label: string; hint?: string; disabled?: boolean; hideLabel?: boolean; className?: string }) {
  const id = useId();
  return (
    <span className={cn("inline-flex min-h-11 items-center gap-3", className)}>
      <button type="button" role="switch" aria-checked={checked} aria-labelledby={id} disabled={disabled} onClick={() => onChange(!checked)}
        className={cn("relative h-8 w-15 shrink-0 rounded-md border-2 transition-colors before:absolute before:-inset-2 disabled:opacity-50", checked ? "border-on bg-on" : "border-border-strong bg-muted")}>
        <span className={cn("absolute top-0.5 left-0.5 flex size-6 items-center justify-center rounded-sm bg-white shadow transition-transform [&_svg]:size-4", checked ? "translate-x-7 text-[#0b2e1b]" : "text-[#5b655f]")}>{checked ? <Check aria-hidden="true" strokeWidth={3} /> : <X aria-hidden="true" strokeWidth={3} />}</span>
      </button>
      <span className={hideLabel ? "sr-only" : "min-w-0"}>
        <span id={id} onClick={() => !disabled && onChange(!checked)} className="cursor-pointer font-semibold">{label}</span>
        {hint && <span className="block text-sm text-muted-foreground">{hint}</span>}
      </span>
    </span>
  );
}

/** A framed row of choices, one active. */
export function Segmented<T extends string>({ label, value, onChange, options, className }: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: React.ReactNode; name?: string }[]; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cn("scroll-x flex max-w-full min-w-0 gap-1 overflow-x-auto rounded-md border border-border-strong bg-surface p-1", className)}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} aria-label={o.name} title={o.name} onClick={(e) => { onChange(o.value); e.currentTarget.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); }}
          className="flex min-h-9 flex-1 shrink-0 items-center justify-center gap-2 rounded-sm px-3 font-semibold whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-pressed:bg-foreground aria-pressed:text-background">{o.label}</button>
      ))}
    </div>
  );
}

export type Option = { value: string; label: string; note?: string; group?: string; icon?: React.ReactNode };
/** Dropdown with a search box. Works with the mouse, touch, and the keyboard. */
export function Combo({ label, value, onChange, options, hideLabel, className }: { label: string; value: string; onChange: (v: string) => void; options: Option[]; hideLabel?: boolean; className?: string }) {
  const { t } = useLocale();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const q = query.trim().toLowerCase();
  const found = options.filter((o) => `${o.label} ${o.note ?? ""} ${o.group ?? ""}`.toLowerCase().includes(q));
  const current = options.find((o) => o.value === value);
  const place = () => {
    const [a, p] = [trigger.current?.getBoundingClientRect(), panel.current];
    if (!a || !p) return;
    const below = innerHeight - a.bottom;
    const up = below < 300 && a.top > below;
    const width = Math.min(Math.max(a.width, 260), innerWidth - 16);
    Object.assign(p.style, {
      width: `${width}px`, left: `${Math.min(Math.max(8, a.left), innerWidth - width - 8)}px`,
      top: up ? "auto" : `${a.bottom + 6}px`, bottom: up ? `${innerHeight - a.top + 6}px` : "auto", maxHeight: `${Math.min(380, (up ? a.top : below) - 14)}px`,
    });
  };
  const toggled = (on: boolean) => {
    setOpen(on);
    if (on) {
      setQuery("");
      setAt(Math.max(0, options.findIndex((o) => o.value === value)));
      requestAnimationFrame(() => {
        panel.current?.querySelector("input")?.focus({ preventScroll: true });
        panel.current?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" });
      });
      addEventListener("scroll", place, true);
      addEventListener("resize", place);
    } else {
      removeEventListener("scroll", place, true);
      removeEventListener("resize", place);
    }
  };
  const choose = (v: string) => {
    onChange(v);
    panel.current?.hidePopover();
    trigger.current?.focus();
  };
  const onKey = (e: React.KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step && found.length) {
      const n = (at + step + found.length) % found.length;
      setAt(n);
      document.getElementById(`${id}-${n}`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && found[at]) choose(found[at].value);
    else if (e.key !== "Enter") return;
    e.preventDefault();
  };
  return (
    <div className={className}>
      <span id={`${id}-l`} className={hideLabel ? "sr-only" : "mb-1.5 block font-semibold"}>{label}</span>
      <button ref={trigger} type="button" popoverTarget={`${id}-p`} aria-haspopup="listbox" aria-expanded={open} aria-labelledby={`${id}-l ${id}-v`} className="field flex items-center justify-between gap-2 text-left font-medium hover:border-foreground">
        <span className="flex min-w-0 items-center gap-2.5">{current?.icon}<span id={`${id}-v`} className="truncate">{current?.label ?? t.ui.choose}</span></span><ChevronDown aria-hidden="true" className={cn("size-5 shrink-0 transition-transform", open && "rotate-180")} />
      </button>
      <div ref={panel} id={`${id}-p`} popover="auto" onBeforeToggle={place} onToggle={(e) => toggled(e.newState === "open")} className="anim-pop fixed inset-auto m-0 flex-col overflow-hidden rounded-lg border border-border-strong bg-surface p-0 text-foreground shadow-2xl open:flex">
        {open && (
          <>
            <label className="relative block shrink-0 border-b"><Search aria-hidden="true" className="absolute top-3.5 left-3.5 size-4.5" />
              <input role="combobox" aria-expanded="true" aria-controls={`${id}-list`} aria-activedescendant={found[at] ? `${id}-${at}` : undefined} aria-label={`${label}: ${t.ui.find}`} value={query} placeholder={t.ui.find} autoComplete="off" onKeyDown={onKey} onChange={(e) => { setQuery(e.target.value); setAt(0); }} className="h-12 w-full bg-transparent pr-3 pl-10.5 text-base outline-none" />
            </label>
            <ul id={`${id}-list`} role="listbox" aria-label={label} className="min-h-0 flex-1 overflow-y-auto p-1.5">
              {found.map((o, i) => (
                <li key={o.value} role="presentation">
                  {o.group && o.group !== found[i - 1]?.group && <p className="px-2.5 pt-3 pb-1 text-sm font-bold text-muted-foreground">{o.group}</p>}
                  <div id={`${id}-${i}`} role="option" aria-selected={o.value === value} onClick={() => choose(o.value)} onPointerMove={() => i !== at && setAt(i)}
                    className={cn("flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2.5 py-1.5 font-medium", i === at && "bg-muted", o.value === value && "font-bold text-primary-text")}>
                    {o.icon}<span className="min-w-0 flex-1">{o.label}</span>{o.note && <span className="shrink-0 text-sm font-semibold text-muted-foreground tabular-nums">{o.note}</span>}{o.value === value && <Check aria-hidden="true" className="size-4.5 shrink-0" />}
                  </div>
                </li>
              ))}
              {!found.length && <li className="p-3 text-muted-foreground">{t.ui.nothing}</li>}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
