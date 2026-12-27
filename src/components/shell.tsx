import { Flame, LayoutGrid, Trophy } from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, type Locale } from "@/content/types";
import { ninjaOf } from "@/content/ninja";
import { messages } from "@/i18n/messages";
import { festiveOn, seasonOf } from "@/content/seasons";
import { hasAccess } from "@/lib/billing";
import { jakartaDay, levelFor } from "@/lib/progress";
import { runsOf } from "@/lib/talks";
import { getCatalog } from "@/server/catalog";
import { snapshot } from "@/server/progress";
import { getUser } from "@/server/user";
import { GridMenu, MenuButton, Sidebar, TabBar, WebNav, type Area, type NavUser } from "./nav";
import { Languages } from "./preferences";
import { MoodOffer } from "./mood";
import { Garland } from "./season";
import { Bar, Logo } from "./ui";
import { ViewerProvider } from "./viewer";

const Skip = ({ label }: { label: string }) => <a href="#content" className="fixed -top-20 left-4 z-50 rounded-md bg-surface px-4 py-3 font-semibold shadow-lg focus:top-3">{label}</a>;
export async function navUser(): Promise<NavUser> {
  const user = await getUser();
  return user && { id: user.id, name: user.name, look: ninjaOf(user), admin: user.role === "ADMIN", premium: hasAccess(user) };
}

/** Learning area and CMS. `focus` shrinks the menu so lessons and exercises get the space. */
export async function AppShell({ locale, area = "app", focus, children }: { locale: Locale; area?: Area; focus?: boolean; children: React.ReactNode }) {
  if (!isLocale(locale)) notFound();
  const t = messages[locale];
  const [user, account, catalog, jar] = [await getUser(), await navUser(), await getCatalog(), await cookies()];
  const s = user && area === "app" ? await snapshot(user.id) : null;
  const level = s && levelFor(s.points);
  const caseSlugs = catalog.cases.map((c) => c.slug);
  const wants = user ? user.festive !== false : jar.get("eh_season")?.value !== "off";
  const wear = area === "app" && wants ? festiveOn(seasonOf(catalog.site), jakartaDay()) : null;
  const festive = wear && { look: wear.look, title: wear.title[locale] };
  const shared = { area, user: account, caseSlugs, runs: runsOf(catalog.talks, new Date().getTime()) };
  return (
    <ViewerProvider viewer={account && { id: account.id, look: account.look }}>
    <div data-area={area} className={`flex min-h-dvh ${focus ? "lg:h-dvh" : ""}`}>
      <Skip label={t.skip} />
      <Sidebar
        {...shared} festive={festive} focus={focus} narrow={jar.get("eh_menu")?.value === "narrow"}
        stats={s && level && (
          <Link href={`/${locale}/progress`} data-ledge="" className="block rounded-md bg-navbar-hover p-3 hover:outline-2 hover:outline-navbar-muted">
            <span className="flex items-center justify-between font-bold tabular-nums"><span>{t.dash.level} {level.level}</span><span className="flex items-center gap-1.5 text-[#ffc65c]"><Trophy aria-hidden="true" className="size-4.5" />{s.points}<span className="sr-only">{t.points}</span></span><span className="flex items-center gap-1.5 text-[#ffc65c]"><Flame aria-hidden="true" className="size-4.5" />{s.streak.current}<span className="sr-only">{t.dash.streak}</span></span></span>
            <Bar value={level.ratio} label={t.dash.level} className="mt-2.5 bg-navbar [&>div]:bg-accent" />
          </Link>
        )}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <header data-season={festive?.look} className="no-print sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between bg-navbar px-4 text-navbar-foreground lg:hidden">
          <Link href={`/${locale}${area === "cms" ? "/admin" : user ? "/dashboard" : ""}`} aria-label="ExcelHack Academy"><Logo sub={area === "cms" ? "studio" : undefined} /></Link>
          <div className="flex items-center gap-2">
            {focus && <Languages />}
            {s && <Link href={`/${locale}/progress`} className={`${focus ? "max-sm:hidden " : ""}flex min-h-11 items-center gap-3 px-1 font-bold text-[#ffc65c] tabular-nums`}><span className="flex items-center gap-1"><Flame aria-hidden="true" className="size-4.5" />{s.streak.current}<span className="sr-only">{t.dash.streak}</span></span><span className="flex items-center gap-1"><Trophy aria-hidden="true" className="size-4.5" />{s.points}<span className="sr-only">{t.points}</span></span></Link>}
            <MenuButton data-tour="all-menus" aria-label={t.nav.all} className="flex size-11 items-center justify-center rounded-md bg-navbar-hover"><LayoutGrid aria-hidden="true" className="size-5" /></MenuButton>
          </div>
        </header>
        {festive && !focus && <div data-season={festive.look} className="no-print shrink-0 bg-navbar lg:hidden"><Garland look={festive.look} /></div>}
        <main id="content" tabIndex={-1} className={`flex min-h-0 flex-1 flex-col outline-none ${focus ? "" : "pb-16"}`}>{children}</main>
        {!focus && <TabBar {...shared} />}
      </div>
      <GridMenu {...shared} />
      {festive && account && user?.festive === null && !focus && <MoodOffer look={festive.look} ninja={account.look} />}
    </div>
    </ViewerProvider>
  );
}

/** Landing, pricing, legal pages, and certificates: top bar and footer. */
export async function WebShell({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  // Unknown addresses such as /favicon.png land here before the root layout can answer.
  if (!isLocale(locale)) notFound();
  const t = messages[locale];
  const links = [["courses", t.nav.courses], ["cases", t.nav.cases], ["content", t.nav.content], ["community", t.nav.community], ["functions", t.nav.functions], ["pricing", t.nav.pricing], ["certificate", t.check.title], ["privacy", t.nav.privacy], ["terms", t.nav.terms]];
  return (
    <div className="flex min-h-dvh flex-col">
      <Skip label={t.skip} />
      <header className="no-print sticky top-0 z-40 bg-navbar text-navbar-foreground">
        <div className="wrap flex h-16 items-center justify-between gap-3"><Link href={`/${locale}`} aria-label="ExcelHack Academy"><Logo /></Link><WebNav user={await navUser()} /></div>
      </header>
      <main id="content" tabIndex={-1} className="flex flex-1 flex-col outline-none">{children}</main>
      <footer className="no-print mt-20 bg-navbar text-navbar-foreground">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-10 gap-y-6 py-10">
          <Logo />
          <nav aria-label={t.nav.menu} className="flex flex-wrap gap-x-6 gap-y-1">{links.map(([href, label]) => <Link key={href} href={`/${locale}/${href}`} className="py-2 font-semibold hover:underline">{label}</Link>)}</nav>
        </div>
        <p className="wrap border-t border-navbar-hover py-5 text-sm text-navbar-muted">{t.footer.trademark}</p>
      </footer>
    </div>
  );
}
