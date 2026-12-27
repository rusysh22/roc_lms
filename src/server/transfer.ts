import "server-only";
import { exampleCodes, examples } from "@/content/data-guide";
import { askKeys, aboutOf, answerName } from "@/content/about";
import { lessonsOf, type Course, type Exercise, type Locale } from "@/content/types";
import { hasAccess } from "@/lib/billing";
import { invoiceNo, isMethod } from "@/lib/invoice";
import { jakartaDay } from "@/lib/progress";
import { unfair } from "@/lib/sheet/fair";
import { BadCell, courseRows, exerciseRow, readCourse, readExercise, type DataKind, type Row, type Sheets } from "@/lib/workbook";
import { courseShape, exerciseShape, slugShape } from "./content-schema";
import { db, type Tx } from "./db";
import { settleOrder } from "./orders";
import { blankCourse, blankExercise, change, json, storeCourse, storeExercise, type SaveResult } from "./store";

const has = { status: { not: "DELETED" as const } };
const byPlace = { orderBy: { position: "asc" as const } };

/** Rows for a workbook. `empty` gives the template: the worked example and nothing else. */
export async function collect(kind: DataKind, l: Locale, empty: boolean): Promise<{ sheets: Sheets; exercises: { id: string; title: string }[] }> {
  const bank = kind === "courses" ? await db().exercise.findMany({ where: has, ...byPlace }) : [];
  const exercises = bank.map((r) => ({ id: r.id, title: (r.data as unknown as Exercise).title[l] }));
  if (empty) return { sheets: examples[kind] ?? {}, exercises };
  if (kind === "exercises") {
    const rows = await db().exercise.findMany({ where: has, ...byPlace });
    return { exercises, sheets: { Soal: rows.map((r) => ({ ...exerciseRow(r.data as unknown as Exercise), status: r.status })) } };
  }
  if (kind === "courses") {
    const sheets: Sheets = { Kursus: [], Pelajaran: [], Isi: [], Kuis: [] };
    for (const r of await db().course.findMany({ where: has, ...byPlace }))
      for (const [name, rows] of Object.entries(courseRows(r.data as unknown as Course))) sheets[name].push(...rows.map((x) => (name === "Kursus" ? { ...x, status: r.status } : x)));
    return { sheets, exercises };
  }
  if (kind === "learners") {
    const [users, points, last, spent] = await Promise.all([
      db().user.findMany({ where: { role: "LEARNER" }, orderBy: { createdAt: "desc" } }),
      db().pointEntry.groupBy({ by: ["userId"], _sum: { points: true } }),
      db().activityDay.groupBy({ by: ["userId"], _max: { day: true } }),
      db().order.groupBy({ by: ["userId"], where: { status: "PAID" }, _sum: { amount: true } }),
    ]);
    const [p, d, s] = [new Map(points.map((x) => [x.userId, x._sum.points])), new Map(last.map((x) => [x.userId, x._max.day])), new Map(spent.map((x) => [x.userId, x._sum.amount]))];
    const names = { job: "kesibukan", industry: "bidang", goal: "tujuan", level: "pengalaman", age: "usia", source: "tahu_dari" };
    return { exercises, sheets: { Peserta: users.map((u) => {
      const about = aboutOf(u.about);
      return {
        email: u.email, nama: u.name, akses: "", sampai: "", catatan: u.ownerNote, akses_sekarang: hasAccess(u) ? "ya" : "tidak", sampai_sekarang: hasAccess(u) && u.premiumUntil ? jakartaDay(u.premiumUntil) : "",
        poin: String(p.get(u.id) ?? 0), bergabung: jakartaDay(u.createdAt), terakhir_aktif: d.get(u.id) ?? "", belanja: String(s.get(u.id) ?? 0),
        ...Object.fromEntries(askKeys.map((k) => [names[k], answerName(k, about[k] ?? "")?.[l] ?? ""])), kota: about.city ?? "", whatsapp: about.contact ? (about.phone ?? "") : "",
      };
    }) } };
  }
  const orders = await db().order.findMany({ orderBy: { createdAt: "desc" } });
  // Waiting orders first, because only those can be filled in.
  orders.sort((a, b) => Number(b.status === "PENDING") - Number(a.status === "PENDING"));
  return { exercises, sheets: { Pesanan: orders.map((o) => ({ kode: o.id, keputusan: "", cara_bayar: o.method, invoice: invoiceNo(o), status: o.status, email: o.buyerEmail, nama: o.buyerName, jumlah: String(o.amount), jenis_harga: o.period, dibuat: jakartaDay(o.createdAt), diputuskan: o.decidedAt ? jakartaDay(o.decidedAt) : "" })) } };
}

