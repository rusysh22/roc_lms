import { BookOpen, Check, Clock } from "lucide-react";
import Link from "next/link";
import { crestOf } from "@/content/crests";
import { courseMinutes, lessonKey, lessonsOf, type Course, type Locale } from "@/content/types";
import { messages } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import { coursePath } from "./course-path";
import { Cover } from "./cover";
import { Medal } from "./medal";
import { Paged } from "./pager";
import { Bar } from "./ui";

export function CourseGrid({ locale, courses, done, className }: { locale: Locale; courses: Course[]; done?: Set<string>; className?: string }) {
  const t = messages[locale];
  return (
    <Paged size={9} className={cn("grid gap-5 sm:grid-cols-2 xl:grid-cols-3", className)}>
      {courses.map((c) => {
        const list = lessonsOf(c);
        const marks = list.map((x) => Boolean(done?.has(lessonKey(c.slug, x.lesson.slug))));
        const count = marks.filter(Boolean).length;
        return (
          <li key={c.slug} className="flex">
            <Link href={coursePath(locale, c)} className="panel group flex w-full flex-col overflow-hidden transition-[transform,border-color] hover:-translate-y-1 hover:border-foreground">
              <Cover color={c.color} text={c.cover} />
              <div className="relative flex flex-1 flex-col gap-3 p-5">
                <Medal crest={crestOf(c)} still label={`${t.reward.course}: ${crestOf(c).name[locale]}`} className="absolute -top-13 right-4 w-20 transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-110 group-hover:-rotate-6" />
                <h3 className="pr-20 text-xl leading-snug">{c.title[locale]}</h3>
                <div className="mt-auto">
                  {c.kind === "case" ? (
                    <span className="flex items-center justify-between gap-3">
                      <span className="flex gap-1.5" aria-hidden="true">{marks.map((ok, i) => <span key={i} className={cn("flex size-7 items-center justify-center rounded-sm border-2 text-xs font-bold", ok ? "border-primary bg-primary text-primary-foreground" : "border-border-strong")}>{ok ? <Check className="size-4" /> : i + 1}</span>)}</span>
                      <span className="text-sm font-semibold tabular-nums">{count} / {list.length} {t.stages}</span>
                    </span>
                  ) : count ? (
                    <><Bar value={count / list.length} label={c.title[locale]} className="h-2.5" /><p className="mt-2 text-sm font-semibold tabular-nums">{count} / {list.length} {t.lessons}</p></>
                  ) : (
                    <p className="flex gap-5 text-sm font-semibold [&_svg]:size-4"><span className="flex items-center gap-1.5"><BookOpen aria-hidden="true" />{list.length} {t.lessons}</span><span className="flex items-center gap-1.5"><Clock aria-hidden="true" />{courseMinutes(c)} {t.minutes}</span></p>
                  )}
                </div>
              </div>
            </Link>
          </li>
        );
      })}
    </Paged>
  );
}
