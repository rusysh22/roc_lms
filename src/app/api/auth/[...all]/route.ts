import { after } from "next/server";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { note } from "@/server/guard";

/** Which account was tried. An email without an account is not kept, people also type passwords there by mistake. */
async function accountOf(request: Request) {
  try {
    const { email } = (await request.json()) as { email?: unknown };
    return typeof email === "string" && email.length < 255 ? ((await db().user.findUnique({ where: { email: email.toLowerCase() }, select: { id: true } }))?.id ?? "") : "";
  } catch {
    return "";
  }
}
async function handle(request: Request) {
  const path = new URL(request.url).pathname.replace(/^\/api\/auth/, "");
  const signIn = request.method === "POST" && path === "/sign-in/email";
  const copy = signIn ? request.clone() : null;
  const headers = new Headers(request.headers);
  const response = await auth().handler(request);
  if (response.status === 429) after(() => note("limit", headers, path));
  else if (copy && response.status === 401) after(async () => note("login", headers, await accountOf(copy)));
  return response;
}
export { handle as GET, handle as POST };
