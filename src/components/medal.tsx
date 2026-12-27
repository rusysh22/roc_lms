"use client";
import { useId, useRef } from "react";
import { crestCode, type Charm, type Crest, type Tier } from "@/content/crests";
import { cn } from "@/lib/cn";

const ring = (points: number, outer: number, inner: number, turn = 0) =>
  `M${Array.from({ length: points * 2 }, (_, i) => {
    const a = turn - Math.PI / 2 + (i * Math.PI) / points;
    const r = i % 2 ? inner : outer;
    return `${(60 + Math.cos(a) * r).toFixed(2)} ${(56 + Math.sin(a) * r).toFixed(2)}`;
  }).join("L")}Z`;
/** The silhouette grows with the rank: coin, hexagon, sunburst, throwing star. */
const plates: Record<Tier, string> = {
  genin: "M60 6a50 50 0 1 1 0 100 50 50 0 1 1 0-100Z",
  chunin: ring(3, 54, 54),
  jonin: ring(12, 54, 46),
  sensei: ring(8, 55, 41),
};
/** Drawn in a 40 by 40 box. */
const art: Record<Charm, React.ReactNode> = {
  kunai: <g transform="rotate(35 20 20)"><path d="M20-2l8 18-8 9-8-9z" /><path d="M20-2v27" fill="none" strokeWidth="1" /><path d="M18 25h4v9h-4zM18 28h4M18 31h4" /><circle cx="20" cy="38" r="3.500" fill="none" strokeWidth="2.600" className="medal-line" /></g>,
  shuriken: <path fillRule="evenodd" d="M20-1l5 13 1 2 2 1 13 5-13 5-2 1-1 2-5 13-5-13-1-2-2-1-13-5 13-5 2-1 1-2zM20 16a4 4 0 1 0 0 8 4 4 0 1 0 0-8z" />,
  scroll: <><path d="M8 8h24v24H8z" /><path d="M13 15h14M13 20h14M13 25h8" fill="none" strokeWidth="2" /><rect x="3" y="4" width="34" height="6" rx="3" /><rect x="3" y="30" width="34" height="6" rx="3" /></>,
  katana: <g transform="rotate(45 20 20)"><path d="M17 24V-3q5 1 6 7v20z" /><rect x="12" y="24" width="16" height="4" rx="1.500" /><path d="M17 28h6v15h-6zM17 32l6 3M17 37l6 3" /></g>,
  fan: <><path d="M20 38L0 16a27 27 0 0 1 40 0z" /><path d="M20 38L9 9M20 38L20 7M20 38L31 9" fill="none" strokeWidth="1.500" /></>,
  mask: <><path d="M4 18Q4 2 20 2t16 16q0 14-16 20Q4 32 4 18z" /><path d="M7 15q13-5 26 0v6q-13 5-26 0z" className="medal-dark" /><path d="M10 17.500l7 1.500M30 17.500L23 19" fill="none" strokeWidth="2.400" className="medal-line" /><path d="M15 29h10" fill="none" strokeWidth="1.500" /></>,
  moon: <><path d="M27 36A18 18 0 1 1 27 4a15 15 0 1 0 0 32z" /><path d="M30 12l1.600 4 4 1.600-4 1.600L30 23l-1.600-3.800-4-1.600 4-1.600z" /></>,
  torii: <path d="M0 5q20 5 40 0l-2 7H32v5h5v4H32v17h-5V21H13v17H8V21H3v-4h5v-5H2zM13 12v5h5v-5zM22 12v5h5v-5z" fillRule="evenodd" />,
  kasa: <><path d="M20 3l19 20q-19 8-38 0z" /><path d="M20 3l-8 23M20 3l8 23M20 3v24" fill="none" strokeWidth="1.300" /><path d="M10 27q10 14 20 0" fill="none" strokeWidth="2.400" className="medal-line" /></>,
  sai: <><path d="M20-2l3 12v18h-6V10z" /><path d="M6 9q-1 14 11 15h6q12-1 11-15l-4 3q0 8-7 8h-6q-7 0-7-8z" /><path d="M17.500 28h5v11h-5zM17.500 32h5M17.500 35.500h5" /></>,
};

