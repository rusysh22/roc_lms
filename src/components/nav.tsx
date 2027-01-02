"use client";
import {
  ArrowLeft, Award, BookOpen, BriefcaseBusiness, ChartColumn, ChevronsUpDown, ClipboardList, FileSpreadsheet, House, IdCard, Keyboard, LayoutGrid, LogOut, Menu, MessagesSquare, MonitorPlay, PanelLeftClose, PanelLeftOpen,
  ReceiptText, Settings, SlidersHorizontal, Sigma, Table2, Tag, TrendingUp, Trophy, UsersRound, UserRound, X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import type { Cover } from "@/content/types";
import { cms } from "@/i18n/cms";
import { cn } from "@/lib/cn";
import { liveIn, type Runs } from "@/lib/talks";
import { signOut } from "@/server/actions";
import type { NinjaLook } from "@/content/ninja";
import type { Look } from "@/content/seasons";
import { ask } from "./feedback";
import { useLocale } from "./locale";
import { NinjaCardButton } from "./ninja-card";
import { guided, TourButton } from "./tour";
import { mascot, Ninja } from "./ninja";
import { Drift } from "./drift";
import { Greeting } from "./mood";
import { Garland } from "./season";
import { Languages, Preferences, Themes } from "./preferences";
import { LogoText, Mark } from "./ui";

export type NavUser = { id: string; name: string; look: NinjaLook; admin: boolean; premium: boolean } | null;
export type Area = "app" | "cms";
type Item = { href: string; label: string; icon: typeof House; color: Cover | "ink" };

/** One list feeds the sidebar, the tab bar, and both grid menus. */
export function useMenu(area: Area, user: NavUser) {
  const { locale, t } = useLocale();
  const c = cms[locale];
  const at = (items: [string, string, typeof House, Cover | "ink"][]): Item[] => items.map(([path, label, icon, color]) => ({ href: `/${locale}/${path}`, label, icon, color }));
  if (area === "cms")
    return {
      main: at([
        ["admin", c.nav.home, House, "ink"], ["admin/orders", c.nav.orders, ReceiptText, "ink"], ["admin/courses", c.nav.courses, BookOpen, "ink"],
        ["admin/cases", c.nav.cases, BriefcaseBusiness, "ink"], ["admin/exercises", c.nav.exercises, ClipboardList, "ink"], ["admin/content", c.nav.content, MonitorPlay, "ink"], ["admin/community", c.nav.community, MessagesSquare, "ink"], ["admin/learners", c.nav.learners, UsersRound, "ink"], ["admin/certificates", c.nav.certificates, Award, "ink"], ["admin/analytics", c.nav.analytics, ChartColumn, "ink"], ["admin/data", c.nav.data, FileSpreadsheet, "ink"], ["admin/settings", c.nav.settings, SlidersHorizontal, "ink"],
      ]),
      extra: at([["dashboard", c.nav.back, ArrowLeft, "green"]]),
    };
  return {
    main: at([
      ...(user ? [["dashboard", t.nav.home, House, "forest"] as [string, string, typeof House, Cover]] : []),
      ["courses", t.nav.courses, BookOpen, "green"], ["cases", t.nav.cases, BriefcaseBusiness, "blue"], ["practice", t.nav.practice, Table2, "red"],
      ["content", t.nav.content, MonitorPlay, "amber"], ["functions", t.nav.functions, Sigma, "teal"], ["shortcuts", t.nav.shortcuts, Keyboard, "blue"], ["community", t.nav.community, MessagesSquare, "forest"], ["leaderboard", t.nav.leaderboard, Trophy, "amber"],
      ...(user ? [["progress", t.user.progress, TrendingUp, "green"] as [string, string, typeof House, Cover]] : []),
    ]),
    extra: at([
      ...(user ? [["settings", t.user.settings, Settings, "forest"] as [string, string, typeof House, Cover]] : [["sign-in", t.user.signIn, UserRound, "forest"] as [string, string, typeof House, Cover]]),
      ...(user?.premium ? [] : [["pricing", t.nav.pricing, Tag, "blue"] as [string, string, typeof House, Cover]]),
      ...(user?.admin ? [["admin", t.user.admin, SlidersHorizontal, "red"] as [string, string, typeof House, Cover]] : []),
    ]),
  };
}

const everyFew = (tick: () => void) => { const timer = setInterval(tick, 15_000); return () => clearInterval(timer); };
/** True while a session is on. The menu stays open for hours, so it keeps looking at the clock. */
const useLive = (runs: Runs) => useSyncExternalStore(everyFew, () => liveIn(runs, Date.now()), () => false);
function LiveSign({ dot }: { dot?: boolean }) {
  const { t } = useLocale();
  // White on red or red on white stays readable on every seasonal menu.
  return dot ? <span className="absolute -top-1 -right-1.5 size-3 rounded-full border-2 border-white bg-[#c4301a]"><span className="sr-only">{t.talks.live}</span></span>
    : <span title={t.talks.live} className="ml-auto inline-flex min-h-6 items-center gap-1.5 rounded-sm bg-white px-1.5 text-sm font-bold text-[#b3200e]"><span aria-hidden="true" className="live-dot" />{t.talks.now}</span>;
}
const isContent = (href: string) => /^\/\w+\/content$/.test(href);

/** Lessons live under /learn, but belong to courses or case studies. */
function useActive(caseSlugs: string[]) {
  const { locale } = useLocale();
  const slug = /\/learn\/([^/]+)/.exec(usePathname())?.[1];
  const path = usePathname();
  const at = slug ? `/${locale}/${caseSlugs.includes(slug) ? "cases" : "courses"}/${slug}` : path;
  return (href: string) => (at === href || (href !== `/${locale}/admin` && at.startsWith(`${href}/`)) ? ("page" as const) : undefined);
}

/** A <details> menu that closes on navigation, outside press, and Escape. */
export function Disclosure({ label, trigger, children, className, panel }: { label: string; trigger: React.ReactNode; children: React.ReactNode; className?: string; panel?: string }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const path = usePathname();
  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [path]);
  useEffect(() => {
    const close = (e: Event) => {
      const el = ref.current;
      if (!el?.open) return;
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !el.contains(e.target as Node)) el.open = false;
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);
  return (
    <details ref={ref} className={cn("relative", className)}>
      <summary aria-label={label} className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-2 hover:bg-navbar-hover">{trigger}</summary>
      <div className={cn("anim-pop absolute z-50 w-60 rounded-lg border border-border-strong bg-surface p-1.5 text-foreground shadow-xl", panel ?? "top-full right-0 mt-2")}>{children}</div>
    </details>
  );
}
const entry = "flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-left font-semibold hover:bg-muted [&_svg]:size-4.5";

/** Signing out always asks first. */
function SignOut({ className }: { className: string }) {
  const { locale, t } = useLocale();
  const [pending, start] = useTransition();
  return (
    <button type="button" className={className} disabled={pending} onClick={async () => {
      if (await ask({ title: t.ui.signOutAsk, body: t.ui.signOutBody, yes: t.user.signOut })) start(() => signOut(locale));
    }}><span className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-[#c4301a] text-white [&_svg]:size-4"><LogOut aria-hidden="true" /></span>{t.user.signOut}</button>
  );
}
function Account({ user, rail, panel }: { user: NonNullable<NavUser>; rail?: boolean; panel: string }) {
  const { locale, t } = useLocale();
  return (
    <Disclosure
      label={t.nav.account} panel={panel} className={rail ? "" : "w-full [&>summary]:justify-start"}
      trigger={<><Ninja look={user.look} className="size-10" />{!rail && <><span className="min-w-0 flex-1 text-left"><span className="block truncate font-bold">{user.name}</span><span className="block text-sm text-navbar-muted">{user.admin ? t.ninja.owner : user.premium ? t.settings.fullAccess : t.settings.freeAccess}</span></span><ChevronsUpDown aria-hidden="true" className="size-4 text-navbar-muted" /></>}</>}
    >
      <NinjaCardButton id={user.id} className={entry}><IdCard aria-hidden="true" />{t.ninja.card}</NinjaCardButton>
      <Link href={`/${locale}/settings`} className={entry}><Settings aria-hidden="true" />{t.user.settings}</Link>
      <SignOut className={entry} />
    </Disclosure>
  );
}

const MENU = "all-menus";
/** Opens the grid menu. The browser handles focus, Escape, and outside clicks. */
export const MenuButton = (props: React.ComponentProps<"button">) => <button type="button" popoverTarget={MENU} {...props} />;

export function Tile({ href, label, icon: Icon, color, note, active, live }: Item & { live?: boolean; note?: string; active?: "page" }) {
  return (
    <Link href={href} aria-current={active} data-color={color} className="cover group flex min-h-28 flex-col justify-between rounded-lg p-4 transition-transform hover:-translate-y-1 aria-[current=page]:ring-3 aria-[current=page]:ring-foreground aria-[current=page]:ring-offset-2 aria-[current=page]:ring-offset-surface">
      <span className="flex items-start justify-between"><Icon aria-hidden="true" className="size-7" />{live ? <LiveSign /> : note && <span className="text-sm font-bold tabular-nums">{note}</span>}</span>
      <span className="text-[1.0625rem] leading-tight font-bold">{label}</span>
    </Link>
  );
}
export function TileGrid({ area, user, notes = {}, skip }: { area: Area; user: NavUser; notes?: Record<string, string>; skip?: string }) {
  const { main, extra } = useMenu(area, user);
  return (
    <div className="stagger grid grid-cols-2 gap-3 sm:grid-cols-4">
      {[...main, ...extra].filter((i) => !skip || !i.href.endsWith(`/${skip}`)).map((i) => <Tile key={i.href} {...i} note={notes[i.href.split("/").slice(2).join("/")]} />)}
    </div>
  );
}

export function GridMenu({ area, user, caseSlugs, runs }: { runs: Runs; area: Area; user: NavUser; caseSlugs: string[] }) {
  const { t } = useLocale();
  const { main, extra } = useMenu(area, user);
  const active = useActive(caseSlugs);
  const live = useLive(runs);
  const path = usePathname();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current?.matches(":popover-open")) ref.current.hidePopover();
  }, [path]);
  return (
    <div ref={ref} id={MENU} popover="auto" role="dialog" aria-label={t.nav.all} className="grid-menu no-print m-auto max-h-[92dvh] w-[min(46rem,100vw)] overflow-y-auto rounded-lg border border-border-strong bg-surface p-5 text-foreground shadow-2xl max-sm:mb-0 max-sm:rounded-b-none sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-2xl">{t.nav.all}</h2>
        <button type="button" popoverTarget={MENU} popoverTargetAction="hide" aria-label={t.nav.close} className="flex size-11 items-center justify-center rounded-md hover:bg-muted"><X aria-hidden="true" className="size-5" /></button>
      </div>
      <div className="stagger grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[...main, ...extra].map((i) => <Tile key={i.href} {...i} active={active(i.href)} live={live && isContent(i.href)} />)}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <Preferences />
        <TourButton onClick={() => ref.current?.hidePopover()} className="flex min-h-11 items-center gap-2 rounded-md border border-border-strong px-3 font-semibold hover:border-foreground sm:ml-auto [&_svg]:size-5" />
        {user && <SignOut className="flex min-h-11 items-center gap-2 rounded-md border border-border-strong px-3 font-semibold hover:border-danger hover:text-danger" />}
      </div>
    </div>
  );
}

