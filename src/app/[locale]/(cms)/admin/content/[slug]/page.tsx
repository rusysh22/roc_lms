import { notFound } from "next/navigation";
import { TalkEditor } from "@/components/cms/talk-form";
import type { Talk } from "@/content/types";
import { getCatalog } from "@/server/catalog";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/user";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await requireAdmin();
  const row = await db().talk.findFirst({ where: { slug, status: { not: "DELETED" } } });
  if (!row) notFound();
  const kinds = await db().talk.findMany({ where: { status: { not: "DELETED" } }, select: { data: true } });
  const used: Record<string, number> = {};
  for (const { data } of kinds) { const { kind } = data as unknown as Talk; used[kind] = (used[kind] ?? 0) + 1; }
  return <TalkEditor key={slug} categories={(await getCatalog()).categories} used={used} talk={row.data as unknown as Talk} status={row.status as "DRAFT" | "PUBLISHED"} />;
}
