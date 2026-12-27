"use client";
import { ArrowDown, ArrowLeft, ArrowUp, Check, ExternalLink, GripVertical, PencilLine, Plus, Trash2, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { audiences, covers, locales, type Audience, type Cover, type L, type Locale } from "@/content/types";
import { cms, type Cms } from "@/i18n/cms";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import type { SaveResult } from "@/server/cms-actions";
import { Flag } from "../flag";
import { useLocale } from "../locale";
import { Segmented, Switch } from "../controls";
import { ask, toast } from "../feedback";
import { shift } from "../flow";
import { Badge, Button } from "../ui";

export function useCms() {
  const { locale, languages, t } = useLocale();
  return { locale, languages, t, c: cms[locale] };
}

/** One text in two languages. The switch above the form picks which one is edited. */
export function TextL({ label, value, onChange, lang, rows, max = 600, hint, eg }: { eg: keyof Cms["eg"]; label: string; value: L; onChange: (v: L) => void; lang: Locale; rows?: number; max?: number; hint?: string }) {
  const { languages } = useLocale();
  const props = {
    value: value[lang], maxLength: max, placeholder: (lang === "en" && value.id) || cms[lang].eg[eg], className: cn("field", rows && "py-2.5 leading-6"),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const text = e.target.value;
      // English that merely mirrors the Indonesian text keeps following it.
      const mirrors = value.en === value.id || (languages.length === 1 && !value[lang === "id" ? "en" : "id"]);
      onChange((lang === "id" || languages.length === 1) && mirrors ? { id: text, en: text } : { ...value, [lang]: text });
    },
  };
  return (
    <label className="block">
      <span className="mb-1.5 block font-semibold">{label}</span>
      {rows ? <textarea rows={rows} {...props} /> : <input {...props} />}
      {hint && <span className="mt-1 block text-sm text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function LangSwitch({ lang, onChange }: { lang: Locale; onChange: (l: Locale) => void }) {
  const { c, languages } = useCms();
  // With one language there is nothing to choose, and the texts show that one.
  const only = languages.length === 1 ? languages[0] : null;
  useEffect(() => { if (only && only !== lang) onChange(only); }, [only, lang, onChange]);
  if (only) return null;
  return (
    <div data-tour="lang" className="flex w-fit flex-wrap items-center gap-x-4 gap-y-2">
      <Segmented label={c.editor.language} value={lang} onChange={onChange} options={locales.map((l) => ({ value: l, label: <><Flag locale={l} />{l === "id" ? "Indonesia" : "English"}</> }))} />
      {lang === "en" && <p className="text-sm text-muted-foreground">{c.editor.languageHint}</p>}
    </div>
  );
}

/** Icon first, label on hover or focus. Deleting turns solid red. */
export function Act({ icon: Icon, label, name, danger, href, className, ...props }: { icon: LucideIcon; label: string; name?: string; danger?: boolean; href?: string } & Omit<React.ComponentProps<"button">, "name">) {
  const shared = { className: cn("act [&_svg]:size-4.5 [&_svg]:shrink-0", className), "aria-label": name ? `${label}: ${name}` : label, "data-danger": danger ? "" : undefined };
  const body = <><Icon aria-hidden="true" /><span aria-hidden="true">{label}</span></>;
  return href ? <a href={href} target="_blank" rel="noopener" {...shared}>{body}</a> : <button type="button" {...shared} {...props}>{body}</button>;
}
const small = "flex size-10 items-center justify-center rounded-md hover:bg-muted disabled:opacity-30 [&_svg]:size-4.5";
export function Move({ at, count, onMove, onRemove, name }: { at: number; count: number; onMove: (by: 1 | -1) => void; onRemove?: () => void; name: string }) {
  const { c } = useCms();
  return (
    <span className="flex shrink-0">
      {count > 1 && <span data-grip="" title={c.list.drag} className={cn(small, "cursor-grab touch-none text-muted-foreground max-sm:hidden")}><GripVertical aria-hidden="true" /></span>}
      <button type="button" className={small} disabled={!at} onClick={() => onMove(-1)} aria-label={`${c.list.up}: ${name}`} title={c.list.up}><ArrowUp aria-hidden="true" /></button>
      <button type="button" className={small} disabled={at === count - 1} onClick={() => onMove(1)} aria-label={`${c.list.down}: ${name}`} title={c.list.down}><ArrowDown aria-hidden="true" /></button>
      {onRemove && <Act danger icon={Trash2} label={c.editor.remove} name={name} onClick={onRemove} />}
    </span>
  );
}

export function CoverPick({ label, name, value, onChange }: { label: string; name: string; value: Cover; onChange: (v: Cover) => void }) {
  return (
    <fieldset><legend className="mb-1.5 font-semibold">{label}</legend><div className="flex flex-wrap gap-2">
      {covers.map((k) => <label key={k} className="cursor-pointer"><input type="radio" name={name} value={k} checked={value === k} onChange={() => onChange(k)} aria-label={k} className="peer sr-only" /><span data-color={k} className="cover block size-10 rounded-md outline-offset-2 peer-checked:outline-3 peer-checked:outline-foreground peer-focus-visible:outline-3 peer-focus-visible:outline-primary" /></label>)}
    </div></fieldset>
  );
}
/** Who may open something: everyone, members, or full access. */
export function WhoPick({ value, onChange }: { value: Audience; onChange: (v: Audience) => void }) {
  const { c } = useCms();
  return <div><p className="mb-1.5 font-semibold">{c.who.label}</p><Segmented label={c.who.label} value={value} onChange={onChange} className="w-fit" options={audiences.map((v) => ({ value: v, label: c.who[v] }))} /></div>;
}

/** List helpers that never mutate. */
export const put = <T,>(list: T[], at: number, v: T) => list.map((x, i) => (i === at ? v : x));
export const drop = <T,>(list: T[], at: number) => list.filter((_, i) => i !== at);
export const swap = <T,>(list: T[], at: number, by: 1 | -1) => shift(list, at, at + by);

export type Status = "DRAFT" | "PUBLISHED";
/** Turns a refused save into a message the owner can act on. */
export function useProblem() {
  const { c } = useCms();
  return (r: { code: string; where?: string } | null) => toast("error", r ? fill(c.errors[r.code] ?? c.editor.failed, { where: r.where ?? "" }) : c.editor.failed);
}

/** Title, on and off switch, and the save button. Stays in view while editing. */
export function EditorBar<T>({ title, back, preview, status: first, value, save, remove, onSaved }: {
  title: string; back: string; preview: string; status: Status; value: T;
  save: (value: T, status: Status) => Promise<SaveResult<T>>; remove: () => Promise<SaveResult<null>>;
  /** Returns the value that now matches the server. */
  onSaved?: (saved: T, sent: T) => T;
}) {
  const { c } = useCms();
  const e = c.editor;
  const router = useRouter();
  const problem = useProblem();
  const [status, setStatus] = useState(first);
  const [stored, setStored] = useState(value);
  const [pending, start] = useTransition();
  const dirty = stored !== value;
  const live = status === "PUBLISHED";
  useEffect(() => {
    if (!dirty) return;
    // Closing the tab can only be stopped by the browser itself. Links inside the CMS use our own question.
    const closing = (ev: BeforeUnloadEvent) => ev.preventDefault();
    const leaving = (ev: MouseEvent) => {
      const link = (ev.target as HTMLElement).closest?.<HTMLAnchorElement>("a[href]");
      if (!link || link.target === "_blank" || ev.ctrlKey || ev.metaKey || ev.shiftKey || link.origin !== location.origin) return;
      ev.preventDefault();
      ev.stopPropagation();
      ask({ title: e.leave, body: e.leaveBody, danger: true }).then((ok) => { if (ok) router.push(link.pathname + link.search); });
    };
    addEventListener("beforeunload", closing);
    document.addEventListener("click", leaving, true);
    return () => {
      removeEventListener("beforeunload", closing);
      document.removeEventListener("click", leaving, true);
    };
  }, [dirty, e, router]);
  const run = (next: Status) =>
    start(async () => {
      const r = await save(value, next).catch(() => null);
      if (!r?.ok) return problem(r);
      toast("success", next === status ? e.saved : fill(next === "PUBLISHED" ? e.live : e.hidden, { name: title }));
      setStatus(next);
      setStored(onSaved ? onSaved(r.data, value) : value);
    });
  const destroy = async () => {
    if (!(await ask({ title: fill(e.removeAsk, { name: title }), body: e.removeBody, yes: e.remove, danger: true }))) return;
    start(async () => {
      const r = await remove().catch(() => null);
      if (!r?.ok) return problem(r);
      toast("success", fill(e.removed, { name: title }));
      setStored(value);
      router.push(back);
    });
  };
  return (
    <div data-tour="bar" className="sticky top-16 z-20 border-b border-border-strong bg-surface lg:top-0">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link href={back} aria-label={e.back} title={e.back} className={small}><ArrowLeft aria-hidden="true" /></Link>
          <h1 className="truncate text-xl">{title}</h1>
          {dirty && <Badge tone="wait" icon={PencilLine}>{e.dirty}</Badge>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Act icon={ExternalLink} label={e.preview} href={preview} />
          <Act danger icon={Trash2} label={e.remove} disabled={pending} onClick={destroy} />
          <Switch checked={live} disabled={pending} onChange={(on) => run(on ? "PUBLISHED" : "DRAFT")} label={c.status.PUBLISHED} className="mx-2" />
          <Button busy={pending} onClick={() => run(status)}><Check aria-hidden="true" />{e.save}</Button>
        </div>
      </div>
    </div>
  );
}

export function NewItem({ label, eg, action }: { label: string; eg: "title" | "case" | "exercise" | "talk"; action: (form: FormData) => Promise<void> }) {
  const { c } = useCms();
  const [pending, start] = useTransition();
  return (
    <form action={(f) => start(() => action(f))} className="flex w-full gap-2 sm:w-auto">
      <input name="title" required minLength={2} maxLength={90} placeholder={c.eg[eg]} aria-label={label} className="field min-w-0 flex-1 sm:w-72" />
      <Button busy={pending}><Plus aria-hidden="true" />{c.list.create}</Button>
    </form>
  );
}