/** The mark doubles as the switch of the menu: it turns into the show or hide icon when pointed at. */
function Brand({ home, sub, rail, fixed, onToggle }: { home: string; sub?: string; rail: boolean; fixed?: boolean; onToggle: () => void }) {
  const { t } = useLocale();
  const [tip, setTip] = useState(false);
  const label = rail ? t.nav.expand : t.nav.collapse;
  const learned = () => {
    setTip(false);
    try { localStorage.setItem("eh_menu_tip", "done"); } catch { /* Private windows may refuse storage. */ }
  };
  // The hint returns every ten seconds, three times per visit, until the button was used once.
  useEffect(() => {
    if (fixed || !guided()) return;
    const count = () => { try { return localStorage.getItem("eh_menu_tip") ? 9 : Number(sessionStorage.getItem("eh_menu_tip") ?? 0); } catch { return 9; } };
    let hide: ReturnType<typeof setTimeout>;
    const show = setInterval(() => {
      const n = count();
      if (n >= 3 || document.hidden || document.querySelector("dialog[open]")) return;
      try { sessionStorage.setItem("eh_menu_tip", String(n + 1)); } catch { return; }
      setTip(true);
      hide = setTimeout(() => setTip(false), 5000);
    }, 10_000);
    return () => { clearInterval(show); clearTimeout(hide); };
  }, [fixed]);
  return (
    <div className={cn("relative z-20 flex h-18 shrink-0 items-center gap-2 px-3", rail && "justify-center px-0")}>
      {fixed ? <Link href={home} aria-label="ExcelHack Academy" className="flex size-12 items-center justify-center"><Mark className="h-7 w-auto" /></Link> : (
        <button type="button" onClick={() => { learned(); onToggle(); }} aria-label={label} title={label} data-on={tip || undefined} className="flip size-12 shrink-0 rounded-md hover:bg-navbar-hover data-on:bg-navbar-hover">
          <span className="flip-in"><span><Mark className="h-7 w-auto" /></span><span className="text-accent">{rail ? <PanelLeftOpen aria-hidden="true" className="size-6" /> : <PanelLeftClose aria-hidden="true" className="size-6" />}</span></span>
        </button>
      )}
      {!rail && <Link href={home} aria-label="ExcelHack Academy" className="rounded-sm"><LogoText sub={sub} /></Link>}
      {tip && (
        <div role="status" className="anim-burst absolute top-3 left-[calc(100%+0.5rem)] flex w-68 items-center gap-2 rounded-lg border-2 border-primary bg-surface py-2 pr-1 pl-3.5 text-foreground shadow-2xl">
          <span aria-hidden="true" className="absolute top-4 -left-2 size-3.5 rotate-45 border-2 border-t-0 border-r-0 border-primary bg-surface" />
          <p className="flex-1 text-[0.9375rem] leading-snug font-semibold">{rail ? t.nav.tipOpen : t.nav.tipClose}</p>
          <button type="button" onClick={learned} aria-label={t.ui.close} className="flex size-9 shrink-0 items-center justify-center rounded-md hover:bg-muted"><X aria-hidden="true" className="size-4.5" /></button>
        </div>
      )}
    </div>
  );
}

