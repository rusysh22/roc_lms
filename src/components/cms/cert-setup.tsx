"use client";
import { Check, CircleAlert, Eraser, Plus, Trash2, UsersRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { certMetrics, certTiers, type CertMetric, type Program, type Signer } from "@/content/certificates";
import type { Locale } from "@/content/types";
import { fill } from "@/i18n/messages";
import { saveCertificates } from "@/server/cms-actions";
import { Seal } from "../certificate";
import { Combo, Segmented, Switch, type Option } from "../controls";
import { ask, toast } from "../feedback";
import { Flow, shift } from "../flow";
import { Button } from "../ui";
import { Act, drop, LangSwitch, Move, put, TextL, useCms, useProblem } from "./fields";

const LONG = 8800;
/** Signs with a mouse, a pen, or a finger. The drawing is kept as plain steps, never as a picture. */
function SignaturePad({ value, onChange, label, hint, clear }: { value: string; onChange: (d: string) => void; label: string; hint: string; clear: string }) {
  const box = useRef<SVGSVGElement>(null);
  const last = useRef<[number, number] | null>(null);
  const now = useRef(value);
  const put = (d: string) => { now.current = d; onChange(d); };
  const at = (e: React.PointerEvent): [number, number] => {
    const r = box.current!.getBoundingClientRect();
    const clamp = (v: number, max: number) => Math.round(Math.min(max, Math.max(0, v)) * 10) / 10;
    return [clamp(((e.clientX - r.left) / r.width) * 300, 300), clamp(((e.clientY - r.top) / r.height) * 100, 100)];
  };
  return (
    <div>
      <p className="mb-1.5 font-semibold">{label}</p>
      <div className="relative max-w-md">
        <svg ref={box} viewBox="0 0 300 100" role="img" aria-label={label} className="w-full cursor-crosshair touch-none rounded-md border border-border-strong bg-white"
          onPointerDown={(e) => { if (now.current.length > LONG) return; e.currentTarget.setPointerCapture(e.pointerId); const p = at(e); last.current = p; put(`${now.current}M${p[0]} ${p[1]}L${p[0]} ${p[1]}`); }}
          onPointerMove={(e) => { const p = last.current && at(e); if (!p || now.current.length > LONG || Math.hypot(p[0] - last.current![0], p[1] - last.current![1]) < 1.5) return; last.current = p; put(`${now.current}L${p[0]} ${p[1]}`); }}
          onPointerUp={() => { last.current = null; }} onPointerCancel={() => { last.current = null; }}>
          <path d="M20 82H280" stroke="#b9c2bc" strokeWidth="0.8" />
          <path d={value || undefined} fill="none" stroke="#16294f" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {value && <Button type="button" variant="ghost" className="mt-1 px-2" onClick={() => put("")}><Eraser aria-hidden="true" />{clear}</Button>}
      </div>
      {!value && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function CertSetup({ programs: first, signer: firstSigner, most, holders, courses, sample }: { programs: Program[]; signer: Signer | null; most: Record<CertMetric, number>; holders: Record<string, number>; courses: Option[]; sample: React.ReactNode }) {
  const { c, t } = useCms();
  const k = c.certs;
  const problem = useProblem();
  const router = useRouter();
  const [list, setList] = useState(first);
  const [signer, setSigner] = useState<Signer>(firstSigner ?? { name: "", role: { id: "", en: "" }, sign: "" });
  const [keys, setKeys] = useState(() => first.map((_, i) => i));
  const [lang, setLang] = useState<Locale>("id");
  const [pending, start] = useTransition();
  const set = (i: number, v: Partial<Program>) => setList((x) => put(x, i, { ...x[i], ...v }));
  const move = (from: number, to: number) => { setKeys(shift(keys, from, to)); setList(shift(list, from, to)); };
  const label = "mb-1.5 block font-semibold";
  return (
    <form className="space-y-6" onSubmit={(e) => {
      e.preventDefault();
      start(async () => {
        const r = await saveCertificates({ programs: list, signer }).catch(() => null);
        if (!r?.ok) return problem(r);
        setList(r.data.programs);
        setSigner(r.data.signer);
        toast("success", c.editor.saved);
        router.refresh();
      });
    }}>
      <section>
        <h2 className="mb-1 text-2xl">{k.preview}</h2><p className="mb-4 text-muted-foreground">{k.previewHint}</p>
        <div className="vault rounded-lg p-4 sm:p-8"><div className="mx-auto max-w-2xl">{sample}</div></div>
      </section>
      <LangSwitch lang={lang} onChange={setLang} />
      <section className="panel space-y-5 p-5 sm:p-6">
        <div><h2 className="text-2xl">{k.signer}</h2><p className="mt-1 text-muted-foreground">{k.signerHint}</p></div>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block"><span className={label}>{k.signerName}</span><input className="field" maxLength={60} value={signer.name} placeholder={c.eg.signerName} onChange={(e) => setSigner({ ...signer, name: e.target.value })} /></label>
          <TextL eg="signerRole" label={k.signerRole} lang={lang} max={80} value={signer.role} onChange={(role) => setSigner({ ...signer, role })} />
        </div>
        <SignaturePad value={signer.sign} onChange={(sign) => setSigner((s) => ({ ...s, sign }))} label={k.sign} hint={k.signHint} clear={k.signClear} />
      </section>
      <section>
        <h2 className="text-2xl">{k.programs}</h2><p className="mt-1 mb-4 text-muted-foreground">{k.programsHint}</p>
        <Flow className="space-y-4" onMove={move}>
          {list.map((p, i) => {
            const name = p.title[lang] || fill(k.item, { n: i + 1 });
            const free = certMetrics.filter((m) => !p.needs.some((n) => n.metric === m));
            return (
              <article key={keys[i] ?? i} className="panel p-5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <Seal tier={p.tier} />
                  <div className="min-w-40 flex-1"><h3 className="text-xl leading-tight">{name}</h3>{p.id in holders && <p className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground"><UsersRound aria-hidden="true" className="size-4" />{fill(k.holders, { n: holders[p.id] })}</p>}</div>
                  <Switch checked={p.on} onChange={(on) => set(i, { on })} label={k.on} />
                  <Move at={i} count={list.length} name={name} onMove={(by) => move(i, i + by)} onRemove={async () => { if (await ask({ title: fill(c.editor.removeAsk, { name }), body: k.removeBody, yes: c.editor.remove, danger: true })) { setKeys(drop(keys, i)); setList(drop(list, i)); } }} />
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <TextL eg="program" label={k.name} lang={lang} max={60} value={p.title} onChange={(title) => set(i, { title })} />
                  <div><p className={label}>{k.tier}</p><Segmented label={k.tier} value={p.tier} onChange={(tier) => set(i, { tier })} className="w-fit" options={certTiers.map((v) => ({ value: v, label: k.tiers[v] }))} /></div>
                  <div className="sm:col-span-2"><TextL eg="programAbout" label={k.about} lang={lang} max={200} value={p.about} onChange={(about) => set(i, { about })} /></div>
                </div>
                <h4 className="mt-5 text-lg">{k.needs}</h4>
                <ul className="mt-2 divide-y">
                  {p.needs.map((n, j) => (
                    <li key={n.metric} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                      <span className="min-w-44 flex-1 font-semibold">{t.cert.metrics[n.metric]}</span>
                      <input inputMode="numeric" required aria-label={`${k.needs}: ${t.cert.metrics[n.metric]}`} className="field w-20 text-center font-bold" value={n.goal || ""} placeholder={c.eg.goal.replace(/\D+/, "")} onChange={(e) => set(i, { needs: put(p.needs, j, { ...n, goal: Number(e.target.value.replace(/\D/g, "").slice(0, 4)) }) })} />
                      <span className="text-sm text-muted-foreground">{fill(k.needOf, { n: most[n.metric] })}</span>
                      <Act danger icon={Trash2} label={c.editor.remove} name={t.cert.metrics[n.metric]} onClick={() => set(i, { needs: drop(p.needs, j) })} />
                      {n.goal > most[n.metric] && <p className="flex basis-full items-center gap-2 font-medium text-points"><CircleAlert aria-hidden="true" className="size-5 shrink-0" />{k.tooMany}</p>}
                    </li>
                  ))}
                  {p.courses.map((slug, j) => { const course = courses.find((x) => x.value === slug)?.label ?? slug; return <li key={slug} className="flex items-center gap-3 py-2"><span className="flex-1 font-semibold">{fill(t.cert.finish, { name: course })}</span><Act danger icon={Trash2} label={c.editor.remove} name={course} onClick={() => set(i, { courses: drop(p.courses, j) })} /></li>; })}
                </ul>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {free.length > 0 && <Combo label={k.addNeed} value="" onChange={(v) => set(i, { needs: [...p.needs, { metric: v as CertMetric, goal: 1 }] })} options={free.map((m) => ({ value: m, label: t.cert.metrics[m], note: String(most[m]) }))} />}
                  <Combo label={k.addCourse} value="" onChange={(v) => set(i, { courses: [...p.courses, v] })} options={courses.filter((x) => !p.courses.includes(x.value))} />
                </div>
              </article>
            );
          })}
        </Flow>
        {list.length < 12 && <Button type="button" variant="outline" className="mt-4" onClick={() => { setKeys([...keys, Math.max(0, ...keys) + 1]); setList([...list, { id: "", on: true, tier: "silver", title: { id: "", en: "" }, about: { id: "", en: "" }, needs: [{ metric: "courses", goal: 1 }], courses: [] }]); }}><Plus aria-hidden="true" />{k.add}</Button>}
      </section>
      <div data-dock="" className="sticky bottom-16 z-20 flex rounded-lg border border-border-strong bg-surface p-3 shadow-lg lg:bottom-4"><Button size="lg" busy={pending}><Check aria-hidden="true" />{c.editor.save}</Button></div>
    </form>
  );
}
