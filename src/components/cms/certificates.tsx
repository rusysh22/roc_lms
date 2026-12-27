"use client";
import { Ban, Check, CircleCheck, ExternalLink, FileDown, PencilLine, RotateCcw, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import type { CertTier } from "@/content/certificates";
import { fill } from "@/i18n/messages";
import { certQuery, certSizes, certTypes, nextCertSort, type CertFilters } from "@/lib/cert-filters";
import { cn } from "@/lib/cn";
import { renameCertificate, setCertificate } from "@/server/cms-actions";
import { Seal } from "../certificate";
import { Segmented } from "../controls";
import { ask, Modal, toast } from "../feedback";
import { ScrollBox } from "../pager";
import { Badge, Button } from "../ui";
import { Act, useCms } from "./fields";
import { SortHead, TablePager } from "./table";

export type CertRow = { code: string; no: string; name: string; email: string; title: string; tier: CertTier; issued: string; on: boolean };

export function Certificates({ rows, counts, total, pages, filters: f }: { rows: CertRow[]; counts: Record<CertFilters["type"], number>; total: number; pages: number; filters: CertFilters }) {
  const { c, t, locale } = useCms();
  const k = c.certs;
  const router = useRouter();
  const [loading, load] = useTransition();
  const [query, setQuery] = useState(f.q);
  const [edit, setEdit] = useState<CertRow | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const go = (next: Partial<CertFilters>) => {
    clearTimeout(timer.current);
    load(() => router.replace(`/${locale}/admin/certificates${certQuery({ ...f, q: query.trim(), page: 1, ...next })}`, { scroll: false }));
  };
  const num = (n: number) => n.toLocaleString(locale === "id" ? "id-ID" : "en-GB");
  const sort = (key: CertFilters["sort"]) => ({ dir: f.sort === key ? f.dir : null, onClick: () => go(nextCertSort(f, key)) });
  const turn = async (r: CertRow) => {
    if (r.on && !(await ask({ title: fill(k.revokeAsk, { name: r.name }), body: k.revokeBody, yes: k.revoke, danger: true }))) return;
    load(async () => {
      const ok = await setCertificate(r.code, !r.on).then(() => true, () => false);
      toast(ok ? "success" : "error", ok ? (r.on ? k.gone : k.restored) : c.editor.failed);
    });
  };
  return (
    <>
      <section className="panel grid items-center gap-3 p-3 md:grid-cols-[1fr_auto]">
        <label className="relative block"><span className="sr-only">{k.search}</span><Search aria-hidden="true" className="absolute top-3 left-3 size-5" /><input type="search" value={query} maxLength={100} placeholder={c.eg.certSearch} className="field pl-10" onKeyDown={(e) => e.key === "Enter" && go({})}
          onChange={(e) => { const q = e.target.value; setQuery(q); clearTimeout(timer.current); timer.current = setTimeout(() => go({ q: q.trim() }), 350); }} /></label>
        <Segmented label={k.type} value={f.type} onChange={(type) => go({ type })} options={certTypes.map((v) => ({ value: v, label: <>{k.types[v]}<span className="rounded-sm bg-current/12 px-1.5 text-sm tabular-nums">{num(counts[v])}</span></> }))} />
      </section>
      <p aria-live="polite" className="mt-5 mb-3 font-bold">{total ? fill(k.showing, { from: num((f.page - 1) * f.size + 1), to: num((f.page - 1) * f.size + rows.length), total: num(total) }) : f.q ? k.none : k.empty}</p>
      {rows.length > 0 && (
        <ScrollBox aria-busy={loading} className={cn("panel transition-opacity", loading && "opacity-60")}>
          <table className="w-full text-left max-lg:block">
            <thead className="sticky top-0 z-10 bg-surface-2 shadow-[0_1px_0_var(--border-strong)] max-lg:hidden">
              <tr>
                <th scope="col" className="px-4 font-bold text-muted-foreground">{k.columns.title}</th>
                <SortHead label={k.columns.holder} {...sort("holder")} />
                <SortHead label={k.columns.date} className="w-34" {...sort("issued")} />
                <th scope="col" className="w-32 px-3 font-bold text-muted-foreground">{k.columns.state}</th>
                <th scope="col" className="w-52"><span className="sr-only">{k.manage}</span></th>
              </tr>
            </thead>
            <tbody className="divide-y max-lg:block">
              {rows.map((r) => (
                <tr key={r.code} className="hover:bg-surface-2 max-lg:grid max-lg:grid-cols-[minmax(0,1fr)_auto] max-lg:gap-x-3 max-lg:gap-y-2 max-lg:p-4">
                  <td className="lg:px-4 lg:py-3"><span className="flex items-center gap-3"><Seal tier={r.tier} className={cn("size-10", !r.on && "opacity-40 grayscale")} /><span className="min-w-0"><span className="block leading-snug font-bold">{r.title}</span><span className="mono block text-sm text-muted-foreground">{r.no}</span></span></span></td>
                  <td className="min-w-0 max-lg:col-start-1 lg:px-3"><span className="block font-bold break-words">{r.name}</span><span className="block text-sm wrap-anywhere text-muted-foreground">{r.email}</span></td>
                  <td className="font-medium max-lg:col-start-1 max-lg:text-sm lg:px-3">{r.issued}</td>
                  <td className="max-lg:col-start-2 max-lg:row-start-1 lg:px-3"><Badge tone={r.on ? "ok" : "off"} icon={r.on ? CircleCheck : Ban}>{r.on ? k.active : k.revoked}</Badge></td>
                  <td className="max-lg:col-span-2 lg:pr-3"><span className="flex justify-end">
                    <Act icon={ExternalLink} label={k.open} name={r.no} href={`/${locale}/certificate/${r.code}`} />
                    <Act icon={FileDown} label={t.cert.download} name={r.no} href={`/api/certificates/${r.code}?locale=${locale}`} />
                    <Act icon={PencilLine} label={k.rename} name={r.no} onClick={() => setEdit(r)} />
                    <Act icon={r.on ? Ban : RotateCcw} danger={r.on} label={r.on ? k.revoke : k.restore} name={r.no} onClick={() => turn(r)} />
                  </span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollBox>
      )}
      {total > certSizes[0] && <TablePager page={f.page} pages={pages} size={f.size} sizes={certSizes} onPage={(page) => go({ page })} onSize={(size) => go({ size })} />}
      {edit && (
        <Modal label={k.rename} onClose={() => setEdit(null)}>
          <form action={(form) => load(async () => {
            const ok = await renameCertificate(edit.code, String(form.get("name"))).then(() => true, () => false);
            toast(ok ? "success" : "error", ok ? k.renamed : c.editor.failed);
            if (ok) setEdit(null);
          })}>
            <h2 className="pr-12 text-2xl">{k.rename}</h2>
            <p className="mt-1 text-muted-foreground">{k.renameHint}</p>
            <input data-focus="" name="name" required minLength={2} maxLength={80} defaultValue={edit.name} placeholder={c.eg.person} aria-label={k.rename} className="field mt-4" />
            <Button size="lg" busy={loading} className="mt-5 w-full"><Check aria-hidden="true" />{c.editor.save}</Button>
          </form>
        </Modal>
      )}
    </>
  );
}