/** A course badge struck in metal. It leans toward the pointer and catches the light. */
export function Medal({ crest, className, still, dim, label }: { crest: Crest; className?: string; still?: boolean; dim?: boolean; label?: string }) {
  const id = useId().replace(/[^\w]/g, "");
  const box = useRef<HTMLSpanElement>(null);
  const lean = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    const [x, y] = [(e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5];
    box.current!.style.setProperty("--tilt", `rotateX(${(-y * 34).toFixed(1)}deg) rotateY(${(x * 34).toFixed(1)}deg) scale(1.05)`);
  };
  const plate = plates[crest.tier];
  const url = (k: string) => `url(#${id}${k})`;
  return (
    <span ref={box} data-tier={crest.tier} data-dim={dim || undefined} className={cn("medal inline-block shrink-0", className)}
      onPointerMove={still ? undefined : lean} onPointerLeave={still ? undefined : () => box.current?.style.removeProperty("--tilt")}>
      <svg viewBox="0 0 120 128" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} className="block w-full overflow-visible">
        <defs>
          <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="var(--m1)" /><stop offset=".28" stopColor="var(--m2)" /><stop offset=".46" stopColor="var(--m3)" /><stop offset=".58" stopColor="var(--m1)" /><stop offset=".78" stopColor="var(--m2)" /><stop offset="1" stopColor="var(--m3)" /></linearGradient>
          <linearGradient id={`${id}r`} x1="1" y1="1" x2="0" y2="0"><stop offset="0" stopColor="var(--m1)" /><stop offset=".5" stopColor="var(--m3)" /><stop offset="1" stopColor="var(--m2)" /></linearGradient>
          <radialGradient id={`${id}e`} cx=".38" cy=".28" r=".95"><stop offset="0" stopColor="var(--e1)" /><stop offset="1" stopColor="var(--e2)" /></radialGradient>
          <linearGradient id={`${id}s`}><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".75" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
          <clipPath id={`${id}c`}><path d={plate} /></clipPath>
        </defs>
        <path d={plate} transform="translate(0 4)" fill="#000" opacity=".28" />
        <path d={plate} fill={url("m")} stroke="var(--m3)" strokeWidth="1.500" strokeLinejoin="round" />
        <circle cx="60" cy="56" r="39" fill={url("r")} />
        <circle cx="60" cy="56" r="35.500" fill={url("e")} stroke="var(--m3)" />
        <path d="M27 44h66M25 56h70M27 68h66M48 23v66M72 23v66" stroke="var(--m1)" strokeOpacity=".13" />
        <g transform="translate(60 53) scale(1.16) translate(-20 -20)" fill={url("m")} stroke="var(--e2)" strokeWidth="1.300" strokeLinejoin="round" className="medal-art">{art[crest.charm]}</g>
        {!dim && <g clipPath={url("c")}><rect className="medal-shine" x="-50" y="-10" width="34" height="140" fill={url("s")} /></g>}
        <path d="M4 97l9-3v18l-9 5 4-10zM116 97l-9-3v18l9 5-4-10z" fill="var(--m3)" />
        <path d="M10 91q50 10 100 0v17q-50 10-100 0z" fill={url("m")} stroke="var(--m3)" strokeLinejoin="round" />
        <path id={`${id}t`} d="M10 105.500q50 10 100 0" fill="none" />
        <text fontSize="8.200" fontWeight="800" fill="var(--e2)" textAnchor="middle" style={{ fontFamily: "var(--font-mono)" }}><textPath href={`#${id}t`} startOffset="50%" textLength={crestCode(crest).length * 5.6} lengthAdjust="spacingAndGlyphs">{crestCode(crest)}</textPath></text>
      </svg>
    </span>
  );
}
