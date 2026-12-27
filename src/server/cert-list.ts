import "server-only";
import { programKey } from "@/content/certificates";
import type { Prisma } from "@/generated/prisma/client";
import type { CertFilters } from "@/lib/cert-filters";
import { certNumberIn } from "@/lib/certificate";
import { db } from "./db";

export async function listCertificates(f: CertFilters) {
  const number = certNumberIn(f.q);
  const like = { contains: f.q, mode: "insensitive" as const };
  const search: Prisma.CertificateWhereInput = f.q ? { OR: [{ code: like }, { name: like }, { user: { email: like } }, ...(number ? [{ number }] : [])] } : {};
  const program: Prisma.CertificateWhereInput = { courseSlug: { startsWith: programKey("") } };
  const [all, programs] = await Promise.all([db().certificate.count({ where: search }), db().certificate.count({ where: { AND: [search, program] } })]);
  const counts = { all, program: programs, course: all - programs };
  const total = counts[f.type];
  const pages = Math.max(1, Math.ceil(total / f.size));
  const page = Math.min(f.page, pages);
  const rows = await db().certificate.findMany({
    where: { AND: [search, f.type === "program" ? program : f.type === "course" ? { NOT: program } : {}] }, skip: (page - 1) * f.size, take: f.size,
    orderBy: [f.sort === "holder" ? { name: f.dir } : { issuedAt: f.dir }, { number: f.dir }], include: { user: { select: { email: true } } },
  });
  return { rows, counts, total, page, pages };
}
