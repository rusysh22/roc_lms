import { locales } from "@/content/types";
import { certFile } from "@/lib/certificate";
import { certPdf } from "@/server/certificate";
import { db } from "@/server/db";

/** The certificate as a PDF. Public like its page, because the code is the key. A revoked one is gone. */
export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const cert = await db().certificate.findUnique({ where: { code: (await params).code } });
  if (!cert) return new Response(null, { status: 404 });
  if (cert.revokedAt) return new Response(null, { status: 410 });
  const locale = locales.find((l) => l === new URL(request.url).searchParams.get("locale")) ?? "id";
  return new Response(new Uint8Array(await certPdf(cert, locale)), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${certFile(cert)}"`, "Cache-Control": "no-store" } });
}
