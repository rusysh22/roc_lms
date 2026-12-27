"use client";
import { ArrowRight, Check, CircleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { Exercise, L } from "@/content/types";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import { useDraft } from "@/lib/draft";
import { practicePoints } from "@/lib/progress";
import { formatValue, type Cells } from "@/lib/sheet/engine";
import { checkAnswer, openHint, openSolution } from "@/server/actions";
import { useLocale } from "./locale";
import { toast, useNudge } from "./feedback";
import { Mission } from "./mission";
import { Party } from "./party";
import { RewardLines } from "./reward";
import { Sheet } from "./sheet";
import { Tour } from "./tour";
import { Button, Rich } from "./ui";

/** Exercise without its solution, safe to send to the browser. */
export type PublicExercise = Omit<Exercise, "solution" | "hints" | "vary"> & { targets: string[]; hintCount: number; needs: { name: string; what: L; syntax: string }[] };
export type Saved = { answer: Cells; attempts: number; hints: L[]; solved: boolean; seen: boolean };
type Result = Extract<Awaited<ReturnType<typeof checkAnswer>>, { status: "graded" }>;

export function Practice({ exercise: ex, saved, signedIn, points, next, top }: {
  exercise: PublicExercise; saved: Saved | null; signedIn: boolean; points: number;
  next: { href: string; label: string }; top?: React.ReactNode;
}) {
  const { locale, t } = useLocale();
  const p = t.practice;
  const router = useRouter();
  const start = useMemo(() => ({ ...saved?.answer, ...ex.cells }), [saved, ex]);
  const [cells, setCells] = useState<Cells>(start);
  const [sheetKey, setSheetKey] = useState(0);
  const [initial, setInitial] = useState(start);
  const [result, setResult] = useState<Result | null>(null);
  const [party, setParty] = useState(false);
  const [attempts, setAttempts] = useState(saved?.attempts ?? 0);
  const [solved, setSolved] = useState(saved?.solved ?? false);
  const [seen, setSeen] = useState(saved?.seen ?? false);
  const [hints, setHints] = useState<L[]>(saved?.hints ?? []);
  const [tab, setTab] = useState<"task" | "sheet">("task");
  const jump = useRef<((cell: string) => void) | null>(null);
  const [pending, startCheck] = useTransition();

  // Changing the language reloads the page. Typed answers, opened hints, and the tab come back.
  const draft = useMemo(() => ({ cells, hints, tab }), [cells, hints, tab]);
  useDraft(`exercise:${ex.id}`, draft, (kept) => {
    const all = { ...kept.cells, ...ex.cells };
    setInitial(all);
    setCells(all);
    setSheetKey((k) => k + 1);
    setTab(kept.tab);
    setHints((now) => (kept.hints.length > now.length ? kept.hints : now));
  });

  const answers = () => Object.fromEntries(Object.entries(cells).filter(([k]) => !(k in ex.cells)));
  const check = () =>
    startCheck(async () => {
      try {
        const r = await checkAnswer(ex.id, answers());
        if (r.status !== "graded") return toast("error", p.failed);
        setResult(r);
        setAttempts(r.attempts);
        if (r.result.ok) {
          setSolved(true);
          setParty(true);
          router.refresh();
        }
      } catch {
        toast("error", p.failed);
      }
    });
  // Ctrl and Enter first saves what is being typed. With nothing open, it checks the answer.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.repeat || e.defaultPrevented) return;
      // The menu is always in the page, so only a window that can be seen counts.
      const covered = [...document.querySelectorAll("[role=dialog], dialog[open]")].some((el) => el.checkVisibility());
      if (pending || result?.result.ok || covered || (e.target as Element | null)?.closest?.("a, input, textarea")) return;
      e.preventDefault();
      check();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  const hint = async () => {
    const h = await openHint(ex.id, hints.length);
    if (h) setHints((list) => [...list, h]);
  };
  const solution = async () => {
    const s = await openSolution(ex.id);
    if (!s) return;
    if (!solved) setSeen(true);
    const all = { ...ex.cells, ...s };
    setInitial(all);
    setCells(all);
    setResult(null);
    setSheetKey((k) => k + 1);
    setTab("sheet");
  };

  const marks = result && Object.fromEntries(result.result.cells.map((c) => [c.cell, c.ok ? "ok" : "bad"] as const));
  const show = (cell: string, v: Result["result"]["cells"][number]["got"]) => {
    const text = formatValue(v, ex.formats?.[cell], locale);
    return `\`${text || '""'}\``;
  };
  const go = signedIn ? next : { href: `/${locale}/sign-up?next=${encodeURIComponent(next.href)}`, label: p.signUp };
  const nextButton = useNudge<HTMLAnchorElement>(solved && Boolean(result?.result.ok) && !party);

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <div role="tablist" className="sticky top-16 z-30 grid grid-cols-2 border-b bg-surface lg:hidden">
        {(["task", "sheet"] as const).map((k) => (
          <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)} className="min-h-12 border-b-3 border-transparent font-semibold text-muted-foreground aria-selected:border-primary aria-selected:text-foreground">
            {k === "task" ? p.tabTask : p.tabSheet}
          </button>
        ))}
      </div>

      <section className={cn("min-h-0 overflow-y-auto bg-surface p-4 lg:block lg:w-104 lg:shrink-0 lg:border-r lg:p-5", tab !== "task" && "max-lg:hidden")}>
        {top}
        <Mission exercise={ex} cells={cells} marks={marks ?? undefined} points={practicePoints(points, signedIn ? hints.length : 0, seen)} solved={solved} hints={hints} attempts={attempts} signedIn={signedIn}
          onHint={hint} onSolution={solution} onCell={(c) => { setTab("sheet"); requestAnimationFrame(() => jump.current?.(c)); }} />
        <Button className="mt-5 w-full lg:hidden" onClick={() => setTab("sheet")}>{p.openSheet}<ArrowRight aria-hidden="true" /></Button>
      </section>

      <section className={cn("flex min-h-0 min-w-0 flex-1 flex-col gap-3 p-3 lg:flex lg:p-4", tab !== "sheet" && "max-lg:hidden")}>
        <Sheet
          key={sheetKey} jump={jump} className="max-lg:h-[58dvh] lg:flex-1" cells={initial} locked={ex.cells} formats={ex.formats} targets={ex.targets}
          marks={marks ?? undefined} minCols={9} minRows={16}
          onChange={(c) => { setCells(c); setResult(null); }}
        />
        <div data-dock="" className="panel flex flex-wrap items-start justify-between gap-4 p-4 max-lg:sticky max-lg:bottom-2 max-lg:z-20 max-lg:shadow-lg">
          <div className="min-w-0 flex-1 basis-60" aria-live="polite" data-testid="feedback">
            {!result && <Rich className="text-muted-foreground" text={ex.task[locale]} />}
            {result?.result.ok && (
              <div className="anim-rise">
                <p className="flex items-center gap-2 text-lg font-bold text-primary-text"><Check aria-hidden="true" className="size-5" />{p.right}</p>
                {result.reward ? (result.reward.points > 0 ? !party && <RewardLines reward={result.reward} /> : <p className="text-sm text-muted-foreground">{p.again}</p>) : <p>{p.rightGuest}</p>}
              </div>
            )}
            {result && !result.result.ok && (
              <div className="anim-rise">
                <p className="flex items-center gap-2 font-bold text-danger"><CircleAlert aria-hidden="true" className="size-5" />{p.wrong}</p>
                <ul className="mt-1 max-h-36 space-y-1 overflow-y-auto">
                  {result.result.cells.filter((c) => !c.ok).map((c) => (
                    <li key={c.cell}><Rich as="span" text={`\`${c.cell}\` ${fill(p.reasons[c.reason!], { got: show(c.cell, c.got), expected: show(c.cell, c.expected) })}`} /></li>
                  ))}
                  {result.result.cells.every((c) => c.ok) && result.result.missing.length > 0 && <li><Rich as="span" text={fill(p.missing, { names: result.result.missing.map((m) => `\`${m}\``).join(", ") })} /></li>}
                </ul>
              </div>
            )}
          </div>
          {result?.result.ok ? (
            !party && <Button asChild size="lg" className="anim-beat max-sm:w-full"><Link ref={nextButton} href={go.href}>{go.label}<ArrowRight aria-hidden="true" /></Link></Button>
          ) : (
            <Button size="lg" data-tour="check" aria-keyshortcuts="Control+Enter" onClick={check} busy={pending} className="max-sm:w-full"><Check aria-hidden="true" />{pending ? p.checking : p.check}<kbd aria-hidden="true" className="mono rounded-sm bg-current/15 px-1.5 text-sm font-semibold pointer-coarse:hidden">Ctrl + Enter</kbd></Button>
          )}
        </div>
      </section>
      <Tour name="practice" />
      {party && result && (
        <Party next={go} onClose={() => setParty(false)}>
          {result.reward ? (result.reward.points > 0 ? <RewardLines reward={result.reward} /> : <p>{p.again}</p>) : <p>{p.rightGuest}</p>}
        </Party>
      )}
    </div>
  );
}
