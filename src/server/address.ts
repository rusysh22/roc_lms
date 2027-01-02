import "server-only";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";

/** The visitor's address, only from the header the owner's proxy sets. Anything else could be made up. */
export function ipOf(headers: Headers) {
  const name = process.env.AUTH_PROXY_IP_HEADER;
  const ip = name ? (headers.get(name) ?? "").split(",")[0].trim() : "";
  return isIP(ip) ? ip : "";
}
/** One way: the same text always gives the same code, and the code never gives the text back. */
export const scramble = (...parts: string[]) => createHmac("sha256", process.env.BETTER_AUTH_SECRET ?? "").update(parts.join("\n")).digest("base64url").slice(0, 22);
