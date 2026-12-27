import { NextResponse, type NextRequest } from "next/server";

/** Layouts cannot see the address, so it travels in a header. Used when the owner offers one language. */
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set("x-path", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.next({ request: { headers } });
}
export const config = { matcher: ["/id/:path*", "/en/:path*"] };