/** One line of the report. `lost` counts lessons that the file removes, `check` marks drafts that cannot be published yet. */
export type Item = { code: string; name: string; state: "new" | "update" | "same" | "bad"; why?: string; where?: string; lost?: number; check?: true };
const bad = (r: Row, code: string, name: string, why: string, where = ""): Item => ({ code: code || `#${r["#"] ?? ""}`, name, state: "bad", why, where });
/** Keys in one order, because jsonb sorts them. Text lines such as "A1: x" are sorted too. */
const flat = (v: unknown): string => JSON.stringify(v, (k, x: unknown) => (["tabel", "format", "kunci", "data_uji", "data", "pengaturan"].includes(k) && typeof x === "string" ? x.split("\n").sort().join("\n") : x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
class Rehearsal extends Error { constructor(public items: Item[]) { super("rehearsal"); } }

const columnOf: Record<string, string> = { title: "judul", story: "cerita", task: "tugas", topic: "topik", level: "tingkat", free: "gratis", cells: "tabel", solution: "kunci", vary: "data_uji", requires: "fungsi_wajib", hints: "petunjuk", summary: "ringkasan", color: "warna", cover: "sampul", outcomes: "dikuasai", badge: "lencana", minutes: "menit", blocks: "Isi", questions: "Kuis", slug: "pelajaran", exercise: "soal", options: "pilihan", answer: "jawaban", q: "tanya", why: "alasan", youtubeId: "tautan", text: "teks", caption: "teks", goal: "pengaturan", select: "pengaturan" };
/** Turns a path in our data into words from the sheet, such as "pelajaran kenal-sum, menit". */
function placeOf(path: PropertyKey[], value: unknown) {
  const out: string[] = [];
  let at = value as Record<PropertyKey, unknown> | undefined;
  for (const key of path) {
    const next = at?.[key] as Record<PropertyKey, unknown> | undefined;
    if (typeof key === "number") { if (typeof next?.slug === "string") out.push(`pelajaran ${next.slug}`); else out.push(typeof next === "string" ? next : String(key + 1)); } 
    else if (key !== "modules" && key !== "lessons") out.push(columnOf[key as string] ?? String(key));
    at = next;
  }
  return out.join(", ");
}

type Kept = { id: string; status: string; data: unknown };
type Plan<T> = {
  rows: Row[]; code: (r: Row) => string; old: Map<string, Kept>; read: (r: Row, old?: T) => unknown;
  shape: typeof courseShape | typeof exerciseShape; make: (r: Row) => Promise<void>; drop: (code: string) => Promise<unknown>;
  store: (code: string, input: unknown, live: "DRAFT" | "PUBLISHED") => Promise<SaveResult<T>>; extra?: (r: Row, input: unknown, old?: T) => { why: string; where: string } | null; mark: (saved: T, old?: T) => Partial<Item>;
  /** The rows as the owner sees them. Equal rows mean nothing to write. */
  show: (v: T) => unknown;
};
async function content<T>(plan: Plan<T>): Promise<Item[]> {
  const items: Item[] = [];
  const seen = new Set<string>();
  for (const r of plan.rows) {
    const code = plan.code(r).trim();
    if (exampleCodes.includes(code)) continue;
    const name = r.judul_id?.trim() || code;
    if (!slugShape.safeParse(code).success) { items.push(bad(r, code, name, "code", code)); continue; }
    if (seen.has(code)) { items.push(bad(r, code, name, "twice")); continue; }
    seen.add(code);
    const before = plan.old.get(code);
    if (before?.status === "DELETED") { items.push(bad(r, code, name, "deleted")); continue; }
    const old = before?.data as T | undefined;
    let input: unknown;
    try { input = plan.read(r, old); } catch (e) { if (!(e instanceof BadCell)) throw e; items.push(bad(r, code, name, "cell", e.where)); continue; }
    const parsed = plan.shape.safeParse(input);
    if (!parsed.success) { items.push(bad(r, code, name, "cell", placeOf(parsed.error.issues[0].path, input))); continue; }
    const wrong = plan.extra?.(r, parsed.data, old);
    if (wrong) { items.push(bad(r, code, name, wrong.why, wrong.where)); continue; }
    if (old && flat(plan.show({ ...old, badge: undefined, free: undefined, formats: undefined, vary: undefined, ...parsed.data })) === flat(plan.show(old))) { items.push({ code, name, state: "same" }); continue; }
    if (!before) await plan.make(r);
    const saved = await plan.store(code, input, (before?.status as "DRAFT" | "PUBLISHED" | undefined) ?? "DRAFT");
    if (!saved.ok) {
      if (!before) await plan.drop(code);
      items.push(bad(r, code, name, saved.code, saved.where));
      continue;
    }
    items.push({ code, name, state: before ? "update" : "new", ...plan.mark(saved.data, old) });
  }
  return items;
}

async function importExercises(tx: Tx, sheets: Sheets) {
  const all = await tx.exercise.findMany();
  let position = Math.max(-1, ...all.map((r) => r.position));
  return content<Exercise>({
    rows: sheets.Soal, show: exerciseRow, code: (r) => r.id ?? "", old: new Map(all.map((r) => [r.id, r])), read: readExercise, shape: exerciseShape,
    make: async (r) => { await tx.exercise.create({ data: { id: r.id.trim(), position: ++position, data: json(blankExercise(r.id.trim(), r.judul_id)) } }); }, drop: (id) => tx.exercise.delete({ where: { id } }),
    store: (id, input, live) => storeExercise(tx, id, input, live), mark: (e) => (unfair(e).length || !e.hints.length || !e.story.id || !e.task.id ? { check: true } : {}),
  });
}
async function importCourses(tx: Tx, sheets: Sheets) {
  const [all, bank] = [await tx.course.findMany(), new Set((await tx.exercise.findMany({ where: has, select: { id: true } })).map((e) => e.id))];
  let position = Math.max(-1, ...all.map((r) => r.position));
  const items = await content<Course>({
    rows: sheets.Kursus, show: courseRows, code: (r) => r.kursus ?? "", old: new Map(all.map((r) => [r.slug, { id: r.slug, status: r.status, data: r.data }])), read: (r, old) => readCourse(r, sheets, old), shape: courseShape,
    extra: (r, input, old) => {
      const kind = r.jenis?.trim().toLowerCase();
      if (kind !== "course" && kind !== "case") return { why: "cell", where: `jenis "${r.jenis ?? ""}"` };
      if (old && old.kind !== kind) return { why: "kind", where: old.kind };
      const lost = lessonsOf(input as Course).find(({ lesson: x }) => x.type === "practice" && x.exercise && !bank.has(x.exercise));
      return lost && lost.lesson.type === "practice" ? { why: "bank", where: lost.lesson.exercise } : null;
    },
    make: async (r) => { const slug = r.kursus.trim(); await tx.course.create({ data: { slug, position: ++position, data: json(blankCourse(slug, r.jenis.trim().toLowerCase() === "case" ? "case" : "course", r.judul_id, false)) } }); }, drop: (slug) => tx.course.delete({ where: { slug } }),
    store: (slug, input, live) => storeCourse(tx, slug, input, live),
    mark: (now, old) => { const kept = new Set(lessonsOf(now).map((x) => x.lesson.slug)); const lost = old ? lessonsOf(old).filter((x) => !kept.has(x.lesson.slug)).length : 0; return lost ? { lost } : {}; },
  });
  // Lessons without their course would vanish without a word.
  const known = new Set(sheets.Kursus.map((r) => r.kursus?.trim()));
  const lone = new Map(["Pelajaran", "Isi", "Kuis"].flatMap((n) => (sheets[n] ?? []).filter((r) => !known.has(r.kursus?.trim()) && !exampleCodes.includes(r.kursus?.trim() ?? "")).map((r) => [r.kursus?.trim() ?? "", `${n} ${r["#"]}`] as const)).reverse());
  return [...items, ...[...lone].map(([code, where]): Item => ({ code: code || where, name: code || where, state: "bad", why: "lone", where }))];
}

const dayOf = (v: string) => {
  const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(v);
  const day = m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : v;
  const end = new Date(`${day}T23:59:59+07:00`);
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(end.getTime()) && jakartaDay(end) === day ? end : null;
};
async function importLearners(tx: Tx, sheets: Sheets) {
  const now = new Date();
  const items: Item[] = [];
  const seen = new Set<string>();
  const users = new Map((await tx.user.findMany({ where: { email: { in: sheets.Peserta.map((r) => (r.email ?? "").trim().toLowerCase()) } } })).map((u) => [u.email, u]));
  for (const r of sheets.Peserta) {
    const email = (r.email ?? "").trim().toLowerCase();
    const u = users.get(email);
    const name = u?.name ?? email;
    if (!u) { items.push(bad(r, email, name, "unknown")); continue; }
    if (seen.has(email)) { items.push(bad(r, email, name, "twice")); continue; }
    seen.add(email);
    if (u.role === "ADMIN") { items.push(bad(r, email, name, "owner")); continue; }
    const [want, until, note] = [(r.akses ?? "").trim().toLowerCase(), (r.sampai ?? "").trim(), (r.catatan ?? "").trim()];
    const end = until ? dayOf(until) : null;
    if (!["", "ya", "tidak"].includes(want)) { items.push(bad(r, email, name, "cell", `akses "${want}"`)); continue; }
    if (until && (want === "tidak" || !end || end < now)) { items.push(bad(r, email, name, "cell", `sampai "${until}"`)); continue; }
    if (note.length > 2000) { items.push(bad(r, email, name, "cell", "catatan")); continue; }
    const had = hasAccess(u, now);
    const open = want === "ya" || Boolean(end);
    const data = {
      ...(note && note !== u.ownerNote && { ownerNote: note }),
      ...(open && (!had || (end && end.getTime() !== u.premiumUntil?.getTime())) && { premiumAt: had ? u.premiumAt : now, premiumUntil: end, byLicense: false }),
      ...(want === "tidak" && had && { premiumAt: null, premiumUntil: null, byLicense: false }),
    };
    if (want === "tidak" && had) await tx.license.deleteMany({ where: { userId: u.id } });
    if (Object.keys(data).length) await tx.user.update({ where: { id: u.id }, data });
    items.push({ code: email, name, state: Object.keys(data).length ? "update" : "same" });
  }
  return items;
}
async function importOrders(sheets: Sheets, by: string, dry: boolean) {
  const items: Item[] = [];
  const seen = new Set<string>();
  const orders = new Map((await db().order.findMany({ where: { id: { in: sheets.Pesanan.map((r) => (r.kode ?? "").trim()) } }, include: { user: { select: { name: true } } } })).map((o) => [o.id, o]));
  for (const r of sheets.Pesanan) {
    const code = (r.kode ?? "").trim();
    const want = (r.keputusan ?? "").trim().toLowerCase();
    const o = orders.get(code);
    const name = o?.user.name ?? code;
    if (!o) { items.push(bad(r, code, name, "gone")); continue; }
    if (!["", "paid", "rejected"].includes(want)) { items.push(bad(r, code, name, "cell", `keputusan "${want}"`)); continue; }
    const method = (r.cara_bayar ?? "").trim().toLowerCase() || "transfer";
    if (!isMethod(method)) { items.push(bad(r, code, name, "cell", `cara_bayar "${method}"`)); continue; }
    if (seen.has(code)) { items.push(bad(r, code, name, "twice")); continue; }
    seen.add(code);
    if (!want || o.status === want.toUpperCase()) { items.push({ code, name, state: "same" }); continue; }
    // settleOrder answers false when someone else decided in the meantime.
    if (o.status !== "PENDING" || (!dry && !(await settleOrder(code, want === "paid", by, { method })))) { items.push(bad(r, code, name, "settled")); continue; }
    items.push({ code, name, state: "update" });
  }
  return items;
}

/** Runs the real import. A dry run does the same work, then undoes it, so the preview never differs from the result. */
export async function runImport(kind: DataKind, sheets: Sheets, by: string, dry: boolean): Promise<Item[]> {
  if (kind === "orders") return importOrders(sheets, by, dry);
  const work = async (tx: Tx) => {
    const items = await (kind === "exercises" ? importExercises : kind === "courses" ? importCourses : importLearners)(tx, sheets);
    if (dry) throw new Rehearsal(items);
    return items;
  };
  try {
    return await (kind === "learners" ? db().$transaction(work, { timeout: 30_000 }) : change(work));
  } catch (e) {
    if (e instanceof Rehearsal) return e.items;
    throw e;
  }
}
