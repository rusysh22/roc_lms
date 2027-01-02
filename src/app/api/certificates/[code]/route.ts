import { after } from "next/server";
import { locales } from "@/content/types";
import { certFile } from "@/lib/certificate";
import { certPdf, mayDownload } from "@/server/certificate";
import { db } from "@/server/db";
import { note } from "@/server/guard";
import { getUser } from "@/server/user";

/** The certificate as a PDF, for its holder and the owner. A revoked one is gone. */
export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const cert = await db().certificate.findUnique({ where: { code: (await params).code } });
  if (!cert) return new Response(null, { status: 404 });
  if (!mayDownload(await getUser(), cert)) {
    after(() => note("file", request.headers));
    return new Response(null, { status: 403 });
  }
  if (cert.revokedAt) return new Response(null, { status: 410 });
  const locale = locales.find((l) => l === new URL(request.url).searchParams.get("locale")) ?? "id";
  return new Response(new Uint8Array(await certPdf(cert, locale)), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${certFile(cert)}"`, "Cache-Control": "no-store" } });
}
