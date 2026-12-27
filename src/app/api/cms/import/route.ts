import { dataKinds, type DataKind } from "@/lib/workbook";
import { runImport } from "@/server/transfer";
import { requireAdmin } from "@/server/user";
import { MAX_BYTES, readBook } from "@/server/workbook";

/** A route instead of a Server Action, because actions accept at most 1 MB. */
export async function POST(request: Request) {
  const admin = await requireAdmin();
  // Actions check this by themselves, a route has to do it by hand.
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== (request.headers.get("x-forwarded-host") ?? request.headers.get("host"))) return new Response(null, { status: 403 });
  const big = () => Response.json({ ok: false, code: "big" }, { status: 413 });
  // Without a stated size the whole body would be read before it could be refused.
  const size = Number(request.headers.get("content-length"));
  if (!size || size > MAX_BYTES + 10_000) return big();
  const form = await request.formData().catch(() => null);
  const kind = form?.get("kind") as DataKind;
  const file = form?.get("file");
  if (!dataKinds.includes(kind) || !(file instanceof File)) return new Response(null, { status: 400 });
  if (file.size > MAX_BYTES) return big();
  const book = await readBook(kind, await file.arrayBuffer());
  if (!book.ok) return Response.json(book);
  return Response.json({ ok: true, items: await runImport(kind, book.sheets, admin.id, form!.get("apply") !== "yes") });
}
