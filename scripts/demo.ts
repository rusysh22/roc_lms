// Fills a local database with made-up learners, orders, and studio content, so every screen has something to show.
// npm run db:demo          removes the old made-up data and writes it again
// npm run db:demo -- clear only removes it
// A preview site on a server has to be named, and needs a password of its own because this file is public:
// DEMO_PASSWORD=... npm run db:demo -- --site=preview.example.com
// Real accounts are never touched: everything here has an id that starts with "demo-".
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import pg from "pg";
import { askKeys, asks, type About } from "../src/content/about";
import { badges, type Metric } from "../src/content/badges";
import { basePrograms, programKey, type Signer } from "../src/content/certificates";
import { crestId } from "../src/content/crests";
import { defaultNinja, packNinja } from "../src/content/ninja";
import { courseMinutes, lessonKey, lessonsOf, levelPoints, type Category, type Course, type Exercise, type SiteData, type Talk } from "../src/content/types";
import type { Period } from "../src/lib/billing";
import type { Method } from "../src/lib/invoice";
import { reached, stepsOf, type CertData } from "../src/lib/certificate";
import { defaultCategories } from "../src/lib/talks";
import { addDays, jakartaDay, levelFor, practicePoints, streaks } from "../src/lib/progress";

const url = process.env.DATABASE_URL ?? "";
// On a server the database is often local too, so the address of the site has to be local as well.
const local = (u = "") => ["127.0.0.1", "localhost"].includes(URL.canParse(u) ? new URL(u).hostname : "");
const home = process.env.NODE_ENV !== "production" && local(url) && local(process.env.BETTER_AUTH_URL);
const clearing = process.argv.includes("clear");
const PASSWORD = process.env.DEMO_PASSWORD || (home ? "belajar-demo-1" : "");
if (!home) {
  const named = process.argv.find((a) => a.startsWith("--site="))?.slice(7);
  const host = URL.canParse(process.env.BETTER_AUTH_URL ?? "") ? new URL(process.env.BETTER_AUTH_URL!).hostname : "";
  if (!named || named !== host) {
    console.error(`Ini bukan komputer sendiri. Untuk situs preview, tambahkan --site=${host || "alamat-situs"} di akhir perintah.`);
    process.exit(1);
  }
  if (!clearing && PASSWORD.length < 10) {
    console.error("Isi DEMO_PASSWORD, minimal 10 karakter. Kata sandi bawaan bisa dibaca siapa saja di repo.");
    process.exit(1);
  }
}
const SLUGS = ["demo-excel-untuk-guru", "demo-kursus-kosong"];
const EXERCISES = ["demo-soal-belum-siap", "demo-soal-siap-terbit"];

// Always the same numbers, so two runs give the same people.
let seed = 20261227;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return ((seed ^ (seed >>> 15)) >>> 0) / 4294967296; };
const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
const pick = <T>(list: readonly T[]) => list[int(0, list.length - 1)];
/** Earlier choices are more likely, so the market page shows clear leaders. */
const lean = <T>(list: readonly T[]) => list[Math.min(list.length - 1, Math.floor(rnd() * rnd() * list.length * 1.35))];
const today = jakartaDay();
const now = Date.now();
/** A moment on a day in Jakarta, mostly in the evening, never in the future. */
const moment = (day: string, hour = pick([6, 9, 10, 12, 13, 16, 19, 19, 20, 20, 20, 21, 21, 22])) => new Date(Math.min(now - 60_000, Date.parse(`${day}T00:00:00+07:00`) + hour * 3600_000 + int(0, 3599) * 1000));

const site = {
  whatsapp: "6280000000000",
  instructions: "1. Transfer ke Bank Contoh, nomor 1234567890, atas nama ExcelHack Academy.\n2. Tulis kode pesanan di berita transfer.\n3. Kirim buktinya lewat WhatsApp. Akses dibuka paling lama 1 hari kerja.",
  seller: { name: "ExcelHack Academy", address: "Jalan Contoh 10, Bandung 40111", email: "halo@demo.test", tax: "" },
  promos: [
    { title: { id: "Kelas langsung Pivot Table", en: "Live Pivot Table class" }, text: { id: "Sabtu pukul 10.00, 30 kursi, latihan bersama.", en: "Saturday at 10.00, 30 seats, hands-on practice." }, button: { id: "Lihat materinya", en: "See the course" }, href: "/courses/pivot-table", color: "amber" },
    { title: { id: "Tantangan minggu ini", en: "Challenge of the week" }, text: { id: "Bantu Kafe Senja menemukan menu paling untung.", en: "Help Kafe Senja find its most profitable menu." }, button: { id: "Mulai kasus", en: "Start the case" }, href: "/cases/kafe-senja", color: "teal" },
  ],
  // Harmless addresses, so nobody lands in a stranger's group.
  community: [
    { kind: "whatsapp", name: { id: "Grup Belajar Excel", en: "Excel Study Group" }, text: { id: "Tanya jawab harian dan bantuan saat rumus macet.", en: "Daily questions, and help when a formula is stuck." }, href: "https://example.com/contoh-whatsapp", who: "member" },
    { kind: "telegram", name: { id: "Kanal Trik Harian", en: "Daily Tricks Channel" }, text: { id: "Satu trik singkat setiap pagi, tanpa obrolan.", en: "One short trick every morning, without the chatter." }, href: "https://example.com/contoh-telegram", who: "all" },
    { kind: "discord", name: { id: "Ruang Studi Kasus", en: "Case Study Room" }, text: { id: "Diskusi kasus dan file bersama mentor.", en: "Discuss cases and files with a mentor." }, href: "https://example.com/contoh-discord", who: "full" },
    { kind: "instagram", name: { id: "Trik Excel Bergambar", en: "Excel Tricks in Pictures" }, text: { id: "Satu trik dalam satu gambar, mudah disimpan.", en: "One trick in one picture, easy to save." }, href: "https://example.com/contoh-instagram", who: "all" },
    { kind: "youtube", name: { id: "Kanal Video ExcelHack", en: "ExcelHack Video Channel" }, text: { id: "Video pendek baru setiap pekan.", en: "New short videos every week." }, href: "https://example.com/contoh-youtube", who: "all" },
    { kind: "linkedin", name: { id: "Jejaring Alumni", en: "Alumni Network" }, text: { id: "Kabar karier dan lowongan yang butuh Excel.", en: "Career news, and jobs that need Excel." }, href: "https://example.com/contoh-linkedin", who: "member" },
  ],
} satisfies Partial<SiteData>;
/** Categories an owner could add beside the first three. */
const ownKinds: Category[] = [
  { id: "demo-tutorial", name: { id: "Tutorial singkat", en: "Short tutorials" } }, { id: "demo-fungsi", name: { id: "Bedah fungsi", en: "One function, explained" } }, { id: "demo-kantor", name: { id: "Cerita kantor", en: "Office stories" } },
];
const signer: Signer = { name: "Rina Lestari", role: { id: "Direktur Akademik", en: "Academic Director" }, sign: "M42 74L46 58L54 34L63 18L72 16L76 26L70 40L58 48L50 50L64 52L76 62L88 70L98 64L104 54L106 62L110 68L118 60L122 54L124 64L132 66L140 56L146 52L142 62L148 66L158 58L170 60L184 52L200 56L222 46L250 50M96 40L98 38M36 84L120 78L214 74" };

