import { notFound } from "next/navigation";
import { TalkEditor } from "@/components/cms/talk-form";
import type { Talk } from "@/content/types";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/user";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await requireAdmin();
  const row = await db().talk.findFirst({ where: { slug, status: { not: "DELETED" } } });
  if (!row) notFound();
  return <TalkEditor key={slug} talk={row.data as unknown as Talk} status={row.status as "DRAFT" | "PUBLISHED"} />;
}
