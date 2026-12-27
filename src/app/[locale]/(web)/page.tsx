import { ArrowRight, BookOpen, CircleCheckBig, Table2, Trophy } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { CheckDemo } from "@/components/check-demo";
import { HeroChat } from "@/components/hero-chat";
import { CourseGrid } from "@/components/course-grid";
import { PlanTable } from "@/components/plan-table";
import { mascot, Ninja } from "@/components/ninja";
import { Showcase } from "@/components/showcase";
import { Button } from "@/components/ui";
import type { Locale } from "@/content/types";
import { messages } from "@/i18n/messages";
import { billingOf } from "@/lib/billing";
import { rupiah } from "@/lib/pricing";
import { colName } from "@/lib/sheet/parser";
import { getCatalog } from "@/server/catalog";
import { getUser } from "@/server/user";

export default async function Landing({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const t = messages[locale].landing;
  const user = await getUser();
  const catalog = await getCatalog();
  const billing = billingOf(catalog.site);
  const steps = [BookOpen, Table2, CircleCheckBig, Trophy];
  const colors = ["green", "blue", "red", "amber"];
  const first = `/${locale}/practice/sum-toko-kelontong`;

  return (
    <>
      <section className="relative overflow-hidden border-b bg-surface">
        {/* The page starts as a worksheet: column letters on top, rows on the side. */}
        <div aria-hidden="true" className="flex border-b bg-grid-head pl-10 text-xs text-muted-foreground">
          {Array.from({ length: 26 }, (_, i) => <span key={i} className="w-24 shrink-0 border-r py-1.5 text-center">{colName(i)}</span>)}
        </div>
        <div aria-hidden="true" className="absolute inset-y-0 left-0 top-[1.8125rem] w-10 border-r bg-grid-head text-center text-xs text-muted-foreground max-sm:hidden">
          {Array.from({ length: 40 }, (_, i) => <span key={i} className="block h-8 border-b leading-8">{i + 1}</span>)}
        </div>
        <div aria-hidden="true" className="sheet-lines absolute top-[1.8125rem] right-0 bottom-0 left-0 sm:left-10" />
        <div className="relative wrap grid items-center gap-10 py-12 sm:max-xl:pl-16 lg:grid-cols-[1fr_1.05fr] lg:gap-12 lg:py-20">
          <div>
            <div className="relative border-2 border-primary bg-surface p-3 sm:p-5">
              <h1 className="text-[2.5rem] leading-[1.04] sm:text-6xl xl:text-[3.75rem]">{t.title}</h1>
              <span aria-hidden="true" className="absolute -right-1.5 -bottom-1.5 size-3 border-2 border-surface bg-primary" />
            </div>
            <p className="mt-6 max-w-lg bg-surface text-xl leading-8 font-medium">{t.lead}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link href={first}>{t.cta}<ArrowRight aria-hidden="true" /></Link></Button>
              <Button asChild size="lg" variant="outline"><Link href={`/${locale}/courses`}>{t.second}</Link></Button>
            </div>
          </div>
          <div className="min-w-0">
            <Showcase />
            <p className="w-fit bg-surface px-1 text-sm text-muted-foreground">{t.sheetHint}</p>
          </div>
          <HeroChat courses={catalog.courses.length} cases={catalog.cases.length} price={billing.provider === "berlanggan" ? null : `${rupiah(catalog.site.price)} ${messages[locale].pricing.per[billing.period]}`} pivot={Boolean(catalog.course("pivot-table"))} />
        </div>
      </section>

      <section className="wrap py-16 sm:py-20">
        <h2 className="text-3xl leading-tight sm:text-5xl">{t.howTitle}</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {t.how.map(([title, body], i) => {
            const Icon = steps[i];
            return (
              <li key={title} data-color={colors[i]} className="cover reveal flex min-h-44 flex-col justify-between rounded-lg p-5">
                <Icon aria-hidden="true" className="size-9" />
                <div><h3 className="text-2xl">{title}</h3><p className="mt-1 text-[1.0625rem] font-medium">{body}</p></div>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="border-y bg-surface">
        <div className="wrap py-16 sm:py-20">
          <h2 className="text-3xl leading-tight sm:text-5xl">{t.checkTitle}</h2>
          <CheckDemo />
        </div>
      </section>

      <section className="wrap py-16 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4"><h2 className="text-3xl leading-tight sm:text-5xl">{t.coursesTitle}</h2><Button asChild variant="outline"><Link href={`/${locale}/courses`}>{t.allCourses}<ArrowRight aria-hidden="true" /></Link></Button></div>
        <CourseGrid locale={locale} courses={catalog.courses.slice(0, 6)} className="mt-8" />
      </section>

      <section className="bg-brand text-navbar-foreground">
        <div className="wrap py-16 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4"><h2 className="text-3xl leading-tight sm:text-5xl">{t.casesTitle}</h2><Button asChild variant="light"><Link href={`/${locale}/cases`}>{t.allCases}<ArrowRight aria-hidden="true" /></Link></Button></div>
          <CourseGrid locale={locale} courses={catalog.cases.slice(0, 3)} className="mt-8 [&_.panel]:text-foreground" />
        </div>
      </section>

      <section className="wrap grid items-center gap-8 py-20 sm:grid-cols-[auto_1fr] sm:gap-12">
        <Image src="/img/faris.jpg" alt="Faris Ahmad Saifuddin" width={160} height={160} className="size-36 rounded-lg object-cover sm:size-40" />
        <div>
          <h2 className="text-3xl leading-tight">{t.teacherTitle}</h2>
          <p className="mt-3 max-w-2xl text-lg leading-8">{t.teacher}</p>
          <dl className="mt-5 flex flex-wrap gap-x-10 gap-y-3">
            {t.teacherFacts.map(([n, label]) => <div key={label} className="flex items-baseline gap-2"><dd className="text-2xl font-bold">{n}</dd><dt className="text-muted-foreground">{label}</dt></div>)}
          </dl>
        </div>
      </section>

      <section className="border-y bg-surface">
        <div className="wrap grid gap-10 py-16 sm:py-20 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
          <h2 className="text-3xl leading-tight sm:text-5xl">{t.priceTitles[billing.provider === "berlanggan" ? "plans" : billing.period]}</h2>
          <PlanTable locale={locale} user={user} />
        </div>
      </section>

      <section className="wrap grid gap-8 py-16 sm:py-20 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
        <h2 className="text-3xl leading-tight sm:text-5xl">{t.faqTitle}</h2>
        <div className="border-t">
          {t.faq.map(([q, a]) => (
            <details key={q} className="group border-b">
              <summary className="flex min-h-14 items-center justify-between gap-4 py-3 text-lg font-semibold">{q}<ArrowRight aria-hidden="true" className="size-5 shrink-0 transition-transform group-open:rotate-90" /></summary>
              <p className="max-w-2xl pb-5 leading-7 text-muted-foreground">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="wrap">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-lg bg-brand p-7 text-navbar-foreground sm:p-10">
          <div className="flex items-center gap-6"><Ninja look={mascot} alive className="size-24 sm:size-32" /><h2 className="max-w-lg text-3xl leading-tight">{t.endTitle}</h2></div>
          <Button asChild size="lg" variant="light"><Link href={first}>{t.cta}<ArrowRight aria-hidden="true" /></Link></Button>
        </div>
      </section>
    </>
  );
}
