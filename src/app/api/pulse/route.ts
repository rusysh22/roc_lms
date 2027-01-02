import { z } from "zod";
import { visit } from "@/server/pulse";
import { getUser } from "@/server/user";

const text = z.string().max(300).optional();
const arrival = z.object({ ref: z.string().max(1000).optional(), source: text, medium: text, campaign: text, click: z.string().max(10).optional() });
const shape = z.object({ path: z.string().max(300), now: arrival, first: arrival.optional(), tried: z.boolean().optional() });

/** Counts a visit. The answer is always empty, so nobody learns what was kept. */
export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if ((!site || site === "same-origin") && Number(request.headers.get("content-length")) <= 4096) {
    try {
      const body = shape.safeParse(JSON.parse(await request.text()));
      if (body.success) await visit(request.headers, await getUser(), body.data);
    } catch (e) {
      if (!(e instanceof SyntaxError)) console.error("Visit was not saved", e instanceof Error ? e.message : e);
    }
  }
  return new Response(null, { status: 204 });
}