const client = new pg.Client(url);
await client.connect();
await client.query("BEGIN");
/** Many rows in one statement. Columns that are left out keep their default. */
async function insert(table: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const cols = Object.keys(rows[0]).map((k) => `"${k}"`).join(", ");
  await client.query(`INSERT INTO "${table}" (${cols}) SELECT ${cols} FROM jsonb_populate_recordset(NULL::"${table}", $1::jsonb)`, [JSON.stringify(rows)]);
}

await client.query(`DELETE FROM "User" WHERE id LIKE 'demo-%'`);
// Page counts hold no names, so the made-up share is taken out again before its visits go.
await client.query(`UPDATE "PageDay" p SET views = p.views - v.n FROM (SELECT day, landing, SUM(views)::int AS n FROM "Visit" WHERE visitor LIKE 'demo-%' GROUP BY 1, 2) v WHERE p.day = v.day AND p.path = v.landing`);
await client.query(`DELETE FROM "PageDay" WHERE views <= 0`);
await client.query(`DELETE FROM "Visit" WHERE visitor LIKE 'demo-%'`);
await client.query(`DELETE FROM "SecurityEvent" WHERE who LIKE 'demo-%'`);
await client.query(`DELETE FROM "Course" WHERE slug = ANY($1)`, [SLUGS]);
await client.query(`DELETE FROM "Exercise" WHERE id = ANY($1)`, [EXERCISES]);
await client.query(`DELETE FROM "Talk" WHERE slug LIKE 'demo-%'`);
// The next real order or certificate continues after the last one that is left.
const resetNumbers = async () => { for (const t of ["Order", "Certificate"]) await client.query(`SELECT setval(pg_get_serial_sequence('"${t}"', 'number'), GREATEST(1, (SELECT COALESCE(MAX(number), 0) FROM "${t}")), EXISTS (SELECT 1 FROM "${t}"))`); };
await resetNumbers();
const [{ data: live }] = (await client.query(`SELECT data FROM "Site" WHERE id = 1`)).rows as { data: SiteData }[];
const same = (a: unknown, b: unknown) => JSON.stringify(Object.entries(a ?? {}).sort()) === JSON.stringify(Object.entries(b ?? {}).sort());
const madeUp = (list: SiteData["community"]) => Boolean(list?.length && list.every((c) => site.community.some((x) => x.href === c.href)));
const saveSite = (data: SiteData) => client.query(`UPDATE "Site" SET data = $1, version = version + 1 WHERE id = 1`, [JSON.stringify(data)]);

if (clearing) {
  // Settings go back to empty only where they still hold the made-up text.
  if (live.whatsapp === site.whatsapp) live.whatsapp = "";
  if (live.instructions === site.instructions) live.instructions = "";
  if (same(live.seller, site.seller)) delete live.seller;
  if (live.promos?.length === site.promos.length && live.promos.every((p, i) => p.href === site.promos[i].href && p.title.id === site.promos[i].title.id)) delete live.promos;
  if (madeUp(live.community)) delete live.community;
  // A category stays when the owner has already used it.
  const kept = new Set(((await client.query(`SELECT DISTINCT data->>'kind' AS kind FROM "Talk" WHERE status <> 'DELETED'`)).rows as { kind: string }[]).map((r) => r.kind));
  live.categories = live.categories?.filter((c) => kept.has(c.id) || !ownKinds.some((x) => x.id === c.id));
  if (!live.categories?.length || same(live.categories, defaultCategories)) delete live.categories;
  if (live.signer?.name === signer.name && live.signer.sign === signer.sign) delete live.signer;
  await saveSite(live);
  await client.query("COMMIT");
  await client.end();
  console.log("Data dummy dihapus");
  process.exit(0);
}

const courses = ((await client.query(`SELECT data FROM "Course" WHERE status = 'PUBLISHED' ORDER BY position, slug`)).rows as { data: Course }[]).map((r) => r.data);
const bank = new Map(((await client.query(`SELECT data FROM "Exercise" WHERE status = 'PUBLISHED'`)).rows as { data: Exercise }[]).map((r) => [r.data.id, r.data]));
const main = courses.filter((c) => c.kind === "course");
const cases = courses.filter((c) => c.kind === "case");
const [admin] = (await client.query(`SELECT id, name FROM "User" WHERE role = 'ADMIN' ORDER BY "createdAt" LIMIT 1`)).rows as { id: string; name: string }[];

