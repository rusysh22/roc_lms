"use client";
import { Check, Copy, Dices, Plus, UserPlus, UserRound } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { fill } from "@/i18n/messages";
import { addLearner } from "@/server/cms-actions";
import { Segmented } from "../controls";
import { toast } from "../feedback";
import { Button } from "../ui";
import { useCms } from "./fields";

const label = "mb-1.5 block font-semibold";
const letters = "abcdefghjkmnpqrstuvwxyz23456789";
/** Three groups of four, easy to read out. Letters that look alike are left out. */
const random = () => {
  const pick = () => { for (;;) { const n = crypto.getRandomValues(new Uint8Array(1))[0]; if (n < 256 - (256 % letters.length)) return letters[n % letters.length]; } };
  return Array.from({ length: 3 }, () => Array.from({ length: 4 }, pick).join("")).join("-");
};
type Way = "invite" | "password";
type Access = "free" | "forever" | "until";
type Made = { id: string; name: string; email: string; link: string | null; sent: boolean; password: string };

export function LearnerForm({ today, mail }: { today: string; mail: boolean }) {
  const { c, locale } = useCms();
  const f = c.learners.form;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [way, setWay] = useState<Way>("invite");
  const [password, setPassword] = useState("");
  const [access, setAccess] = useState<Access>("free");
  const [until, setUntil] = useState("");
  const [note, setNote] = useState("");
  const [made, setMade] = useState<Made | null>(null);
  const [pending, start] = useTransition();

  if (made) {
    const rows: [string, string][] = [[f.email, made.email], made.link ? [f.link, made.link] : [f.password, made.password]];
    const copy = () => navigator.clipboard.writeText(rows.map(([k, v]) => `${k}: ${v}`).join("\n")).then(() => toast("success", f.copied), () => toast("error", c.editor.failed));
    return (
      <section aria-live="polite" className="panel anim-rise max-w-2xl space-y-5 p-5 sm:p-7">
        <h2 className="flex items-center gap-3 text-xl"><span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-on-soft text-on-text"><Check aria-hidden="true" className="size-5" /></span>{fill(f.made, { name: made.name })}</h2>
        {made.link && <p className="font-medium">{made.sent ? fill(f.sent, { email: made.email }) : f.unsent}</p>}
        <dl className="space-y-3 rounded-md bg-muted p-4">{rows.map(([k, v]) => <div key={k}><dt className="text-sm text-muted-foreground">{k}</dt><dd className="mono font-semibold break-all">{v}</dd></div>)}</dl>
        <p className="text-sm text-muted-foreground">{f.once}</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={copy}><Copy aria-hidden="true" />{f.copy}</Button>
          <Button asChild variant="outline"><Link href={`/${locale}/admin/learners/${made.id}`}><UserRound aria-hidden="true" />{f.open}</Link></Button>
          <Button type="button" variant="ghost" onClick={() => { setMade(null); setName(""); setEmail(""); setPassword(""); setNote(""); }}><Plus aria-hidden="true" />{f.more}</Button>
        </div>
      </section>
    );
  }
  return (
    <form className="panel max-w-2xl space-y-6 p-5 sm:p-7" onSubmit={(e) => {
      e.preventDefault();
      start(async () => {
        const r = await addLearner(locale, { name, email: email.trim(), note, password: way === "password" ? password : null, access, until: access === "until" ? until : "" }).catch(() => null);
        if (!r?.ok) return toast("error", (r && f.errors[r.code]) || c.editor.failed);
        setMade({ ...r.data, name: name.trim(), email: email.trim().toLowerCase(), password });
      });
    }}>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block"><span className={label}>{f.name}</span><input required minLength={2} maxLength={80} autoComplete="off" value={name} placeholder={c.eg.person} onChange={(e) => setName(e.target.value)} className="field" /></label>
        <label className="block"><span className={label}>{f.email}</span><input type="email" required maxLength={254} autoComplete="off" value={email} placeholder={c.eg.personEmail} onChange={(e) => setEmail(e.target.value)} className="field" /></label>
      </div>
      <div><p className={label}>{f.way}</p><Segmented label={f.way} value={way} onChange={setWay} options={(["invite", "password"] as const).map((v) => ({ value: v, label: f.ways[v] }))} />
        {way === "invite" ? <p className="mt-2 text-sm text-muted-foreground">{mail ? f.inviteHint : f.inviteNoMail}</p> : (
          <div className="anim-rise mt-4"><label htmlFor="new-password" className={label}>{f.password}</label><div className="flex gap-2"><input id="new-password" required minLength={10} maxLength={128} autoComplete="off" spellCheck={false} aria-describedby="new-password-hint" value={password} placeholder={c.eg.password} onChange={(e) => setPassword(e.target.value)} className="field mono min-w-0 flex-1" /><Button type="button" variant="outline" onClick={() => setPassword(random())}><Dices aria-hidden="true" />{f.random}</Button></div><p id="new-password-hint" className="mt-1 text-sm text-muted-foreground">{f.passwordHint}</p></div>
        )}
      </div>
      <div><p className={label}>{f.access}</p><Segmented label={f.access} value={access} onChange={setAccess} options={(["free", "forever", "until"] as const).map((v) => ({ value: v, label: f.accesses[v] }))} />
        {access === "until" && <label className="anim-rise mt-4 block sm:max-w-60"><span className={label}>{f.day}</span><input type="date" required min={today} value={until} onChange={(e) => setUntil(e.target.value)} className="field" /></label>}
      </div>
      <label className="block"><span className={label}>{c.orders.note}</span><textarea rows={3} maxLength={2000} value={note} placeholder={c.insight.noteEg} onChange={(e) => setNote(e.target.value)} className="field py-2.5 leading-6" /></label>
      <Button size="lg" busy={pending}><UserPlus aria-hidden="true" />{f.create}</Button>
    </form>
  );
}
