import { emblems, type NinjaLook } from "@/content/ninja";
import type { Look } from "@/content/seasons";
import { cn } from "@/lib/cn";

const ink = { stroke: "var(--ninja-ink)", strokeWidth: 1.5, strokeLinejoin: "round" as const };
const cap = <><path d="M29 24q1-15 21-15t21 15z" fill="#15151c" {...ink} /><path d="M29 24h42" stroke="var(--s1)" strokeWidth="3" /></>;
/** Festive hats, only worn in the sidebar. */
const hats: Record<Look, React.ReactNode> = {
  christmas: <><path d="M28 25Q36 1 62 4q17 2 20 20-9-9-16-8 5 4 5 9z" fill="var(--ninja-red)" {...ink} /><rect x="25" y="20" width="50" height="9" rx="4.500" fill="#fff" {...ink} /><circle cx="82" cy="26" r="5.500" fill="#fff" {...ink} /></>,
  newyear: <><path d="M34 26L52 0l14 26z" fill="var(--s2)" {...ink} /><path d="M41 16l20 1M46 9l11 1" stroke="var(--s1)" strokeWidth="3" /><circle cx="52" cy="3" r="4.500" fill="var(--s1)" /></>,
  lunar: <><path d="M20 26Q50-6 80 26z" fill="var(--s1)" {...ink} /><path d="M50 10v16M35 16l-4 10M65 16l4 10" {...ink} fill="none" /><circle cx="50" cy="9" r="3.500" fill="var(--ninja-red)" /></>,
  ramadan: cap,
  eid: cap,
  independence: <><path d="M28 24q3-14 22-14t22 14z" fill="var(--ninja-red)" {...ink} /><rect x="26" y="20" width="48" height="8" rx="3" fill="#fff" {...ink} /></>,
  holiday: <><ellipse cx="50" cy="25" rx="36" ry="6" fill="#e9c46a" {...ink} /><path d="M33 24q0-17 17-17t17 17z" fill="#f3d58a" {...ink} /><path d="M33.500 20h33" stroke="var(--ninja-red)" strokeWidth="4" /></>,
  spring: <>{[28, 39, 50, 61, 72].map((x, i) => <g key={x} transform={`translate(${x} ${[25, 20, 18, 20, 25][i]})`}><circle r="6" fill={i % 2 ? "var(--s3)" : "var(--s1)"} {...ink} /><circle r="2.200" fill="var(--s2)" /></g>)}</>,
};

/** Drawn in code so every combination stays sharp and light. Colours are tokens in globals.css. */
export function Ninja({ look, className, alive, label, bare, hat }: { hat?: Look;  look: NinjaLook; className?: string; alive?: boolean; label?: string; bare?: boolean }) {
  const mask = `var(--ninja-${look.mask})`;
  const band = `var(--ninja-${look.band})`;
  const line = { stroke: "var(--ninja-ink)", strokeWidth: 3.2, strokeLinecap: "round" as const, fill: "none" };
  const eye = (x: number) => (
    look.eyes === "happy" || (look.eyes === "wink" && x > 50) ? <path key={x} d={`M${x - 4.5} 52q4.5-6 9 0`} {...line} />
      : look.eyes === "sharp" ? <path key={x} d={x < 50 ? "M35 47l12 4-3 4.500h-6z" : "M65 47l-12 4 3 4.500h6z"} fill="var(--ninja-ink)" />
        : look.eyes === "cyber" ? <rect key={x} x={x - 5} y="48.5" width="10" height="5" rx="1" fill="var(--ninja-green)" />
          : <g key={x}><circle cx={x} cy="51" r="4" fill="var(--ninja-ink)" /><circle cx={x + 1.3} cy="49.6" r="1.3" fill="#fff" /></g>
  );
  return (
    <svg viewBox="0 0 100 100" className={cn("shrink-0 rounded-md", className)} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {!bare && <><rect width="100" height="100" fill={`var(--cover-${look.bg})`} /><path d="M0 25h100M0 50h100M0 75h100M33 0v100M66 0v100" stroke="#fff" strokeOpacity=".16" /></>}
      <g className={alive ? "ninja-bob" : undefined}>
        {look.gear === "katana" && <g transform="rotate(38 78 30)"><rect x="75" y="2" width="7" height="24" rx="2" fill="var(--ninja-ink)" /><path d="M75 8l7 4M75 14l7 4" stroke="var(--ninja-amber)" strokeWidth="2" /><rect x="70" y="25" width="17" height="4" rx="1.5" fill="var(--ninja-amber)" /><rect x="76" y="29" width="5" height="50" fill="#dfe6e2" /></g>}
        <path d="M12 102c1-22 17-32 38-32s37 10 38 32z" fill={mask} />
        <path d="M36 72l14 16 14-16" stroke={band} strokeWidth="5" fill="none" strokeLinejoin="round" />
        <path d="M73 33l20-9-4 11 8 8-24-3z" fill={band} />
        <rect x="24" y="18" width="52" height="58" rx="25" fill={mask} />
        <rect x="30" y="42" width="40" height="18" rx="9" fill={`var(--skin-${look.skin})`} />
        <g className={alive ? "ninja-blink" : undefined}>{look.eyes === "cyber" && <rect x="31" y="46" width="38" height="10" rx="3" fill="var(--ninja-ink)" />}{eye(41)}{eye(59)}</g>
        <path d="M29.5 28.500h41l4.7 12H24.800z" fill={band} />
        <rect x="36" y="26" width="28" height="16" rx="2.5" fill="#e6ece8" stroke="var(--ninja-ink)" strokeWidth="1.5" />
        <text x="50" y="38.3" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="var(--ninja-ink)" style={{ fontFamily: "var(--font-mono)" }}>{emblems[look.emblem]}</text>
        {look.gear === "shuriken" && <g className={alive ? "ninja-spin" : undefined}><path d="M80 66l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#dfe6e2" stroke="var(--ninja-ink)" strokeWidth="1.5" /><circle cx="80" cy="80" r="2.5" fill="var(--ninja-ink)" /></g>}
        {look.gear === "scroll" && <g transform="rotate(-14 22 82)"><rect x="8" y="74" width="30" height="14" fill="#f3e3bd" stroke="var(--ninja-ink)" strokeWidth="1.5" /><path d="M14 79h18M14 83h12" stroke="var(--ninja-ink)" strokeWidth="1.5" /><rect x="5" y="71" width="5" height="20" rx="2" fill="var(--ninja-red)" /><rect x="36" y="71" width="5" height="20" rx="2" fill="var(--ninja-red)" /></g>}
        {look.gear === "headset" && <g><path d="M22 50V42a28 28 0 0 1 56 0v8" stroke="#dfe6e2" strokeWidth="4" fill="none" /><rect x="16" y="45" width="10" height="17" rx="4" fill="var(--ninja-amber)" /><rect x="74" y="45" width="10" height="17" rx="4" fill="var(--ninja-amber)" /><path d="M21 62c0 8 6 10 15 10" stroke="#dfe6e2" strokeWidth="3" fill="none" /></g>}
        {hat && hats[hat]}
        {!hat && look.gear === "crown" && <path d="M32 21l-3-16 11 8 10-11 10 11 11-8-3 16z" fill="var(--ninja-amber)" stroke="var(--ninja-ink)" strokeWidth="1.5" strokeLinejoin="round" />}
      </g>
    </svg>
  );
}
/** The house mascot, for visitors and empty screens. */
export const mascot: NinjaLook = { mask: "ink", band: "green", eyes: "sharp", emblem: "fx", skin: "tan", bg: "forest", gear: "katana" };
