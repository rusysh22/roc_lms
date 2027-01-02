import type { CertTier } from "@/content/certificates";
import { looks, PAGE, type Shape } from "@/lib/certificate";
import { cn } from "@/lib/cn";

/** The certificate as a picture. Its shapes are the same ones the PDF is made of. A sample carries `stamp` as a watermark, an issued one on the web carries `trace`. */
export function CertificateArt({ shapes, label, stamp, trace, className }: { shapes: Shape[]; label: string; stamp?: string; trace?: string; className?: string }) {
  const dark = shapes[0]?.fill === looks.black.paper;
  return (
    <svg viewBox={`0 0 ${PAGE.w} ${PAGE.h}`} role="img" aria-label={label} className={cn("block h-auto w-full select-none [print-color-adjust:exact]", className)}>
      {shapes.map((s, i) => s.k === "text"
        ? <text key={i} x={s.x} y={s.y} fontSize={s.size} fill={s.fill} textAnchor={s.at} opacity={s.opacity} data-font={s.font}>{s.s}</text>
        : <path key={i} d={s.d} fill={s.fill ?? "none"} stroke={s.stroke} strokeWidth={s.width} strokeLinecap="round" opacity={s.opacity} transform={s.scale || s.x || s.y ? `translate(${s.x ?? 0} ${s.y ?? 0}) scale(${s.scale ?? 1})` : undefined} />)}
      {trace && (
        <g data-trace="" transform={`rotate(-24 ${PAGE.w / 2} ${PAGE.h / 2})`} fill={dark ? looks.black.pale : "#0b3d24"} opacity={dark ? 0.16 : 0.13} data-font="sans" style={{ letterSpacing: "0.06em" }}>
          {Array.from({ length: 13 }, (_, i) => <text key={i} x={PAGE.w / 2 + (i % 2 ? 110 : 0)} y={PAGE.h / 2 + (i - 6) * 62} fontSize="19" textAnchor="middle">{Array(5).fill(trace).join("     ")}</text>)}
        </g>
      )}
      {stamp && (
        <g transform={`rotate(-24 ${PAGE.w / 2} ${PAGE.h / 2})`} fill={dark ? looks.black.pale : "#7a1f1f"} opacity={dark ? 0.2 : 0.17} data-font="sans" style={{ letterSpacing: "0.12em" }}>
          {[-1, 0, 1].flatMap((row) => [-1, 0, 1].map((col) => <text key={`${row}${col}`} x={PAGE.w / 2 + col * 400 + (row ? 200 : 0)} y={PAGE.h / 2 + 24 + row * 190} fontSize="76" textAnchor="middle">{stamp}</text>))}
        </g>
      )}
    </svg>
  );
}

const rays = `M${Array.from({ length: 40 }, (_, i) => { const a = (i * Math.PI) / 20; const r = i % 2 ? 20.5 : 23; return `${(24 + Math.sin(a) * r).toFixed(1)} ${(24 - Math.cos(a) * r).toFixed(1)}`; }).join("L")}Z`;
/** Small seal in the metal of a certificate. */
export function Seal({ tier, className }: { tier: CertTier; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" data-cert={tier} className={cn("cert-seal size-12 shrink-0", className)}>
      <path d={rays} fill="currentColor" /><circle cx="24" cy="24" r="17.500" className="cert-core" /><circle cx="24" cy="24" r="14.500" fill="none" stroke="currentColor" strokeWidth="1" />
      <path d="M24 13.500l2.900 7.600 7.600 2.900-7.600 2.900-2.900 7.600-2.900-7.600-7.600-2.900 7.600-2.900z" fill="currentColor" />
    </svg>
  );
}
