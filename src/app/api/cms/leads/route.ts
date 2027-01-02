import { aboutOf, answerName } from "@/content/about";
import { locales } from "@/content/types";
import { cms } from "@/i18n/cms";
import { heatOf, readLeadFilters } from "@/lib/leads";
import { jakartaDay } from "@/lib/progress";
import { readOrigin } from "@/lib/traffic";
import { contactableLeads } from "@/server/traffic";
import { requireAdmin } from "@/server/user";
import { writeList } from "@/server/workbook";

/** Contacts for marketing. Holds only people who allowed it, whatever the page was showing. */
export async function GET(request: Request) {
  await requireAdmin();
  const q = new URL(request.url).searchParams;
  const l = locales.find((x) => x === q.get("locale")) ?? "id";
  const k = cms[l].analytics.leads, f = k.file;
  const rows = (await contactableLeads(readLeadFilters(Object.fromEntries(q)))).map((r) => {
    const [a, o] = [aboutOf(r.about), readOrigin(r.origin)];
    return [r.name, a.phone ?? "", r.email, k.heats[heatOf(r.score)], String(r.score), o?.source ?? "", o?.campaign ?? "", (a.goal && answerName("goal", a.goal)?.[l]) ?? "", (a.job && answerName("job", a.job)?.[l]) ?? "", a.city ?? "", r.last ?? "", k.stages[r.stage] ?? r.stage];
  });
  const file = await writeList(f.sheet, [f.name, f.phone, f.email, f.heat, f.score, f.source, f.campaign, f.goal, f.job, f.city, f.last, f.stage], rows);
  return new Response(new Uint8Array(file), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="excelhack-kontak-${jakartaDay()}.xlsx"`, "Cache-Control": "no-store" } });
}
