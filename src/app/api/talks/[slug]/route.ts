import { locales } from "@/content/types";
import { calendar } from "@/lib/talks";
import { getCatalog } from "@/server/catalog";
import { talkView } from "@/server/talks";
import { getUser } from "@/server/user";

/** One session as a calendar file. The room is only inside for people who may join. */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const talk = (await getCatalog()).talks.find((t) => t.slug === slug);
  if (!talk?.start) return new Response(null, { status: 404 });
  const l = locales.find((x) => x === new URL(request.url).searchParams.get("locale")) ?? "id";
  const v = talkView(talk, await getUser(), l);
  const url = new URL(`/${l}/webinars/${slug}`, process.env.BETTER_AUTH_URL ?? request.url).href;
  return new Response(calendar({ slug, title: v.title, text: v.summary, start: v.start, minutes: v.minutes, url, place: v.join || url }), { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="${slug}.ics"`, "Cache-Control": "no-store" } });
}
