import { BookOpen, Check, CircleHelp, KeyRound, Lock, ScrollText, Table2 } from "lucide-react";
import Link from "next/link";
import type { NinjaLook } from "@/content/ninja";
import type { Lesson } from "@/content/types";
import { Ninja } from "./ninja";

export type Stop = { key: string; title: string; note: string; type: Lesson["type"] | "goal"; state: "done" | "now" | "later" | "paid"; href?: string };
const icons = { read: BookOpen, quiz: CircleHelp, practice: Table2, goal: ScrollText };
/** The road ahead: the ninja stands on the step that is up next. */
export function Trail({ stops, look }: { stops: Stop[]; look: NinjaLook }) {
  return (
    <ol className="trail stagger">
      {stops.map((s) => {
        const Icon = s.state === "done" ? Check : s.state === "paid" ? KeyRound : s.state === "later" && s.type !== "goal" ? Lock : icons[s.type];
        const body = (
          <>
            <span className="trail-mark">{s.state === "now" && <Ninja look={look} alive bare className="trail-ninja" />}<span className="trail-dot"><Icon aria-hidden="true" className="size-5" /></span></span>
            <span className="min-w-0"><span className="block leading-snug font-bold">{s.title}</span><span className="block text-sm font-medium text-muted-foreground">{s.note}</span></span>
          </>
        );
        return <li key={s.key} data-state={s.state}>{s.href ? <Link href={s.href} aria-current={s.state === "now" ? "step" : undefined} className="trail-stop hover:[&_.font-bold]:text-primary-text">{body}</Link> : <span className="trail-stop">{body}</span>}</li>;
      })}
    </ol>
  );
}
