"use client";
import { Check, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { checkQuiz } from "@/server/actions";
import { cn } from "@/lib/cn";
import { useDraft } from "@/lib/draft";
import { useLocale } from "./locale";
import { toast, useNudge } from "./feedback";
import { Party } from "./party";
import { Finished } from "./reading";
import { RewardLines } from "./reward";
import { Button, Rich } from "./ui";

type Result = NonNullable<Awaited<ReturnType<typeof checkQuiz>>>;
export function Quiz({ course, lesson, questions, next }: { course: string; lesson: string; questions: { q: string; options: string[] }[]; next: { href: string; label: string } }) {
  const { locale, t } = useLocale();
  const router = useRouter();
  const [picks, setPicks] = useState<(number | null)[]>(() => questions.map(() => null));
  useDraft(`quiz:${course}/${lesson}`, picks, (kept) => { if (kept.length === questions.length) setPicks(kept); });
  const [result, setResult] = useState<Result | null>(null);
  const [party, setParty] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const ready = !picks.includes(null);
  const button = useNudge<HTMLButtonElement>(ready && !result);
  const [pending, start] = useTransition();
  const check = () => {
    const jump = (i: number) => list.current?.querySelectorAll("fieldset")[i]?.scrollIntoView({ block: "center", behavior: "smooth" });
    if (!ready) {
      toast("warning", t.lesson.pickAll);
      return jump(picks.indexOf(null));
    }
    start(async () => {
      const r = await checkQuiz(course, lesson, picks as number[]).catch(() => null);
      setResult(r);
      if (!r) return toast("error", t.practice.failed);
      if (!r.reward) {
        toast("warning", t.lesson.retry);
        return jump(r.marks.findIndex((m) => !m.ok));
      }
      setParty(true);
      router.refresh();
    });
  };
  return (
    <div ref={list} className="mt-8 space-y-9">
      {questions.map((q, i) => {
        const mark = result?.marks[i];
        return (
          <fieldset key={i} disabled={Boolean(result?.reward)}>
            <legend className="text-lg font-bold"><Rich as="span" text={`${i + 1}. ${q.q}`} /></legend>
            <div className="mt-3 space-y-2">
              {q.options.map((o, j) => {
                const on = picks[i] === j;
                return (
                  <label key={j} className={cn("flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-border-strong bg-surface px-4 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-primary", on && "border-primary bg-primary-soft", on && mark && !mark.ok && "anim-shake border-danger bg-danger-soft")}>
                    <input type="radio" className="sr-only" name={`q${i}`} checked={on} onChange={() => { setPicks((p) => p.map((v, k) => (k === i ? j : v))); setResult(null); }} />
                    <span className={cn("flex size-5 shrink-0 items-center justify-center border-2 border-border-strong", on && "border-primary bg-primary text-primary-foreground", on && mark && !mark.ok && "border-danger bg-danger")}>{on && (mark && !mark.ok ? <X aria-hidden="true" className="size-3.5" /> : <Check aria-hidden="true" className="size-3.5" />)}</span>
                    {o}
                  </label>
                );
              })}
            </div>
            {mark?.why && <Rich className="anim-rise mt-2.5 text-primary-text" text={mark.why[locale]} />}
          </fieldset>
        );
      })}
      {result?.reward ? !party && <Finished reward={result.reward} next={next} /> : <Button ref={button} size="lg" className={cn("max-sm:w-full", ready && !result && "anim-beat")} onClick={check} busy={pending}>{t.lesson.checkQuiz}</Button>}
      {party && result?.reward && <Party title={t.party.quiz} next={next} onClose={() => setParty(false)}><RewardLines reward={result.reward} /></Party>}
    </div>
  );
}
