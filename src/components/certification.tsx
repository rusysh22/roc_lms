import { ArrowRight, Check, ChevronRight, Lock } from "lucide-react";
import Link from "next/link";
import { programKey } from "@/content/certificates";
import { lessonKey, lessonsOf, type Locale } from "@/content/types";
import { fill, messages } from "@/i18n/messages";
import { certNo, reached, share, stepsOf } from "@/lib/certificate";
import { formatDay } from "@/lib/day";
import { cn } from "@/lib/cn";
import type { Catalog } from "@/server/catalog";
import { dataOfCourse, dataOfProgram } from "@/server/cert-data";
import { certData, certSheet } from "@/server/certificate";
import { db } from "@/server/db";
import type { Snapshot } from "@/server/progress";
import { CertificateArt, Seal } from "./certificate";
import { Claim } from "./claim";
import { coursePath } from "./course-path";
import { Paged } from "./pager";
import { Bar, Button } from "./ui";

/** The learner's certificates, and every way to earn the next one. */
export async function Certification({ user, s, catalog, locale }: { user: { id: string; name: string; startCourse: string | null }; s: Snapshot; catalog: Catalog; locale: Locale }) {
  const t = messages[locale].cert;
  const mine = await db().certificate.findMany({ where: { userId: user.id, revokedAt: null }, orderBy: [{ issuedAt: "desc" }, { number: "desc" }] });
  const held = new Map(mine.map((c) => [c.courseSlug, c]));
  // Taken back ones are not offered again.
  const taken = new Set((await db().certificate.findMany({ where: { userId: user.id, revokedAt: { not: null } }, select: { courseSlug: true } })).map((c) => c.courseSlug));

  const programs = catalog.programs.filter((p) => p.on && !taken.has(programKey(p.id))).map((p) => ({ p, steps: stepsOf(p, s, catalog.all), cert: held.get(programKey(p.id)) })).filter((x) => x.steps.length);
  const courses = catalog.courses.map((c) => { const list = lessonsOf(c); return { c, now: list.filter((x) => s.done.has(lessonKey(c.slug, x.lesson.slug))).length, all: list.length }; }).filter((x) => x.all);
  const open = courses.filter((x) => x.now < x.all).sort((a, b) => b.now / b.all - a.now / a.all || Number(b.c.slug === user.startCourse) - Number(a.c.slug === user.startCourse));
  const near = open[0];
  const passed = courses.length - open.length;

  // Milestones shine brighter than single courses, and a sample with their own name waits for beginners.
  const best = mine.find((c) => c.courseSlug.startsWith(programKey(""))) ?? mine[0];
  const goal = programs.find((x) => !x.cert)?.p;
  const sample = best ? null : near ? dataOfCourse(near.c, catalog.signer) : goal ? dataOfProgram(goal, catalog, s) : null;
  const sheet = best ? await certSheet(best, locale) : sample && (await certSheet({ code: "ABCDE23456", number: 0, name: user.name, courseSlug: "", data: sample as never, issuedAt: new Date() }, locale));

  return (
    <section id="certificates" aria-labelledby="cert-head" className="vault scroll-mt-24 rounded-lg p-5 sm:p-8">
      <h2 id="cert-head" className="text-3xl sm:text-4xl">{t.section}</h2>
      <p className="vault-soft mt-2 max-w-xl text-[1.0625rem]">{t.lead}</p>
      <div className="mt-7 grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
        <div className="min-w-0 lg:min-h-[32rem]">
          {sheet && (best
            ? <Link href={`/${locale}/certificate/${best.code}`} className="cert-sheet"><CertificateArt shapes={sheet.shapes} label={sheet.label} trace={sheet.trace} /></Link>
            : <><div className="cert-sheet" data-dim=""><CertificateArt shapes={sheet.shapes} label={t.none} stamp={t.sample} /></div><p className="mt-5 flex items-center gap-2.5 text-lg font-bold"><Lock aria-hidden="true" className="vault-gold size-5 shrink-0" />{t.none}</p></>)}
          {!mine.length && near && <Button asChild size="lg" variant="light" className="mt-5 max-sm:w-full"><Link href={`/${locale}/learn/${near.c.slug}`}>{near.now ? messages[locale].courses.resume : messages[locale].courses.start}<ArrowRight aria-hidden="true" /></Link></Button>}
          {mine.length > 0 && (
            <>
              <h3 className="mt-7 text-xl">{t.mine}</h3>
              <Paged size={4} className="mt-2">
                {mine.map((c) => {
                  const d = certData(c, catalog);
                  return (
                    <li key={c.code}><Link href={`/${locale}/certificate/${c.code}`} className="vault-row flex min-h-16 items-center gap-3.5 border-b py-2.5 hover:bg-white/5">
                      <Seal tier={d.tier} className="size-10" />
                      <span className="min-w-0 flex-1"><span className="block leading-snug font-bold">{d.title[locale]}</span><span className="vault-soft block text-sm">{certNo(c)}, {formatDay(c.issuedAt, locale)}</span></span>
                      <ChevronRight aria-hidden="true" className="vault-gold size-5 shrink-0" />
                    </Link></li>
                  );
                })}
              </Paged>
            </>
          )}
        </div>
        {/* On wide screens the left side sets the height, and the list scrolls inside it. */}
        <div className="relative min-w-0"><div className="flex flex-col lg:absolute lg:inset-0">
          <h3 id="cert-ways" className="text-xl lg:mb-3">{t.ways}</h3>
          <ol tabIndex={0} aria-labelledby="cert-ways" className="vault-scroll min-h-0 flex-1">
            <li className="vault-row border-b py-5">
              <div className="flex gap-4">
                <Seal tier="emerald" />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-baseline justify-between gap-x-4"><span className="text-lg leading-snug font-bold">{t.courseWay}</span><span className="vault-gold font-bold tabular-nums">{passed} / {courses.length}</span></p>
                  <p className="vault-soft">{t.courseWayText}</p>
                  {near && (
                    <>
                      <Bar className="mt-3" value={near.now / near.all} label={near.c.title[locale]} />
                      <Link href={coursePath(locale, near.c)} className="link mt-1.5 inline-flex min-h-9 items-center gap-1.5">{near.now ? fill(t.closest, { name: near.c.title[locale] }) : t.start}<ArrowRight aria-hidden="true" className="size-4 shrink-0" /></Link>
                    </>
                  )}
                </div>
              </div>
            </li>
            {programs.map(({ p, steps, cert }) => {
              const full = reached(steps);
              return (
                <li key={p.id} className="vault-row border-b py-5 last:border-b-0">
                  <div className="flex gap-4">
                    <Seal tier={p.tier} className={cn(!cert && !full && "opacity-70")} />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-baseline justify-between gap-x-4"><span className="text-lg leading-snug font-bold">{p.title[locale]}</span><span className="vault-gold flex items-center gap-1.5 font-bold tabular-nums">{cert ? <><Check aria-hidden="true" className="size-4.5" />{t.got}</> : full ? t.ready : fill(t.percent, { n: Math.floor(share(steps) * 100) })}</span></p>
                      <p className="vault-soft">{p.about[locale]}</p>
                      {!cert && (
                        <ul className="mt-3 space-y-2">
                          {steps.map((x) => {
                            const ok = x.now >= x.goal;
                            const course = x.key.startsWith("course:") ? catalog.anyCourse(x.key.slice(7)) : undefined;
                            return (
                              <li key={x.key} className="flex items-center gap-2.5 font-medium">
                                <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-sm border", ok ? "border-[var(--v-gold)] bg-[var(--v-gold)] text-[#1c1403]" : "border-white/45")}>{ok && <Check aria-label={messages[locale].done} strokeWidth={3} className="size-3.5" />}</span>
                                <span className="min-w-0 flex-1">{course ? <Link href={coursePath(locale, course)} className="hover:underline">{fill(t.finish, { name: course.title[locale] })}</Link> : t.metrics[x.key as keyof typeof t.metrics]}</span>
                                {!course && <span className="font-bold tabular-nums">{x.now} / {x.goal}</span>}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                      {cert && <Link href={`/${locale}/certificate/${cert.code}`} className="link inline-flex min-h-9 items-center gap-1.5">{t.open}<ArrowRight aria-hidden="true" className="size-4" /></Link>}
                      {full && <Claim done={Boolean(cert)} />}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="vault-soft mt-4 text-sm">{t.nameNote} <Link href={`/${locale}/settings`} className="link">{messages[locale].user.settings}</Link></p>
        </div></div>
      </div>
    </section>
  );
}
