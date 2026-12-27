"use client";
import { useEffect, useRef } from "react";
import type { Look } from "@/content/seasons";

/**
 * Seasonal pieces that fall through the sidebar and settle on every element marked `data-ledge`.
 * "soft" builds one smooth layer (snow, sand, stardust), the others stay loose pieces (petals, confetti, coins).
 * The pointer sweeps them off, and then they gather again.
 */
type Shape = "soft" | "petal" | "paper" | "coin" | "diamond";
const kinds: Record<Look, { shape: Shape; colors: string[]; speed: number; count: number }> = {
  christmas: { shape: "soft", colors: ["#ffffff"], speed: 0.55, count: 30 },
  holiday: { shape: "soft", colors: ["#f3d58a"], speed: 0.8, count: 20 },
  ramadan: { shape: "soft", colors: ["#f4c95d"], speed: 0.35, count: 18 },
  spring: { shape: "petal", colors: ["#ffa6cc", "#ffc9df", "#ffffff"], speed: 0.45, count: 20 },
  newyear: { shape: "paper", colors: ["#ffd166", "#ff7ac0", "#7fd6ff", "#ffffff"], speed: 0.7, count: 24 },
  independence: { shape: "paper", colors: ["#ff5a4f", "#ffffff"], speed: 0.65, count: 22 },
  lunar: { shape: "coin", colors: ["#ffcf4a", "#f7b500"], speed: 0.75, count: 16 },
  eid: { shape: "diamond", colors: ["#9ad86a", "#ffd166"], speed: 0.6, count: 16 },
};
const COL = 4;
const TALL = 9;
type Bit = { x: number; y: number; vx: number; vy: number; size: number; turn: number; spin: number; color: string; sway: number };
type Ledge = { x: number; y: number; w: number; h: number[]; bits: Bit[] };

