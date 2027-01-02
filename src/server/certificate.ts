import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import fontkit, { type Font as Face } from "@pdf-lib/fontkit";
import { LineCapStyle, PDFDocument, rgb } from "pdf-lib";
import { encode } from "uqr";
import type { Locale } from "@/content/types";
import type { Certificate } from "@/generated/prisma/client";
import { fill, messages } from "@/i18n/messages";
import { certNo, drawCertificate, PAGE, type CertData, type Font, type Measure, type Shape } from "@/lib/certificate";
import { formatDay } from "@/lib/day";
import { getCatalog, type Catalog } from "./catalog";
import { dataOfCourse } from "./cert-data";

const fonts: Font[] = ["display", "text", "sans"];
let kept: Record<Font, { bytes: Buffer; face: Face }> | undefined;
const loaded = () => (kept ??= Object.fromEntries(fonts.map((f) => {
  const bytes = readFileSync(path.join(process.cwd(), "src/assets/certificate", `${f}.ttf`));
  return [f, { bytes, face: fontkit.create(bytes) }];
})) as Record<Font, { bytes: Buffer; face: Face }>);
const measure: Measure = (s, font, size) => {
  const { face } = loaded()[font];
  return (face.layout(s).advanceWidth / face.unitsPerEm) * size;
};

/** The oldest certificates kept nothing, so the course as it is now speaks for them. */
export function certData(cert: Pick<Certificate, "courseSlug" | "data">, catalog: Catalog): CertData {
  if (cert.data) return cert.data as unknown as CertData;
  const course = catalog.anyCourse(cert.courseSlug);
  if (course) return dataOfCourse(course, catalog.signer);
  return { kind: "course", tier: "emerald", title: { id: cert.courseSlug, en: cert.courseSlug }, about: null, skills: [], lessons: 0, practices: 0, minutes: 0, signer: catalog.signer };
}
export const certUrl = (code: string, l: Locale) => new URL(`/${l}/certificate/${code}`, process.env.BETTER_AUTH_URL ?? "http://localhost:3400").href;

/** One sentence: only the first skill keeps its capital, besides names and abbreviations. */
const listed = (skills: string[]) => skills.map((s, i) => (i && !/^(Excel|Power|Pivot|Alt|Ctrl|Shift|[A-Z]{2})/.test(s) ? s[0].toLowerCase() + s.slice(1) : s)).join(", ");
type Shown = Pick<Certificate, "code" | "number" | "name" | "courseSlug" | "data" | "issuedAt">;
/** Everything the page and the PDF say about one certificate. */
export async function certSheet(cert: Shown, l: Locale) {
  const catalog = await getCatalog();
  const d = certData(cert, catalog);
  const t = messages[l].cert;
  const url = certUrl(cert.code, l);
  const skills = d.skills.slice(0, 3).map((s) => s[l]);
  const facts = [d.lessons && fill(t.lessons, { n: d.lessons }), d.practices && fill(t.practices, { n: d.practices }), d.minutes && fill(t.hours, { n: Math.max(1, Math.round(d.minutes / 60)) })].filter(Boolean).join(", ");
  const shapes = drawCertificate({
    tier: d.tier, heading: d.kind === "program" ? t.titleProgram : t.title, no: `${t.number} ${certNo(cert)}`, given: t.given, name: cert.name, reason: d.kind === "program" ? t.forProgram : t.for, title: d.title[l],
    about: d.about?.[l] ?? listed(skills), facts, date: fill(t.issued, { date: formatDay(cert.issuedAt, l) }),
    signer: { name: d.signer?.name || "ExcelHack Academy", role: d.signer?.name ? d.signer.role[l] : t.issuer, sign: d.signer?.sign ?? "" },
    code: cert.code, site: `${new URL(url).host}/certificate`, qr: encode(url, { ecc: "M", border: 0 }).data,
  }, measure);
  return { data: d, no: certNo(cert), trace: `EXCELHACK ACADEMY ${certNo(cert)}`, title: d.title[l], facts, url, shapes, label: `${d.kind === "program" ? t.titleProgram : t.title}: ${d.title[l]}, ${cert.name}` };
}

/** The clean PDF is for its holder and the owner. Everyone else sees the page, with its watermark. */
export const mayDownload = (user: { id: string; role: string } | null, cert: { userId: string }) => user !== null && (user.id === cert.userId || user.role === "ADMIN");
const hex = (c: string) => rgb(...([1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as [number, number, number]));
export async function certPdf(cert: Shown, l: Locale) {
  const { shapes, title, no } = await certSheet(cert, l);
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(`${title}, ${no}`);
  doc.setAuthor("ExcelHack Academy");
  doc.setLanguage(l);
  const page = doc.addPage([PAGE.w, PAGE.h]);
  const faces = Object.fromEntries(await Promise.all(fonts.map(async (f) => [f, await doc.embedFont(loaded()[f].bytes, { subset: true })]))) as Record<Font, Awaited<ReturnType<typeof doc.embedFont>>>;
  for (const s of shapes) paint(s);
  return Buffer.from(await doc.save());

  function paint(s: Shape) {
    if (s.k === "path") return page.drawSvgPath(s.d, {
      x: s.x ?? 0, y: PAGE.h - (s.y ?? 0), scale: s.scale ?? 1, ...(s.fill && { color: hex(s.fill), opacity: s.opacity ?? 1 }),
      ...(s.stroke && { borderColor: hex(s.stroke), borderWidth: s.width ?? 1, borderOpacity: s.opacity ?? 1, borderLineCap: LineCapStyle.Round }),
    });
    const font = faces[s.font];
    const { face } = loaded()[s.font];
    // Letters the font does not know would print as empty boxes.
    const safe = [...s.s.normalize("NFC")].map((ch) => (face.hasGlyphForCodePoint(ch.codePointAt(0)!) ? ch : "?")).join("");
    const wide = font.widthOfTextAtSize(safe, s.size);
    page.drawText(safe, { x: s.at === "middle" ? s.x - wide / 2 : s.at === "end" ? s.x - wide : s.x, y: PAGE.h - s.y, size: s.size, font, color: hex(s.fill), opacity: s.opacity ?? 1 });
  }
}