/** Looks like a worksheet column: numbered rows, and the current page is the selected cell. */
export function Sidebar({ area, user, caseSlugs, narrow, focus, stats, festive, runs }: { runs: Runs; festive?: { look: Look; title: string } | null;  area: Area; user: NavUser; caseSlugs: string[]; narrow: boolean; focus?: boolean; stats?: React.ReactNode }) {
  const { locale, t } = useLocale();
  const { main, extra } = useMenu(area, user);
  const active = useActive(caseSlugs);
  const live = useLive(runs);
  const [small, setSmall] = useState(narrow);
  const list = useRef<HTMLElement>(null);
  const path = usePathname();
  // On a short screen the current page may sit below the edge of the list.
  useEffect(() => {
    const [box, row] = [list.current, list.current?.querySelector("[aria-current=page]")];
    if (!box || !row) return;
    const [a, b] = [box.getBoundingClientRect(), row.getBoundingClientRect()];
    if (b.bottom > a.bottom - 24) box.scrollTop += b.bottom - a.bottom + 24;
    else if (b.top < a.top) box.scrollTop -= a.top - b.top;
  }, [path]);
  const rail = small || Boolean(focus);
  const toggle = () => {
    setSmall(!small);
    document.cookie = `eh_menu=${small ? "wide" : "narrow"};path=/;max-age=31536000;samesite=lax`;
  };
  const row = (i: Item, n: number) => {
    const Icon = i.icon;
    return (
      <li key={i.href} className={cn("flex border-b border-navbar-hover", rail && "border-b-0")}>
        {!rail && <span aria-hidden="true" className="mono flex w-9 shrink-0 items-center justify-center border-r border-navbar-hover text-xs text-navbar-muted">{n}</span>}
        <Link href={i.href} aria-current={active(i.href)} title={rail ? i.label : undefined} aria-label={rail ? i.label : undefined}
          className={cn("flex min-h-11 flex-1 items-center gap-3 px-3.5 text-[0.9375rem] font-semibold text-navbar-muted hover:bg-navbar-hover hover:text-navbar-foreground", rail && "mx-2 justify-center px-0", active(i.href) && "cell-active bg-navbar-hover text-navbar-foreground")}>
          <span className="relative shrink-0"><Icon aria-hidden="true" className="size-5" />{rail && live && isContent(i.href) && <LiveSign dot />}</span>{!rail && i.label}{!rail && live && isContent(i.href) && <LiveSign />}
        </Link>
      </li>
    );
  };
  return (
    <aside data-season={festive?.look} data-rail={rail || undefined} className={cn("no-print sticky top-0 z-40 hidden h-dvh shrink-0 flex-col bg-navbar text-navbar-foreground transition-[width] duration-200 lg:flex", rail ? "w-18" : "w-64")}>
      {festive && <Drift key={festive.look} look={festive.look} />}
      <Brand home={`/${locale}${area === "cms" ? "/admin" : user ? "/dashboard" : ""}`} sub={area === "cms" ? "studio" : undefined} rail={rail} fixed={focus} onToggle={toggle} />
      {festive && <div className="-mt-1 mb-2"><Garland look={festive.look} count={8} /></div>}
      <div className={cn("relative z-10 mx-3 mb-3 flex shrink-0 gap-2", rail && "flex-col items-center")}>
        <MenuButton data-ledge="" data-tour="all-menus" title={t.nav.all} aria-label={t.nav.all} className={cn("flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-md bg-accent px-3.5 font-bold text-accent-foreground hover:bg-accent-hover", rail && "w-full justify-center px-0")}><LayoutGrid aria-hidden="true" className="size-5 shrink-0" />{!rail && t.nav.all}</MenuButton>
        {festive && <Greeting {...festive} ninja={user?.look ?? mascot} />}
      </div>
      <nav ref={list} data-tour="menu" aria-label={t.nav.main} className="menu-list min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
        <ul className={cn("border-t border-navbar-hover pr-1", rail && "space-y-1 border-t-0 pt-1 pr-0")}>{[...main, ...(area === "cms" || user?.admin ? extra.slice(-1) : [])].map((i, n) => row(i, n + 1))}</ul>
      </nav>
      <div className={cn("shrink-0 space-y-2 border-t border-navbar-hover p-3", rail && "flex flex-col items-center px-0")}>
        {!rail && stats}
        {rail ? <div className="grid gap-3"><Languages stacked /><Themes stacked /></div> : <Preferences />}
        {user ? <Account user={user} rail={rail} panel={rail ? "bottom-0 left-full ml-2" : "bottom-full left-0 mb-2"} /> : !rail && (
          <div className="grid gap-2">
            <Link href={`/${locale}/sign-up`} className="flex min-h-11 items-center justify-center rounded-md bg-white font-bold text-[#082a18] hover:bg-[#d3efdd]">{t.user.start}</Link>
            <Link href={`/${locale}/sign-in`} className="flex min-h-11 items-center justify-center rounded-md border border-navbar-muted font-bold hover:bg-navbar-hover">{t.user.signIn}</Link>
          </div>
        )}
      </div>
    </aside>
  );
}