const rows: Record<"User" | "Account" | "LessonProgress" | "PracticeProgress" | "PointEntry" | "ActivityDay" | "UserBadge" | "Certificate", Record<string, unknown>[]> = { User: [], Account: [], LessonProgress: [], PracticeProgress: [], PointEntry: [], ActivityDay: [], UserBadge: [], Certificate: [] };
const programs = (live.programs ?? basePrograms).filter((p) => p.on);
const signs = live.signer ?? (home ? signer : null);
type Deal = { day: string; amount?: number; period?: Period; status: "PENDING" | "PAID" | "REJECTED"; method?: Method; after?: number; reason?: string; note?: string; mail?: "mailed" | "failed" | "setup"; by?: boolean; locale?: "id" | "en" };
const orders: (Record<string, unknown> & { createdAt: Date })[] = [];
const events: Record<string, unknown>[] = [];

type Person = {
  id: string; name: string; email: string; joined: string; about?: About; note?: string; verified?: boolean; google?: boolean; board?: boolean; festive?: boolean | null; login?: boolean;
  /** Days of learning, and how much was done on each. */
  days: string[]; load: [number, number]; path?: Course[]; care: number; deals?: Deal[]; access?: { from: string; until: string | null };
};
const day = (ago: number) => addDays(today, -ago);
const paidPrice = (d: string) => (d < day(150) ? 79_000 : 99_000);
const used = new Set<string>();
const code = (length: number): string => { const out = Array.from({ length }, () => pick([..."ABCDEFGHJKLMNPQRSTUVWXYZ23456789"])).join(""); return used.has(out) ? code(length) : (used.add(out), out); };

function simulate(p: Person) {
  const open = (d: string) => Boolean(p.access && d >= p.access.from && (!p.access.until || d <= p.access.until));
  const done = new Set<string>(), solved = new Set<string>(), finished = new Set<string>();
  const held = new Set<string>();
  const won = new Map<string, Date>(), counts = new Map<string, number>();
  const practice = new Map<string, Record<string, unknown>>();
  let points = 0;
  const give = (key: string, n: number, at: Date) => { rows.PointEntry.push({ userId: p.id, sourceKey: key, points: n, createdAt: at }); points += n; };
  const path = p.path ?? main;
  for (const d of p.days) {
    let at = moment(d);
    const step = () => { at = new Date(Math.min(now - 30_000, at.getTime() + int(3, 14) * 60_000)); return at; };
    let gave = false;
    const act = (key: string, n: number, when: Date) => { give(key, n, when); counts.set(d, (counts.get(d) ?? 0) + 1); if (!gave) { give(`daily:${d}`, 5, when); gave = true; } };
    const solve = (ex: Exercise) => {
      if (solved.has(ex.id)) return true;
      const tough = { easy: 0.12, medium: 0.28, hard: 0.42, case: 0.36 }[ex.level] * (1.5 - p.care);
      const tries = 1 + (rnd() < tough * 1.6 ? int(1, 4) : 0), hints = rnd() < tough ? int(1, Math.max(1, ex.hints.length)) : 0;
      const gaveUp = rnd() < tough * 0.35;
      const when = step();
      practice.set(ex.id, { userId: p.id, exerciseId: ex.id, attempts: tries + (gaveUp ? 3 : 0), hintsOpened: hints, solutionSeen: gaveUp, solvedAt: gaveUp ? null : when, answer: gaveUp ? null : ex.solution, updatedAt: when });
      if (gaveUp) return false;
      solved.add(ex.id);
      act(`practice:${ex.id}`, practicePoints(levelPoints[ex.level], hints, false), when);
      return true;
    };
    for (let left = int(...p.load); left > 0; left--) {
      const next = path.flatMap((c) => { const x = lessonsOf(c).find(({ lesson }) => !done.has(lessonKey(c.slug, lesson.slug))); return x && (x.module.free || open(d)) ? [{ c, ...x }] : []; })[0];
      if (!next || rnd() < 0.18) {
        const free = [...bank.values()].filter((e) => !solved.has(e.id) && e.level !== "case" && (e.free || open(d)));
        if (free.length) solve(pick(free.slice(0, 12)));
        continue;
      }
      const { c, lesson } = next;
      const key = lessonKey(c.slug, lesson.slug);
      if (lesson.type === "practice") {
        const ex = bank.get(lesson.exercise);
        if (!ex) break;
        // Someone who gives up comes back another day and solves it then.
        if (!solve(ex)) break;
      } else {
        const when = step();
        rows.LessonProgress.push({ userId: p.id, lessonKey: key, completedAt: when });
        act(`lesson:${key}`, lesson.type === "read" ? 5 : 10, when);
      }
      done.add(key);
      if (lessonsOf(c).every((x) => done.has(lessonKey(c.slug, x.lesson.slug)))) {
        finished.add(c.slug);
        give(`course:${c.slug}`, 100, at);
        won.set(crestId(c.slug), at);
        if (c.kind === "course") rows.Certificate.push({ code: `DEMO${code(6)}`, userId: p.id, courseSlug: c.slug, name: p.name, issuedAt: at, data: null });
      }
      const metrics: Record<Metric, number> = {
        solved: solved.size, cases: [...solved].filter((id) => bank.get(id)?.level === "case").length, lessons: done.size,
        courses: [...finished].filter((s) => main.some((x) => x.slug === s)).length, studies: [...finished].filter((s) => cases.some((x) => x.slug === s)).length,
        streak: streaks(counts.keys(), d).longest, level: levelFor(points).level,
      };
      for (const g of programs) {
        const key = programKey(g.id);
        if (held.has(key) || !reached(stepsOf(g, { metrics, finished: [...finished] }, courses))) continue;
        held.add(key);
        const data: CertData = { kind: "program", tier: g.tier, title: g.title, about: g.about, skills: [], lessons: done.size, practices: solved.size, minutes: courses.filter((x) => finished.has(x.slug)).reduce((n, x) => n + courseMinutes(x), 0), signer: signs };
        rows.Certificate.push({ code: `DEMO${code(6)}`, userId: p.id, courseSlug: key, name: p.name, issuedAt: at, data });
      }
      for (const b of badges) if (metrics[b.metric] >= b.goal && !won.has(b.id)) won.set(b.id, at);
    }
  }
  rows.PracticeProgress.push(...practice.values());
  rows.ActivityDay.push(...[...counts].map(([d, count]) => ({ userId: p.id, day: d, count })));
  rows.UserBadge.push(...[...won].map(([badgeId, earnedAt]) => ({ userId: p.id, badgeId, earnedAt })));
  const level = levelFor(points).level;
  const look = defaultNinja(p.id);
  rows.User.push({
    id: p.id, name: p.name, email: p.email, emailVerified: p.verified ?? true, createdAt: moment(p.joined, 8), updatedAt: new Date(), role: "LEARNER",
    premiumAt: p.access ? moment(p.access.from, 11) : null, premiumUntil: p.access?.until ? new Date(`${p.access.until}T23:59:59+07:00`) : null, byLicense: false,
    startCourse: p.days.length ? path[0].slug : null, showOnLeaderboard: p.board ?? true, festive: p.festive ?? null, about: p.about ?? null, ownerNote: p.note ?? "",
    avatar: level >= 6 ? packNinja({ ...look, gear: "crown" }) : level >= 3 ? packNinja({ ...look, gear: "katana" }) : null,
  });
  for (const x of p.deals ?? []) {
    const id = `EH${code(8)}`;
    const at = moment(x.day, int(8, 21));
    const decided = x.status === "PENDING" ? null : new Date(Math.min(now - 60_000, at.getTime() + (x.after ?? int(1, 30)) * 3600_000));
    const period = x.period ?? "once";
    orders.push({
      id, userId: p.id, amount: x.amount ?? (period === "monthly" ? 49_000 : period === "yearly" ? 399_000 : paidPrice(x.day)), period, status: x.status, createdAt: at, decidedAt: decided, decidedById: decided ? (admin?.id ?? null) : null,
      buyerName: p.name, buyerEmail: p.email, locale: x.locale ?? "id", method: x.status === "PAID" ? (x.method ?? "transfer") : "", reason: x.reason ?? "", note: x.note ?? "",
    });
    const log = (kind: string, when: Date, detail = "", by = "") => events.push({ id: `demo-${events.length + 1}`, orderId: id, kind, detail, by, at: when });
    const mail = (when: Date) => (x.mail === "failed" || x.mail === "setup" ? log("unmailed", when, x.mail) : log("mailed", when, p.email));
    const later = (when: Date, s: number) => new Date(when.getTime() + s * 1000);
    log(x.by ? "made" : "created", at, "", x.by ? (admin?.name ?? "") : "");
    mail(later(at, 4));
    if (decided) { log(x.status === "PAID" ? "paid" : "rejected", decided, x.status === "PAID" ? (x.method ?? "transfer") : (x.reason ?? ""), admin?.name ?? ""); mail(later(decided, 5)); }
    // A buyer who did not see the first email asks for it again.
    if (x.mail === "failed") log("mailed", later(decided ?? at, 5400), p.email, admin?.name ?? "");
  }
}

