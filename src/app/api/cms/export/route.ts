import { locales, type Locale } from "@/content/types";
import { jakartaDay } from "@/lib/progress";
import { dataKinds, type DataKind } from "@/lib/workbook";
import { collect } from "@/server/transfer";
import { requireAdmin } from "@/server/user";
import { writeBook } from "@/server/workbook";

export async function GET(request: Request) {
  await requireAdmin();
  const q = new URL(request.url).searchParams;
  const kind = q.get("kind") as DataKind;
  if (!dataKinds.includes(kind)) return new Response(null, { status: 400 });
  const locale: Locale = locales.find((l) => l === q.get("locale")) ?? "id";
  const template = q.has("template");
  const { sheets, exercises } = await collect(kind, locale, template);
  const name = { exercises: "soal", courses: "kursus", learners: "peserta", orders: "pesanan" }[kind];
  return new Response(new Uint8Array(await writeBook(kind, sheets, locale, exercises)), {
    headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="excelhack-${name}-${template ? "format" : jakartaDay()}.xlsx"`, "Cache-Control": "no-store" },
  });
}
