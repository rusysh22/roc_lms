"use client";
import { Check, FilePlus2, Mail, Search, UserRound, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { fill } from "@/i18n/messages";
import { periods, type Period } from "@/lib/billing";
import { methods, type Method } from "@/lib/invoice";
import { rupiah } from "@/lib/pricing";
import { addOrder, decideOrder, findLearners, resendInvoice, type Found } from "@/server/cms-actions";
import { Combo, Segmented, Switch } from "../controls";
import { Modal, toast } from "../feedback";
import { Button } from "../ui";
import { useCms } from "./fields";

const label = "mb-1.5 block font-semibold";
function Payment({ method, day, today, onMethod, onDay }: { method: Method; day: string; today: string; onMethod: (m: Method) => void; onDay: (d: string) => void }) {
  const { c, t } = useCms();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Combo label={c.orders.method} value={method} onChange={(v) => onMethod(v as Method)} options={methods.map((m) => ({ value: m, label: t.invoice.methods[m] }))} />
      <label className="block"><span className={label}>{c.orders.day}</span><input type="date" required max={today} value={day} onChange={(e) => onDay(e.target.value)} className="field" /></label>
    </div>
  );
}

/** Accept or reject one waiting order. */
export function Decide({ id, name, amount, today }: { id: string; name: string; amount: number; today: string }) {
  const { c } = useCms();
  const o = c.orders;
  const [open, setOpen] = useState<"yes" | "no" | null>(null);
  const [method, setMethod] = useState<Method>("transfer");
  const [day, setDay] = useState(today);
  const [reason, setReason] = useState("");
  const [mail, setMail] = useState(true);
  const [pending, start] = useTransition();
  const yes = open === "yes";
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const done = await decideOrder(id, yes ? { paid: true, method, day, mail } : { paid: false, reason, mail }).catch(() => null);
      if (done === null) return toast("error", c.editor.failed);
      setOpen(null);
      toast(done ? "success" : "warning", done ? fill(yes ? o.accepted : o.refused, { code: id }) : o.late);
    });
  };
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setOpen("yes")}><Check aria-hidden="true" />{o.accept}</Button>
        <Button variant="danger" onClick={() => setOpen("no")}><X aria-hidden="true" />{o.refuse}</Button>
      </div>
      {open && (
        <Modal label={yes ? o.accept : o.refuse} onClose={() => !pending && setOpen(null)}>
          <form onSubmit={send} className="space-y-5">
            <div className="pr-10"><h2 className="text-2xl">{yes ? o.accept : o.refuse}</h2><p className="mt-1">{yes ? fill(o.acceptBody, { name }) : o.refuseBody}</p></div>
            {yes ? <><p className="rounded-md bg-on-soft p-4 text-2xl font-bold text-on-text tabular-nums">{rupiah(amount)}</p><Payment method={method} day={day} today={today} onMethod={setMethod} onDay={setDay} /></>
              : <label className="block"><span className={label}>{o.reason}</span><textarea data-focus="" rows={3} maxLength={300} value={reason} placeholder={c.eg.reason} onChange={(e) => setReason(e.target.value)} className="field py-2.5 leading-6" /></label>}
            <Switch checked={mail} onChange={setMail} label={o.mail} />
            <Button size="lg" variant={yes ? "primary" : "destroy"} busy={pending} className="w-full">{yes ? <Check aria-hidden="true" /> : <X aria-hidden="true" />}{yes ? o.accept : o.refuse}</Button>
          </form>
        </Modal>
      )}
    </>
  );
}

export function Resend({ id, email }: { id: string; email: string }) {
  const { c } = useCms();
  const [pending, start] = useTransition();
  return <Button variant="outline" busy={pending} onClick={() => start(async () => { const sent = await resendInvoice(id).catch(() => null); toast(sent ? "success" : sent === null ? "error" : "warning", sent ? fill(c.orders.resent, { email }) : sent === null ? c.editor.failed : c.orders.notSent); })}><Mail aria-hidden="true" />{c.orders.resend}</Button>;
}