// People with a password, one for each situation a learner can be in.
const run = (from: number, to: number, chance = 1) => Array.from({ length: from - to + 1 }, (_, i) => day(from - i)).filter(() => rnd() < chance);
const full = (more: About): About => ({ job: "staff", industry: "trade", goal: "faster", level: "basic", age: "a25", source: "instagram", city: "Bandung", ...more });
const mail = (name: string) => `${name}@demo.test`;
const personas: (Omit<Person, "login" | "email"> & { about?: About })[] = [
  { id: "demo-baru", name: "Naya Pemula", joined: today, days: [], load: [0, 0], care: 0.5 },
  { id: "demo-rajin", name: "Bagas Rajin", joined: day(40), days: [...run(39, 14, 0.5), ...run(12, 0)], load: [2, 4], care: 0.8, about: full({ job: "student", goal: "study", age: "a18", source: "tiktok", city: "Solo" }) },
  { id: "demo-mahir", name: "Kirana Mahir", joined: day(260), days: [...run(255, 10, 0.6), ...run(9, 0)], load: [1, 1], care: 1, path: [...main, ...cases], access: { from: day(250), until: null }, about: full({ job: "analyst", industry: "finance", goal: "promoted", level: "daily", source: "youtube", city: "Jakarta", contact: true, phone: "6280000000001" }), note: "Sering membantu peserta lain. Calon mentor.", deals: [{ day: day(250), status: "PAID", method: "va", after: 2 }] },
  { id: "demo-bulanan", name: "Satria Bulanan", joined: day(95), days: run(92, 1, 0.45), load: [2, 5], care: 0.8, access: { from: day(82), until: addDays(today, 8) }, about: full({ job: "owner", goal: "business", industry: "food", age: "a35" }), deals: [{ day: day(82), period: "monthly", status: "PAID", method: "qris" }, { day: day(52), period: "monthly", status: "PAID", method: "ewallet" }, { day: day(22), period: "monthly", status: "PAID", method: "qris" }] },
  { id: "demo-habis", name: "Laras Selesai", joined: day(140), days: run(135, 45, 0.4), load: [2, 4], care: 0.7, access: { from: day(110), until: day(20) }, about: full({ job: "seeker", goal: "hired", source: "friend" }), note: "Aksesnya habis. Tawarkan paket tahunan.", deals: [{ day: day(110), period: "monthly", status: "PAID" }, { day: day(80), period: "monthly", status: "PAID" }, { day: day(50), period: "monthly", status: "PAID", method: "ewallet" }] },
  { id: "demo-menunggu", name: "Dimas Menunggu", joined: day(12), days: run(11, 0, 0.7), load: [1, 4], care: 0.6, about: full({ source: "google" }), deals: [{ day: day(1), status: "PENDING" }] },
  { id: "demo-ditolak", name: "Intan Coba Lagi", joined: day(30), days: run(28, 3, 0.4), load: [1, 3], care: 0.5, access: { from: day(8), until: null }, deals: [{ day: day(14), status: "REJECTED", reason: "Bukti transfer untuk pesanan lain. Silakan pesan lagi." }, { day: day(9), status: "PAID", after: 20, note: "Pesanan kedua. Buktinya cocok." }] },
  { id: "demo-tahunan", name: "Oliver Yearly", joined: day(70), days: run(66, 2, 0.35), load: [2, 5], care: 0.9, access: { from: day(60), until: addDays(today, 305) }, about: full({ job: "lead", industry: "tech", source: "google", city: "Denpasar" }), deals: [{ day: day(60), period: "yearly", status: "PAID", method: "card", locale: "en" }] },
  { id: "demo-hadiah", name: "Sekar Hadiah", joined: day(25), days: run(22, 4, 0.5), load: [1, 4], care: 0.7, access: { from: day(24), until: null }, note: "Pemenang kuis Instagram.", deals: [{ day: day(24), amount: 0, status: "PAID", method: "gift", after: 0, by: true, note: "Hadiah kuis Instagram." }] },
];
const hash = await hashPassword(PASSWORD);
for (const p of personas) {
  const email = mail(p.id.slice(5));
  simulate({ ...p, email });
  rows.Account.push({ id: `${p.id}-password`, accountId: p.id, providerId: "credential", userId: p.id, password: hash, createdAt: moment(p.joined, 8), updatedAt: new Date() });
}