export function TabBar({ area, user, caseSlugs, runs }: { runs: Runs; area: Area; user: NavUser; caseSlugs: string[] }) {
  const { t } = useLocale();
  const { main } = useMenu(area, user);
  const active = useActive(caseSlugs);
  const live = useLive(runs);
  const first = main.slice(0, 4);
  const cell = "flex min-h-16 flex-col items-center justify-center gap-1 px-0.5 text-center text-xs leading-tight font-semibold text-muted-foreground aria-[current=page]:bg-primary-soft aria-[current=page]:text-primary-text";
  return (
    <nav data-dock="" data-tour="menu" aria-label={t.nav.main} className="no-print sticky bottom-0 z-30 grid grid-cols-5 border-t border-border-strong bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
      {first.map(({ href, label, icon: Icon }) => {
        const on = active(href);
        return <Link key={href} href={href} aria-current={on} className={cn(cell, on && "cell-active")} style={{ "--cell": "var(--primary)", "--cell-gap": "var(--surface)" } as React.CSSProperties}><span className="relative"><Icon aria-hidden="true" className="size-5.5" />{live && isContent(href) && <LiveSign dot />}</span>{label}</Link>;
      })}
      <MenuButton className={cell}><span className="relative"><LayoutGrid aria-hidden="true" className="size-5.5" />{live && area === "app" && !first.some((i) => isContent(i.href)) && <LiveSign dot />}</span>{t.nav.menu}</MenuButton>
    </nav>
  );
}