export function Drift({ look }: { look: Look }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const g = canvas?.getContext("2d");
    if (!canvas || !host || !g) return;
    const kind = kinds[look];
    const soft = kind.shape === "soft";
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    const ledges = new Map<Element, Ledge>();
    let [W, H] = [0, 0];
    /** How high a layer may grow here: low at both ends, so it never hangs in the air. */
    const cap = (l: Ledge, i: number) => TALL * Math.min(1, (Math.min(i, l.h.length - 1 - i) + 0.4) / 4) * (0.72 + 0.28 * Math.sin(i * 0.55 + l.y));
    const bit = (y: number): Bit => ({ x: rnd(0, W), y, vx: 0, vy: kind.speed * rnd(0.7, 1.4), size: soft ? rnd(1.1, 2.6) : rnd(3.2, 5), turn: rnd(0, 6), spin: rnd(-0.05, 0.05), color: kind.colors[Math.floor(Math.random() * kind.colors.length)], sway: rnd(0, 6) });
    let falling: Bit[] = [];

    function measure() {
      const box = host!.getBoundingClientRect();
      if (box.width !== W || box.height !== H) {
        [W, H] = [box.width, box.height];
        const ratio = Math.min(2, devicePixelRatio);
        canvas!.width = W * ratio;
        canvas!.height = H * ratio;
        g!.setTransform(ratio, 0, 0, ratio, 0, 0);
      }
      const seen = new Set<Element>();
      for (const el of host!.querySelectorAll("[data-ledge]")) {
        const r = el.getBoundingClientRect();
        if (r.width < 30) continue;
        seen.add(el);
        const [x, y, w] = [r.left - box.left + 3, r.top - box.top, r.width - 6];
        const old = ledges.get(el);
        const cols = Math.floor(w / COL) + 1;
        if (old && old.h.length === cols) Object.assign(old, { x, y, w });
        else {
          const l: Ledge = { x, y, w, h: Array(cols).fill(0), bits: [] };
          // It has been falling for a while already.
          if (soft) l.h = l.h.map((_, i) => cap(l, i) * (still ? 1 : 0.55));
          else for (let i = 0; i < w / (still ? 9 : 16); i++) l.bits.push({ ...bit(0), x: rnd(3, w - 3), y: rnd(-3.5, -0.5) });
          ledges.set(el, l);
        }
      }
      for (const el of ledges.keys()) if (!seen.has(el)) ledges.delete(el);
    }

    function piece(b: Bit, x: number, y: number) {
      g!.fillStyle = b.color;
      if (soft) {
        g!.beginPath();
        g!.arc(x, y, b.size, 0, 7);
        return g!.fill();
      }
      g!.save();
      g!.translate(x, y);
      g!.rotate(b.turn);
      g!.beginPath();
      if (kind.shape === "petal") g!.ellipse(0, 0, b.size, b.size * 0.55, 0, 0, 7);
      else if (kind.shape === "coin") g!.ellipse(0, 0, b.size * 0.85, b.size * 0.85 * (0.55 + 0.45 * Math.abs(Math.cos(b.turn))), 0, 0, 7);
      else if (kind.shape === "diamond") { g!.rotate(0.78); g!.rect(-b.size * 0.65, -b.size * 0.65, b.size * 1.3, b.size * 1.3); }
      else g!.rect(-b.size, -b.size * 0.45, b.size * 2, b.size * 0.9);
      g!.fill();
      if (kind.shape === "coin" || kind.shape === "diamond") { g!.strokeStyle = "rgb(0 0 0 / 0.35)"; g!.lineWidth = 0.8; g!.stroke(); }
      g!.restore();
    }
    function draw() {
      g!.clearRect(0, 0, W, H);
      g!.globalAlpha = soft ? 0.85 : 0.9;
      for (const b of falling) piece(b, b.x, b.y);
      g!.globalAlpha = 1;
      for (const l of ledges.values()) {
        for (const b of l.bits) piece(b, l.x + b.x, l.y + b.y);
        if (!soft) continue;
        g!.beginPath();
        g!.moveTo(l.x, l.y + 1.5);
        l.h.forEach((h, i) => {
          const next = l.h[i + 1] ?? 0;
          g!.quadraticCurveTo(l.x + i * COL, l.y - h, l.x + (i + 0.5) * COL, l.y - (h + next) / 2);
        });
        g!.lineTo(l.x + l.w, l.y + 1.5);
        g!.closePath();
        g!.fillStyle = kind.colors[0];
        g!.fill();
      }
    }
    /** True once the piece has come to rest. */
    function land(b: Bit) {
      for (const l of ledges.values()) {
        const x = b.x - l.x;
        if (x < 0 || x > l.w || b.vy < 0) continue;
        const i = Math.round(x / COL);
        const top = l.y - (soft ? (l.h[i] ?? 0) : 0);
        if (b.y < top || b.y > top + 5) continue;
        if (soft) {
          for (const [d, amount] of [[-1, 0.35], [0, 0.8], [1, 0.35]]) if (l.h[i + d] !== undefined) l.h[i + d] = Math.min(cap(l, i + d), l.h[i + d] + amount * (b.size / 2));
          return true;
        }
        if (l.bits.length > l.w / 7) l.bits.shift();
        l.bits.push({ ...b, x, y: rnd(-3.5, -0.5) });
        return true;
      }
      return false;
    }
    function sweep(e: PointerEvent) {
      const box = host!.getBoundingClientRect();
      const [px, py] = [e.clientX - box.left, e.clientY - box.top];
      for (const l of ledges.values()) {
        if (py < l.y - 16 || py > l.y + 14 || px < l.x - 8 || px > l.x + l.w + 8 || falling.length > 90) continue;
        const kick = (x: number, b = bit(0)) => falling.push({ ...b, x: l.x + x, y: l.y - 7, vx: (e.movementX || rnd(-1, 1)) * 0.12 + rnd(-0.8, 0.8), vy: -rnd(0.8, 2) });
        if (soft) l.h.forEach((h, i) => {
          if (Math.abs(l.x + i * COL - px) > 15 || h < 1.2) return;
          l.h[i] = h * 0.35;
          if (Math.random() < 0.5) kick(i * COL);
        });
        else l.bits = l.bits.filter((b) => {
          if (Math.abs(l.x + b.x - px) > 16) return true;
          kick(b.x, b);
          return false;
        });
      }
    }

    measure();
    if (still) {
      draw();
      const again = new ResizeObserver(() => { measure(); draw(); });
      again.observe(host);
      return () => again.disconnect();
    }
    falling = Array.from({ length: kind.count }, () => bit(rnd(0, H)));
    let [frame, last, n] = [0, performance.now(), 0];
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < 32) return;
      const dt = Math.min(3, (now - last) / 16.7);
      last = now;
      if (n++ % 15 === 0) measure();
      if (!W) return;
      const kept: Bit[] = [];
      for (const b of falling) {
        b.vx *= 0.96 ** dt;
        b.vy += ((b.vy < kind.speed ? 0.09 : 0)) * dt;
        b.x += (b.vx + Math.sin(b.y / 26 + b.sway) * 0.22) * dt;
        b.y += b.vy * dt;
        b.turn += b.spin * dt;
        if (b.y < H + 8 && !land(b)) kept.push(b);
      }
      while (kept.length < kind.count) kept.push(bit(-6));
      falling = kept;
      draw();
    };
    frame = requestAnimationFrame(tick);
    host.addEventListener("pointermove", sweep);
    return () => { cancelAnimationFrame(frame); host.removeEventListener("pointermove", sweep); };
  }, [look]);
  return <canvas ref={ref} data-drift={look} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 size-full" />;
}