// Everyone else fills the lists, the leaderboard, and the market page.
const first = ["Andi", "Budi", "Citra", "Dewi", "Eko", "Fajar", "Gita", "Hendra", "Indah", "Joko", "Kartika", "Lukman", "Maya", "Nanda", "Oki", "Putri", "Qori", "Rizky", "Sari", "Tono", "Umi", "Vina", "Wahyu", "Yoga", "Zahra", "Ayu", "Bayu", "Dinda", "Galih", "Mira"];
const last = ["Pratama", "Lestari", "Wijaya", "Saputra", "Anggraini", "Nugroho", "Maharani", "Siregar", "Hidayat", "Permata", "Kusuma", "Santoso", "Rahayu", "Simanjuntak", "Firmansyah", "Halim", "Utami", "Gunawan", "Ramadhani", "Setiawan"];
const cities = ["Jakarta", "Bandung", "Surabaya", "Yogyakarta", "Semarang", "Medan", "Makassar", "Denpasar", "Malang", "Palembang", "Bekasi", "Balikpapan"];
const reasons = ["Bukti transfer belum kami terima setelah 3 hari.", "Jumlah transfer tidak sesuai dengan invoice.", "Pesanan ganda. Yang satunya sudah lunas.", "Dibatalkan atas permintaan pembeli."];
const remarks = ["Bayar lewat chat WhatsApp.", "Minta invoice atas nama kantor.", "Transfer kurang Rp1.000, sudah dimaklumi.", "Pakai rekening pasangan."];
const COUNT = 84;
for (let n = 1; n <= COUNT; n++) {
  // More people in recent months, like a site that grows.
  const age = Math.floor(300 * (1 - Math.sqrt((n - 0.5) / COUNT)) ** 1.15) + 1;
  const joined = day(age);
  const name = `${first[(n * 7) % first.length]} ${last[(n * 11 + Math.floor(n / 20)) % last.length]}`;
  const type = rnd();
  const [chance, stop] = type < 0.13 ? [0, age] : type < 0.38 ? [0.6, Math.max(0, age - int(2, 9))] : type < 0.72 ? [0.22, int(0, Math.min(age, 45))] : type < 0.93 ? [0.42, int(0, Math.min(age, 6))] : [0.8, 0];
  const days = chance ? [joined, ...run(age - 1, Math.min(stop, age - 1), chance)].slice(0, 110) : [];
  // Enough recent orders in each state, whatever the dice say.
  const forced = ([[84, "PENDING"], [81, "PENDING"], [78, "PENDING"], [74, "PENDING"], [69, "PENDING"], [66, "REJECTED"], [61, "REJECTED"], [55, "REJECTED"]] as const).find(([k]) => k === n)?.[1];
  const buys = forced ? true : days.length > 3 ? rnd() < 0.52 : rnd() < 0.1;
  const deals: Deal[] = [];
  let access: Person["access"];
  if (buys) {
    const at = Math.max(0, age - int(0, Math.min(age, 14)));
    const status = forced ?? (rnd() < 0.8 ? "PAID" : age < 25 || rnd() < 0.35 ? "PENDING" : "REJECTED");
    const period: Period = age > 120 || rnd() < 0.6 ? "once" : rnd() < 0.75 ? "monthly" : "yearly";
    const sold = { day: day(at), period, method: lean(["transfer", "qris", "ewallet", "va", "card", "cash", "link"] as const), mail: rnd() < 0.05 ? "failed" as const : rnd() < 0.04 ? "setup" as const : "mailed" as const, note: rnd() < 0.18 ? pick(remarks) : "", by: rnd() < 0.08 };
    if (status !== "PAID") deals.push({ ...sold, status, reason: status === "REJECTED" ? pick(reasons) : "", after: 72 });
    else {
      if (rnd() < 0.1) deals.push({ day: day(Math.min(age, at + 3)), period, status: "REJECTED", reason: pick(reasons), after: 24 });
      const months = period === "monthly" ? Math.max(1, int(1, Math.floor(at / 30) + 1)) : 1;
      for (let m = 0; m < months; m++) deals.push({ ...sold, day: day(Math.max(0, at - m * 30)), status: "PAID" });
      access = { from: day(at), until: period === "once" ? null : addDays(day(at), period === "yearly" ? 365 : months * 30) };
    }
  }
  const about: About | undefined = rnd() < 0.2 ? undefined : rnd() < 0.08 ? { skip: true } : Object.fromEntries([...askKeys.filter(() => rnd() < 0.9).map((k) => [k, lean(Object.keys(asks[k].options))]), ...(rnd() < 0.7 ? [["city", lean(cities)]] : []), ...(rnd() < 0.3 ? [["contact", true], ["phone", `62800000${String(1000 + n)}`]] : [])]);
  simulate({
    id: `demo-${String(n).padStart(3, "0")}`, name, email: `${name.toLowerCase().replaceAll(" ", ".")}.${n}@demo.test`, joined, days, load: type < 0.93 ? [1, 2] : [3, 6], care: 0.4 + rnd() * 0.6, deals, access, about, verified: rnd() > 0.06, board: rnd() > 0.12, festive: rnd() < 0.15 ? false : rnd() < 0.5 ? true : null,
    path: rnd() < 0.55 ? main : [pick(main), ...main, ...cases].filter((c, i, l) => l.indexOf(c) === i), note: rnd() < 0.08 ? pick(["Minta materi pajak.", "Tertarik kelas untuk timnya, 12 orang.", "Pernah kesulitan masuk dengan Google."]) : "",
  });
}

