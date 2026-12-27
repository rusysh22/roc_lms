import type { Look } from "@/content/seasons";
import type { NinjaLook } from "@/content/ninja";
import { cn } from "@/lib/cn";
import { Ninja } from "./ninja";

/** Drawn around a hook at 16,7. Colours come from --s1 to --s4 under [data-season] in globals.css. */
const [a, b, c, d] = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)"];
const bulb = (fill: string) => <><rect x="14" y="7" width="4" height="3.5" rx="1" fill={d} /><path d="M16 10.500c4.500 3 4.500 9 0 12.500-4.500-3.500-4.500-9.500 0-12.500z" fill={fill} /></>;
const star = (fill: string) => <path d="M16 8l2.200 5 5.300.500-4 3.600 1.200 5.300-4.700-2.800-4.700 2.800 1.200-5.300-4-3.600 5.300-.5z" fill={fill} />;
const lantern = (fill: string) => <><rect x="12.500" y="8" width="7" height="2" fill={d} /><ellipse cx="16" cy="14.500" rx="7" ry="5" fill={fill} /><path d="M16 9.500v10M12.500 10.500q-2 4 0 8M19.500 10.500q2 4 0 8" stroke={d} strokeWidth=".8" fill="none" /><path d="M16 19.500v5" stroke={d} strokeWidth="2" /></>;
const fanous = <><path d="M16 7l5 4.500H11z" fill={a} /><path d="M11.500 12.500h9L19 21h-6z" fill={b} /><path d="M16 12.500V21" stroke={a} strokeWidth="1" /><rect x="12" y="21" width="8" height="2.200" rx="1" fill={a} /></>;
const moon = <path d="M20.500 19.500a7 7 0 1 1-1.500-11 5.800 5.800 0 1 0 1.500 11z" fill={a} />;
const ketupat = (fill: string) => <><path d="M16 7.500l7 7-7 7-7-7z" fill={fill} /><path d="M12.500 11l7 7M14.200 9.300l7 7M10.800 12.700l7 7M19.500 11l-7 7M17.800 9.300l-7 7M21.200 12.700l-7 7" stroke={d} strokeWidth=".9" /><path d="M15 21l-2 4M17 21l2 4" stroke={b} strokeWidth="1.4" /></>;
const bloom = (fill: string) => <>{[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="16" cy="11.500" rx="2.700" ry="3.800" fill={fill} transform={`rotate(${r} 16 15.500)`} />)}<circle cx="16" cy="15.500" r="2" fill={b} /></>;
const flag = (fill: string) => <path d="M8 6.500h16l-8 14z" fill={fill} />;
const kite = (one: string, two: string) => <><path d="M16 7l6 6.500-6 8.500z" fill={one} /><path d="M16 7l-6 6.500 6 8.500z" fill={two} /><path d="M16 22q3 1.500 0 4" stroke={d} strokeWidth="1.2" fill="none" /></>;
const sun = <><circle cx="16" cy="15" r="4" fill={a} />{[0, 45, 90, 135].map((r) => <path key={r} d="M16 8.200v2M16 19.800v2" stroke={a} strokeWidth="1.700" strokeLinecap="round" transform={`rotate(${r} 16 15)`} />)}</>;
const sets: Record<Look, React.ReactNode[]> = {
  christmas: [bulb(a), bulb(b), star(a), bulb(c)],
  newyear: [star(a), lantern(b), star(c), bulb(a)],
  lunar: [lantern(a), lantern(b)],
  ramadan: [moon, fanous, star(a), fanous],
  eid: [ketupat(a), moon, ketupat(c), star(a)],
  spring: [bloom(a), bloom(c)],
  independence: [flag(a), flag(b)],
  holiday: [sun, kite(b, c), kite(a, b)],
};

/** A string of ornaments that sways a little. Every hook is 32 px wide, so eight fill the sidebar exactly. */
export function Garland({ look, count = 32 }: { look: Look; count?: number }) {
  const set = sets[look];
  return (
    <div aria-hidden="true" className="flex h-8 shrink-0 overflow-hidden">
      {Array.from({ length: count }, (_, i) => (
        <svg key={i} viewBox="0 0 32 32" className="h-8 w-8 shrink-0"><path d="M0 3q16 8 32 0" stroke="var(--navbar-muted)" strokeWidth="1.300" fill="none" /><g className="season-sway" style={{ animationDelay: `${(i % 5) * -0.7}s` }}>{set[i % set.length]}</g></svg>
      ))}
    </div>
  );
}

/** A few quiet pieces behind the menu. Without motion they simply stay in place. */
const spots = [[8, 12], [78, 24], [30, 38], [90, 52], [14, 66], [62, 78], [40, 90]];
const drift: Look[] = ["christmas", "spring", "newyear", "independence"];
export function Flurry({ look }: { look: Look }) {
  return (
    <div aria-hidden="true" data-falls={drift.includes(look) || undefined} className="season-flurry pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {spots.map(([x, y], i) => <i key={i} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * -2.3}s` }} />)}
    </div>
  );
}

export function Greeting({ look, title, ninja, className }: { look: Look; title: string; ninja: NinjaLook; className?: string }) {
  return (
    <div className={cn("items-center gap-3 px-3 pb-3", className)}>
      <Ninja look={ninja} hat={look} alive bare className="size-14 rounded-none" />
      <p className="min-w-0 text-[1.0625rem] leading-tight font-bold text-balance break-words">{title}</p>
    </div>
  );
}
