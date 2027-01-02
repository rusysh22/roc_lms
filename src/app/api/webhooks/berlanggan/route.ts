import { after } from "next/server";
import { z } from "zod";
import { cleanKey } from "@/lib/billing";
import { webhookOk } from "@/server/berlanggan";
import { note } from "@/server/guard";
import { hear } from "@/server/license";

const shape = z.object({ event: z.enum(["license.issued", "license.renewed", "license.suspended"]), customer_email: z.string().max(320), license_key: z.string().max(40) });

export async function POST(request: Request) {
  const secret = process.env.BERLANGGAN_WEBHOOK_SECRET;
  if (!secret) return new Response("Not configured", { status: 503 });
  if (Number(request.headers.get("content-length")) > 65_536) return new Response("Too large", { status: 413 });
  const raw = await request.text();
  if (!webhookOk(raw, request.headers.get("x-berlanggan-signature"), secret)) {
    after(() => note("hook", request.headers));
    return new Response("Bad signature", { status: 401 });
  }
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("Bad body", { status: 400 });
  }
  const event = shape.safeParse(body);
  const key = event.success && cleanKey(event.data.license_key);
  // Events we do not know are accepted, or Berlanggan would keep sending them.
  if (!event.success || !key) return new Response("Ignored");
  // No answer from Berlanggan: a failure here makes it deliver the event again.
  return (await hear({ ...event.data, license_key: key })) ? new Response("OK") : new Response("Try again", { status: 503 });
}
