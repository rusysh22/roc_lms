import { locales } from "@/content/types";
import { invoiceFile } from "@/lib/invoice";
import { db } from "@/server/db";
import { invoicePdf } from "@/server/invoice";
import { getUser } from "@/server/user";

/** The invoice as a PDF, for its buyer and for the owner. Anyone else hears that it does not exist. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  const order = user && (await db().order.findFirst({ where: { id: (await params).id, ...(user.role !== "ADMIN" && { userId: user.id }) } }));
  if (!order) return new Response(null, { status: 404 });
  const locale = locales.find((l) => l === new URL(request.url).searchParams.get("locale"));
  return new Response(new Uint8Array(await invoicePdf(order, locale)), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${invoiceFile(order)}"`, "Cache-Control": "no-store" } });
}