rows.Certificate.sort((a, b) => (a.issuedAt as Date).getTime() - (b.issuedAt as Date).getTime());
// Where people came from, and how far the owner is with them.
const ways: [source: string, medium: string, campaign: string, weight: number][] = [
  ["direct", "", "", 20], ["google", "", "", 17], ["google", "ads", "kelas-excel-kantor", 8], ["instagram", "", "", 9], ["instagram", "bio", "tautan-bio", 11], ["instagram", "ads", "promo-akhir-tahun", 9],
  ["tiktok", "post", "pivot-gratis", 12], ["youtube", "post", "tutorial-xlookup", 7], ["whatsapp", "message", "grup-alumni", 5], ["facebook", "", "", 2],
];
const way = () => { let at = rnd() * ways.reduce((n, w) => n + w[3], 0); return ways.find((w) => (at -= w[3]) < 0) ?? ways[0]; };
for (const u of rows.User) {
  const [source, medium, campaign] = way(), looked = rnd() < 0.45, held = orders.some((o) => o.userId === u.id);
  Object.assign(u, { origin: rnd() < 0.9 ? { source, medium, campaign } : null, pricingAt: looked || held ? new Date(now - int(1, 30) * 86_400_000) : null, leadStage: rnd() < 0.7 ? "new" : pick(["contacted", "contacted", "interested", "closed"]) });
}
await insert("User", rows.User);
for (const table of ["Account", "LessonProgress", "PracticeProgress", "PointEntry", "ActivityDay", "UserBadge", "Certificate"] as const) await insert(table, rows[table]);
// Invoice numbers follow the calendar.
orders.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
await insert("Order", orders);
await insert("OrderEvent", events);

// Half a year of visits. Every row is a code that starts with demo-, like all the rest.
const landings = ["/", "/", "/", "/practice", "/practice", "/pricing", "/courses", "/content", "/functions/vlookup", "/functions/xlookup", "/shortcuts", "/sign-up"];
const visits = Array.from({ length: 180 }, (_, ago) => Array.from({ length: Math.round((46 - ago * 0.19) * (0.75 + rnd() * 0.5)) }, (_, n) => {
  const [source, medium, campaign] = way(), landing = pick(landings), tried = landing === "/practice" ? rnd() < 0.7 : rnd() < 0.24;
  return { day: day(ago), visitor: `demo-${ago}-${n}`, source, medium, campaign, landing, device: rnd() < 0.68 ? "phone" : rnd() < 0.93 ? "computer" : "tablet", views: 1 + Math.floor(rnd() * rnd() * 9), tried, pricing: landing === "/pricing" || rnd() < 0.13, member: rnd() < 0.2 };
})).flat();
await insert("Visit", visits);
await client.query(`INSERT INTO "PageDay" (day, path, views) SELECT day, landing, SUM(views)::int FROM "Visit" WHERE visitor LIKE 'demo-%' GROUP BY 1, 2 ON CONFLICT (day, path) DO UPDATE SET views = "PageDay".views + EXCLUDED.views`);
// Ordinary noise of the internet, from addresses that are reserved for examples.
const nets = ["192.0.2.*", "198.51.100.*", "203.0.113.*", "2001:db8:5:*", "2001:db8:9:*"], browsers = ["Chrome, Android", "Chrome, Windows", "Safari, iPhone", "Edge, Windows"];
const seen = new Set<string>();
const alarms = Array.from({ length: 150 }, (_, n) => {
  const kind = lean(["probe", "login", "login", "limit", "cert", "file", "studio"] as const), from = int(0, 4), ago = n < 6 ? 0 : int(1, 60);
  const at = moment(day(ago)), hour = new Date(Math.floor(at.getTime() / 3600_000) * 3600_000);
  const target = kind === "probe" ? pick(["wordpress", "wordpress", "env", "php", "git"]) : kind === "login" ? (rnd() < 0.6 ? String(pick(rows.User).id) : "") : kind === "limit" ? pick(["/sign-in/email", "/request-password-reset"]) : kind === "studio" ? String(pick(rows.User).id) : "";
  return { id: `demo-${n}`, hour, kind, who: `demo-${from}`, target, net: nets[from], device: kind === "probe" ? "" : pick(browsers), hits: kind === "probe" ? int(3, 24) : int(1, 4), lastAt: at };
}).filter((e) => { const key = [e.hour.getTime(), e.kind, e.who, e.target].join(); return !seen.has(key) && seen.add(key); });
await insert("SecurityEvent", alarms);
// One password used in many places. The sessions are already over and their keys are random, so nobody can sign in with them.
await insert("Session", Array.from({ length: 5 }, (_, n) => ({ id: `demo-session-${n}`, token: randomUUID(), userId: "demo-bulanan", expiresAt: new Date(now - 60_000), createdAt: new Date(now - (n + 1) * 20 * 3600_000), updatedAt: new Date(), ipAddress: `198.51.100.${n + 10}`, userAgent: `Contoh ${n % 3}` })));

