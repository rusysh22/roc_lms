import type { Locale } from "@/content/types";
import { fill, messages } from "@/i18n/messages";
import { addDays } from "@/lib/progress";

/** One cell per day, one column per week, Monday on top. */
export function Heatmap({ days, today, locale, weeks = 52 }: { days: Map<string, number>; today: string; locale: Locale; weeks?: number }) {
  const t = messages[locale];
  const tag = locale === "id" ? "id-ID" : "en-GB";
  const weekday = (new Date(today).getUTCDay() + 6) % 7;
  const monday = addDays(today, -weekday - (weeks - 1) * 7);
  const columns = Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(monday, w * 7 + d)));
  const shade = (n: number) => (n ? `color-mix(in srgb, var(--primary) ${[0, 30, 50, 75, 100][Math.min(4, n)]}%, var(--surface))` : "var(--muted)");
  const active = columns.flat().filter((d) => d <= today && days.get(d)).length;
  const month = (d: string) => new Date(d).toLocaleDateString(tag, { month: "short", timeZone: "UTC" });
  return (
    // Right to left scrolling keeps the latest weeks in view on phones.
    <div className="overflow-x-auto pb-2 [scrollbar-width:thin]" dir="rtl">
      <div dir="ltr" role="img" aria-label={`${t.progress.activity}: ${fill(t.progress.activeDays, { n: active })}`} className="grid min-w-3xl grid-flow-col gap-0.75" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}>
        {columns.map((week, w) => (
          <div key={week[0]} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-0.75">
            <span className="h-5 text-xs whitespace-nowrap text-muted-foreground">{w > 0 && w < weeks - 2 && month(week[0]) !== month(columns[w - 1][0]) ? month(week[0]) : ""}</span>
            {week.map((d) => <span key={d} title={d > today ? undefined : fill(t.progress.activityOn, { n: days.get(d) ?? 0, day: d })} className="aspect-square rounded-[2px]" style={{ background: d > today ? "transparent" : shade(days.get(d) ?? 0) }} />)}
          </div>
        ))}
      </div>
    </div>
  );
}