function Picker({ value, onChange }: { value: Found | null; onChange: (v: Found | null) => void }) {
  const { c } = useCms();
  const o = c.orders;
  const [q, setQ] = useState("");
  const [found, setFound] = useState<Found[] | null>(null);
  useEffect(() => {
    const text = q.trim();
    let live = true;
    const timer = setTimeout(async () => { const list = text ? await findLearners(text).catch(() => []) : null; if (live) setFound(list); }, 250);
    return () => { live = false; clearTimeout(timer); };
  }, [q]);
  if (value) return (
    <div><span className={label}>{o.who}</span><div className="flex items-center gap-3 rounded-md border-2 border-primary bg-primary-soft p-3"><UserRound aria-hidden="true" className="size-5 shrink-0 text-primary-text" /><p className="min-w-0 flex-1"><b className="block break-words">{value.name}</b><span className="block text-sm break-all">{value.email}</span></p><Button type="button" variant="outline" onClick={() => { onChange(null); setQ(""); setFound(null); }}>{o.change}</Button></div></div>
  );
  return (
    <div>
      <label className="relative block"><span className={label}>{o.who}</span><Search aria-hidden="true" className="absolute bottom-3 left-3 size-5" /><input type="search" autoComplete="off" maxLength={100} value={q} placeholder={o.findEg} aria-description={o.find} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (found?.length === 1) onChange(found[0]); } }} className="field pl-10" /></label>
      <div aria-live="polite">{found && (found.length ? <ul className="anim-rise mt-2 divide-y overflow-hidden rounded-md border border-border-strong">{found.map((u) => <li key={u.id}><button type="button" onClick={() => onChange(u)} className="block min-h-12 w-full px-3 py-2 text-left hover:bg-muted"><b className="block break-words">{u.name}</b><span className="block text-sm break-all text-muted-foreground">{u.email}</span></button></li>)}</ul> : <p className="mt-2 font-medium">{o.nobody}</p>)}</div>
    </div>
  );
}

export function OrderForm({ price, period: first, today, learner }: { price: number; period: Period; today: string; learner: Found | null }) {
  const { c, locale } = useCms();
  const o = c.orders;
  const router = useRouter();
  const [who, setWho] = useState(learner);
  const [amount, setAmount] = useState(String(price));
  const [period, setPeriod] = useState(first);
  const [paid, setPaid] = useState(false);
  const [method, setMethod] = useState<Method>("transfer");
  const [day, setDay] = useState(today);
  const [note, setNote] = useState("");
  const [mail, setMail] = useState(true);
  const [pending, start] = useTransition();
  const why = (r: { code: string; where?: string }) => fill(o.errors[r.code] ?? c.editor.failed, { where: r.where ?? "" });
  return (
    <form className="panel max-w-2xl space-y-6 p-5 sm:p-7" onSubmit={(e) => {
      e.preventDefault();
      if (!who) return toast("error", o.errors.buyer);
      start(async () => {
        const r = await addOrder(locale, { userId: who.id, amount: Number(amount), period, note, mail, payment: paid ? { method, day } : null }).catch(() => null);
        if (!r?.ok) return toast("error", r ? why(r) : c.editor.failed);
        toast("success", fill(o.created, { code: r.data }));
        router.push(`/${locale}/admin/orders/${r.data}`);
      });
    }}>
      <Picker value={who} onChange={setWho} />
      <label className="block"><span className={label}>{o.amountLabel}</span><input inputMode="numeric" required value={amount} placeholder={c.eg.price} onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").slice(0, 9))} className="field text-lg font-bold" /><span className="mt-1 block text-sm text-muted-foreground">{amount && Number(amount) > 0 ? rupiah(Number(amount)) : o.free}</span></label>
      <div><p className={label}>{o.period}</p><Segmented label={o.period} value={period} onChange={setPeriod} options={periods.map((p) => ({ value: p, label: c.pay.periods[p] }))} /></div>
      <div><p className={label}>{o.state}</p><Segmented label={o.state} value={paid ? "paid" : "waiting"} onChange={(v) => setPaid(v === "paid")} options={(["waiting", "paid"] as const).map((v) => ({ value: v, label: o.states[v] }))} /></div>
      {paid && <div className="anim-rise"><Payment method={method} day={day} today={today} onMethod={setMethod} onDay={setDay} /></div>}
      <label className="block"><span className={label}>{o.note}</span><textarea rows={3} maxLength={2000} value={note} placeholder={c.eg.orderNote} onChange={(e) => setNote(e.target.value)} className="field py-2.5 leading-6" /></label>
      <div><Switch checked={mail} onChange={setMail} label={o.mail} /></div>
      <Button size="lg" busy={pending}><FilePlus2 aria-hidden="true" />{o.create}</Button>
    </form>
  );
}