/** Public pages keep a light top bar. */
export function WebNav({ user }: { user: NavUser }) {
  const { locale, t } = useLocale();
  const path = usePathname();
  const links = ([["courses", t.nav.courses], ["cases", t.nav.cases], ["practice", t.nav.practice], ["pricing", t.nav.pricing]] as const).map(([p, label]) => ({ href: `/${locale}/${p}`, label }));
  return (
    <>
      <nav aria-label={t.nav.main} className="hidden items-center gap-1 lg:flex">
        {links.map((l) => <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined} className="rounded-md px-3.5 py-2.5 font-semibold text-navbar-muted hover:bg-navbar-hover hover:text-navbar-foreground aria-[current=page]:text-navbar-foreground">{l.label}</Link>)}
      </nav>
      <div className="flex items-center gap-1">
        <div data-tight=""><Preferences /></div>
        {user ? (
          <Link href={`/${locale}/dashboard`} className="ml-1 flex min-h-11 items-center gap-2 rounded-md bg-accent px-4 font-bold whitespace-nowrap text-accent-foreground hover:bg-accent-hover"><LayoutGrid aria-hidden="true" className="size-4.5" /><span className="max-sm:sr-only">{t.nav.app}</span></Link>
        ) : (
          <>
            <Link href={`/${locale}/sign-in`} className="rounded-md px-3 py-2.5 font-semibold hover:bg-navbar-hover max-lg:hidden">{t.user.signIn}</Link>
            <Link href={`/${locale}/sign-up`} className="flex min-h-11 items-center rounded-md bg-accent px-4 font-bold text-accent-foreground hover:bg-accent-hover max-sm:hidden">{t.user.start}</Link>
          </>
        )}
        <Disclosure label={t.nav.menu} trigger={<Menu aria-hidden="true" className="size-5" />} className="lg:hidden">
          <nav aria-label={t.nav.menu}>{[...links, ...(user ? [] : [{ href: `/${locale}/sign-in`, label: t.user.signIn }, { href: `/${locale}/sign-up`, label: t.user.start }])].map((l) => <Link key={l.href} href={l.href} className={entry}>{l.label}</Link>)}</nav>
        </Disclosure>
      </div>
    </>
  );
}
