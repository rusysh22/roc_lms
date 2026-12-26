"use client";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { mascot, Ninja } from "./ninja";
import { Modal } from "./feedback";
import { useLocale } from "./locale";
import { Button } from "./ui";
import { useViewer } from "./viewer";

/** Confetti made of worksheet cells and throwing stars. Stops by itself. */
function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const css = getComputedStyle(document.documentElement);
    const colors = ["green", "blue", "amber", "red", "teal"].map((c) => css.getPropertyValue(`--cover-${c}`).trim()).concat(css.getPropertyValue("--accent").trim(), "#ffffff");
    const ratio = Math.min(2, devicePixelRatio);
    const [w, h] = [innerWidth, innerHeight];
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    g.scale(ratio, ratio);
    const bits = Array.from({ length: w < 600 ? 130 : 240 }, (_, i) => {
      // One blast from the centre, then one cannon from each lower corner.
      const from = i % 3;
      const angle = from === 0 ? Math.random() * Math.PI * 2 : from === 1 ? -Math.PI / 3 + (Math.random() - 0.5) * 0.7 : (-2 * Math.PI) / 3 + (Math.random() - 0.5) * 0.7;
      const speed = from === 0 ? 4 + Math.random() * 13 : 13 + Math.random() * 13;
      return {
        x: from === 0 ? w / 2 : from === 1 ? 0 : w, y: from === 0 ? h * 0.42 : h, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        wait: from === 0 ? 0 : 260, size: 7 + Math.random() * 9, turn: Math.random() * 6, spin: (Math.random() - 0.5) * 0.35, star: i % 6 === 0, color: colors[i % colors.length],
      };
    });
    const start = performance.now();
    let last = start;
    let frame = requestAnimationFrame(function draw(now) {
      const step = Math.min(3, (now - last) / 16.7);
      last = now;
      const age = now - start;
      g.clearRect(0, 0, w, h);
      g.globalAlpha = Math.min(1, Math.max(0, (3600 - age) / 700));
      for (const b of bits) {
        if (age < b.wait) continue;
        b.vx *= 0.985 ** step;
        b.vy = b.vy * 0.985 ** step + 0.3 * step;
        b.x += b.vx * step;
        b.y += b.vy * step;
        b.turn += b.spin * step;
        g.save();
        g.translate(b.x, b.y);
        g.rotate(b.turn);
        g.fillStyle = b.color;
        if (b.star) {
          g.beginPath();
          for (let k = 0; k < 8; k++) {
            const r = k % 2 ? b.size * 0.35 : b.size;
            g.lineTo(Math.cos((k * Math.PI) / 4) * r, Math.sin((k * Math.PI) / 4) * r);
          }
          g.fill();
        } else {
          g.scale(1, Math.cos(b.turn * 2));
          g.fillRect(-b.size / 2, -b.size / 4, b.size, b.size / 2);
        }
        g.restore();
      }
      if (age < 3600) frame = requestAnimationFrame(draw);
      else g.clearRect(0, 0, w, h);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />;
}

export function Party({ title, children, next, onClose }: { title?: string; children?: React.ReactNode; next: { href: string; label: string }; onClose: () => void }) {
  const { t } = useLocale();
  const look = useViewer() ?? mascot;
  const [cheer] = useState(() => t.party.titles[Math.floor(Math.random() * t.party.titles.length)]);
  const text = title ?? cheer;
  return (
    <Modal label={text} onClose={onClose} behind={<Confetti />} className="text-center">
      <Ninja look={look} alive className="mx-auto size-32 rounded-lg shadow-lg" />
      <p className="mt-5 text-4xl leading-tight font-bold tracking-tight">{text}</p>
      <div className="mt-4 flex flex-col items-center text-lg">{children}</div>
      <div className="mt-7 grid gap-2.5">
        <Button asChild size="lg" className="anim-beat"><Link href={next.href} data-focus="">{next.label}<ArrowRight aria-hidden="true" /></Link></Button>
        <Button variant="ghost" onClick={onClose}>{t.party.stay}</Button>
      </div>
    </Modal>
  );
}
