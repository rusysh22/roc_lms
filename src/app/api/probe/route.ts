import { after } from "next/server";
import { probeDoor } from "@/lib/guard";
import { note } from "@/server/guard";

/** Scanners look for programs this site does not have. next.config.ts sends those addresses here. */
function handle(request: Request) {
  const { pathname, search } = new URL(request.url);
  const door = probeDoor(pathname + search);
  after(() => note("probe", request.headers, door));
  return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
}
export { handle as GET, handle as HEAD, handle as POST };
