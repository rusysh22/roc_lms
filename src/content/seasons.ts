import { addDays } from "@/lib/progress";
import type { L } from "./types";

/** Festive looks for the sidebar. Colours live under [data-season] in globals.css. Earlier entries win when two overlap. */
export const looks = ["eid", "ramadan", "lunar", "christmas", "newyear", "independence", "holiday", "spring"] as const;
export type Look = (typeof looks)[number];
export const seasons: Record<Look, { name: L; greeting: L }> = {
  eid: { name: { id: "Idulfitri", en: "Eid" }, greeting: { id: "Selamat Idulfitri", en: "Eid Mubarak" } },
  ramadan: { name: { id: "Ramadan", en: "Ramadan" }, greeting: { id: "Selamat berpuasa", en: "Ramadan Mubarak" } },
  lunar: { name: { id: "Imlek", en: "Lunar New Year" }, greeting: { id: "Selamat Imlek", en: "Happy Lunar New Year" } },
  christmas: { name: { id: "Natal", en: "Christmas" }, greeting: { id: "Selamat Natal", en: "Merry Christmas" } },
  newyear: { name: { id: "Tahun baru", en: "New year" }, greeting: { id: "Selamat Tahun Baru", en: "Happy New Year" } },
  independence: { name: { id: "Kemerdekaan", en: "Independence Day" }, greeting: { id: "Dirgahayu Indonesia", en: "Happy Independence Day" } },
  holiday: { name: { id: "Liburan sekolah", en: "School break" }, greeting: { id: "Selamat liburan", en: "Enjoy the break" } },
  spring: { name: { id: "Musim semi", en: "Spring" }, greeting: { id: "Halo, musim semi", en: "Hello, spring" } },
};

/** An own moment of the owner. An empty title uses the greeting of the look. */
export type Moment = { look: Look; title: L; from: string; to: string };
export type SeasonData = { mode: "off" | "auto" | "pick"; pick: Look; skip: Look[]; moments: Moment[] };
export const seasonOf = (site: { season?: SeasonData }): SeasonData => site.season ?? { mode: "auto", pick: "christmas", skip: [], moments: [] };

const fixed: Partial<Record<Look, [string, string]>> = {
  christmas: ["12-15", "12-27"], newyear: ["12-28", "01-05"], spring: ["03-20", "04-15"], holiday: ["06-20", "07-10"], independence: ["08-10", "08-20"],
};
/** First day of the lunar year. A table, because browsers and servers disagree by a day in some years. */
const lunar = ["2026-02-17", "2027-02-06", "2028-01-26", "2029-02-13", "2030-02-03", "2031-01-23", "2032-02-11", "2033-01-31", "2034-02-19", "2035-02-08"];
const hijri = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { month: "numeric", day: "numeric", timeZone: "UTC" });
function islamic(day: string) {
  const parts = hijri.formatToParts(new Date(day));
  const n = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { month: n("month"), day: n("day") };
}

/** Whether a look belongs to this calendar day, YYYY-MM-DD. */
export function inSeason(look: Look, day: string): boolean {
  if (look === "ramadan") return islamic(day).month === 9;
  if (look === "eid") {
    const h = islamic(day);
    return h.month === 10 && h.day <= 10;
  }
  if (look === "lunar") return lunar.some((d) => day >= addDays(d, -7) && day <= addDays(d, 2));
  const [from, to] = fixed[look]!;
  const at = day.slice(5);
  return from <= to ? at >= from && at <= to : at >= from || at <= to;
}
/** The current or next run of a look, for the owner's list. */
export function nextRun(look: Look, today: string) {
  let from = today;
  for (let i = 0; !inSeason(look, from); i++) {
    if (i > 420) return null;
    from = addDays(from, 1);
  }
  while (inSeason(look, addDays(from, -1))) from = addDays(from, -1);
  let to = from;
  while (inSeason(look, addDays(to, 1))) to = addDays(to, 1);
  return { from, to };
}

export type Festive = { look: Look; title: L } | null;
/** What the sidebar wears on this day. Own moments come before the calendar. */
export function festiveOn(season: SeasonData, day: string): Festive {
  if (season.mode === "off") return null;
  const wear = (look: Look, title?: L) => ({ look, title: title?.id ? title : seasons[look].greeting });
  if (season.mode === "pick") return wear(season.pick);
  const own = season.moments.find((m) => day >= m.from && day <= m.to);
  if (own) return wear(own.look, own.title);
  const look = looks.find((l) => !season.skip.includes(l) && inSeason(l, day));
  return look ? wear(look) : null;
}