// Studio: content in every state the lists and the publishing checks can show.
const l = (id: string, en: string) => ({ id, en });
const template = bank.values().next().value!;
const place = ((await client.query(`SELECT (SELECT COALESCE(MAX(position), 0) FROM "Course") c, (SELECT COALESCE(MAX(position), 0) FROM "Exercise") e`)).rows as { c: number; e: number }[])[0];
const drafts: Course[] = [
  { slug: SLUGS[0], kind: "course", color: "teal", cover: "=AVERAGE(B2:B31)", title: l("Excel untuk Guru", "Excel for Teachers"), summary: l("Mengolah nilai rapor tanpa hitung manual.", "Work out report grades without a calculator."), outcomes: [l("Menghitung nilai akhir", "Work out final grades")],
    modules: [{ title: l("Mulai", "Start"), free: true, lessons: [
      { slug: "daftar-nilai", title: l("Daftar nilai yang rapi", "A tidy grade list"), minutes: 5, type: "read", blocks: [{ k: "p", text: l("Satu baris untuk satu siswa, satu kolom untuk satu tugas.", "One row per student, one column per assignment.") }] },
      // Without questions on purpose, so publishing explains what is missing.
      { slug: "kuis-nilai", title: l("Kuis nilai", "Grade quiz"), minutes: 3, type: "quiz", questions: [] },
    ] }] },
  { slug: SLUGS[1], kind: "course", color: "red", cover: "=TODAY()", title: l("Kursus yang masih kosong", "A course that is still empty"), summary: l("", ""), outcomes: [], modules: [{ title: l("Mulai", "Start"), free: true, lessons: [] }] },
];
await insert("Course", drafts.map((c, i) => ({ slug: c.slug, position: place.c + 1 + i, status: "DRAFT", data: c, updatedAt: new Date() })));
await insert("Exercise", [
  { ...template, id: EXERCISES[0], title: l("Soal yang belum siap terbit", "An exercise that is not ready"), solution: {}, hints: [] },
  { ...template, id: EXERCISES[1], title: l("Soal draf yang siap terbit", "A draft that is ready to publish") },
].map((e, i) => ({ id: e.id, position: place.e + 1 + i, status: "DRAFT", data: e, updatedAt: new Date() })));
// Webinars in every state. The film is a free one, only there to show the player.
// Open films by Blender (Creative Commons), so every card has a picture of its own and nobody's lesson is passed off as ours.
const films = ["aqz-KE-bpKQ", "WhWc3b3KhnY", "R6MlUcmOul8", "Y-rmzh0PI3c", "_cMxraX_5RE", "mN0zPOpADL4", "UXqq0ZvbOnk", "SkVqJ1SGeL0", "TLkA0RELQ1g"];
const at = (ago: number, time: string) => new Date(`${day(ago)}T${time}:00+07:00`).toISOString();
const talk = (slug: string, title: [string, string], summary: [string, string], more: Partial<Talk>): Talk => ({
  slug: `demo-${slug}`, kind: "webinar", title: l(...title), summary: l(...summary), about: l(`${summary[0]}\nSiapkan Excel di laptopmu supaya bisa ikut mencoba. Ada waktu tanya jawab di akhir sesi.`, `${summary[1]}\nKeep Excel open on your laptop so you can follow along. There is time for questions at the end.`),
  speaker: "Rina Lestari", role: l("Analis data", "Data analyst"), color: "blue", start: "", minutes: 60, who: "member", join: "", youtubeId: "", ...more,
});
const room = "https://example.com/contoh-ruang-webinar";
const talks: [Talk, "PUBLISHED" | "DRAFT"][] = [
  [talk("bedah-laporan", ["Bedah laporan penjualan dari nol", "A sales report, from raw data"], ["Dari data mentah sampai dashboard siap rapat dalam satu sesi.", "From raw data to a dashboard ready for the meeting, in one session."], { start: at(-3, "19:30"), minutes: 90, join: room, color: "forest" }), "PUBLISHED"],
  [talk("karier-analis", ["Cerita pindah karier ke analis data", "Changing careers to data analysis"], ["Sharing session tentang portofolio, wawancara, dan bulan pertama kerja.", "A sharing session on portfolios, interviews, and the first month at work."], { kind: "sharing", start: at(-10, "20:00"), join: room, color: "amber", speaker: "Bayu Nugroho", role: l("Analis di perusahaan logistik", "Analyst at a logistics company"), who: "all" }), "PUBLISHED"],
  [talk("klinik-rumus", ["Klinik rumus: bawa file kerjamu", "Formula clinic: bring your own file"], ["Kita perbaiki rumus peserta satu per satu.", "We fix the formulas of participants one by one."], { start: at(-24, "10:00"), join: room, color: "teal", who: "full" }), "PUBLISHED"],
  [talk("pivot-cepat", ["Pivot Table untuk laporan mingguan", "Pivot Tables for weekly reports"], ["Rekaman kelas langsung bersama 40 peserta.", "Recording of a live class with 40 participants."], { start: at(12, "19:30"), minutes: 72, youtubeId: films[0], color: "green" }), "PUBLISHED"],
  [talk("lima-trik", ["5 trik rapikan data berantakan", "5 tricks to tidy messy data"], ["Spasi ganda, tanggal terbalik, dan nama ganda selesai dalam hitungan menit.", "Double spaces, swapped dates, and duplicates solved in minutes."], { kind: "tips", minutes: 9, youtubeId: films[1], color: "red", who: "all" }), "PUBLISHED"],
  [talk("excel-ai", ["Excel dan AI untuk kerja harian", "Excel and AI in daily work"], ["Kapan AI membantu, dan kapan rumus biasa lebih cepat.", "When AI helps, and when a plain formula is faster."], { start: at(33, "20:00"), minutes: 58, youtubeId: films[2], color: "blue", speaker: "Dewi Anggraini", role: l("Konsultan produktivitas", "Productivity consultant"), who: "full" }), "PUBLISHED"],
  [talk("umkm", ["Pembukuan toko kecil yang tahan lama", "Bookkeeping that lasts for small shops"], ["Pemilik warung kopi berbagi lembar kerja yang ia pakai tiga tahun.", "A coffee shop owner shares the workbook used for three years."], { kind: "sharing", start: at(47, "19:00"), minutes: 45, youtubeId: films[3], color: "amber", speaker: "Joko Santoso", role: l("Pemilik warung kopi", "Coffee shop owner"), who: "all" }), "PUBLISHED"],
  [talk("tombol-pintas", ["10 tombol pintas yang paling sering dipakai", "The 10 shortcuts used most"], ["Latihan jari selama tujuh menit.", "Seven minutes of finger practice."], { kind: "tips", minutes: 7, youtubeId: films[4], color: "teal", who: "all" }), "PUBLISHED"],
  [talk("grafik", ["Memilih grafik yang tepat", "Choosing the right chart"], ["Grafik mana untuk pertanyaan mana.", "Which chart answers which question."], { start: at(61, "19:30"), youtubeId: films[5], color: "forest" }), "PUBLISHED"],
  [talk("xlookup", ["XLOOKUP dalam lima menit", "XLOOKUP in five minutes"], ["Cari harga produk tanpa menghitung nomor kolom.", "Find a product price without counting columns."], { kind: "demo-fungsi", minutes: 5, youtubeId: films[6], color: "blue", who: "all" }), "PUBLISHED"],
  [talk("dropdown", ["Membuat dropdown yang saling terhubung", "Dropdowns that depend on each other"], ["Pilih provinsi, lalu daftar kotanya menyesuaikan.", "Pick a province, and the list of cities follows."], { kind: "demo-tutorial", minutes: 8, youtubeId: films[7], color: "green" }), "PUBLISHED"],
  [talk("lembur", ["Laporan akhir bulan tanpa lembur", "Month end reports without overtime"], ["Tim keuangan bercerita cara memangkas dua hari kerja menjadi dua jam.", "A finance team on cutting two days of work down to two hours."], { kind: "demo-kantor", minutes: 21, youtubeId: films[8], color: "amber", speaker: "Bayu Nugroho", role: l("Staf keuangan", "Finance officer") }), "PUBLISHED"],
  [talk("menunggu-rekaman", ["Tanya jawab bulanan", "Monthly questions and answers"], ["Sesi sudah selesai, rekamannya belum ditempel.", "The session is over, and its recording is still missing."], { start: at(2, "20:00"), join: room, color: "green" }), "PUBLISHED"],
  [talk("draf", ["Webinar yang masih draf", "A webinar that is still a draft"], ["", ""], { color: "red", speaker: "" }), "DRAFT"],
];
await insert("Talk", talks.map(([t, status], i) => ({ slug: t.slug, status, views: t.youtubeId ? 1240 - i * 97 : 0, data: t, createdAt: new Date(now - i * 60_000), updatedAt: new Date() })));
await insert("TalkLike", talks.flatMap(([t, status], i) => (t.youtubeId && status === "PUBLISHED" ? rows.User.filter((_, n) => (n + i) % (i + 2) === 0).map((u) => ({ slug: t.slug, userId: u.id, createdAt: new Date() })) : [])));
// On a site that visitors can open, a made-up bank account and phone number would mislead them.
await saveSite({ ...live, ...(home && { whatsapp: live.whatsapp || site.whatsapp, instructions: live.instructions || site.instructions, seller: live.seller ?? site.seller, signer: live.signer ?? signer }), categories: [...(live.categories ?? defaultCategories), ...ownKinds.filter((k) => !live.categories?.some((c) => c.id === k.id))], community: live.community?.length && !madeUp(live.community) ? live.community : (site.community as SiteData["community"]), promos: live.promos?.length ? live.promos : (site.promos as SiteData["promos"]) });

await client.query("COMMIT");
await client.end();
console.log(`${rows.User.length} peserta, ${orders.length} pesanan, ${rows.PointEntry.length} kegiatan berpoin, ${rows.Certificate.length} sertifikat dibuat.`);
console.log(`Masuk dengan kata sandi ${PASSWORD}:\n${personas.map((p) => `  ${mail(p.id.slice(5)).padEnd(24)} ${p.name}`).join("\n")}`);
