"use client";
import { Check, Plus, Tags } from "lucide-react";
import { useState, useTransition } from "react";
import type { Category, Locale } from "@/content/types";
import { fill } from "@/i18n/messages";
import { saveCategories } from "@/server/cms-actions";
import { Modal, toast } from "../feedback";
import { Flow, shift } from "../flow";
import { ScrollBox } from "../pager";
import { Button } from "../ui";
import { drop, LangSwitch, Move, put, TextL, useCms, useProblem } from "./fields";

/** The owner names the categories. One that is in use stays until its content has moved. */
export function Categories({ value, used, onSaved }: { value: Category[]; used: Record<string, number>; onSaved?: (list: Category[]) => void }) {
  const { c } = useCms();
  const k = c.talks;
  const problem = useProblem();
  const [open, setOpen] = useState(false);
  const [list, setList] = useState(value);
  const [keys, setKeys] = useState(() => value.map((_, i) => i));
  const [lang, setLang] = useState<Locale>("id");
  const [pending, start] = useTransition();
  const show = () => { setList(value); setKeys(value.map((_, i) => i)); setOpen(true); };
  const move = (from: number, to: number) => { setKeys(shift(keys, from, to)); setList(shift(list, from, to)); };
  const remove = (i: number) => {
    const n = used[list[i].id] ?? 0;
    if (n) return toast("error", fill(k.categoryUsed, { n }));
    setKeys(drop(keys, i)); setList(drop(list, i));
  };
  return (
    <>
      <Button type="button" variant="outline" onClick={show}><Tags aria-hidden="true" />{k.categories}</Button>
      {open && (
        <Modal label={k.categories} onClose={() => setOpen(false)} className="max-w-xl">
          <h2 className="pr-10 text-2xl">{k.categories}</h2>
          <p className="mt-1 mb-4 text-muted-foreground">{k.categoriesHint}</p>
          <form className="space-y-4" onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await saveCategories(list).catch(() => null);
              if (!r?.ok) return problem(r);
              onSaved?.(r.data);
              toast("success", c.editor.saved);
              setOpen(false);
            });
          }}>
            <LangSwitch lang={lang} onChange={setLang} />
            <ScrollBox className="max-h-[45dvh]!">
              <Flow className="space-y-3 pr-2" onMove={move}>
                {list.map((x, i) => {
                  const name = x.name[lang] || fill(k.categoryItem, { n: i + 1 });
                  return <div key={keys[i] ?? i} className="flex items-end gap-2"><div className="min-w-0 flex-1"><TextL eg="category" label={fill(k.categoryItem, { n: i + 1 })} lang={lang} max={40} value={x.name} onChange={(v) => setList(put(list, i, { ...x, name: v }))} /></div><Move at={i} count={list.length} name={name} onMove={(by) => move(i, i + by)} onRemove={list.length > 1 ? () => remove(i) : undefined} /></div>;
                })}
              </Flow>
            </ScrollBox>
            <div className="flex flex-wrap justify-between gap-3">
              <Button type="button" variant="outline" disabled={list.length >= 30} onClick={() => { setKeys([...keys, Math.max(0, ...keys) + 1]); setList([...list, { id: "", name: { id: "", en: "" } }]); }}><Plus aria-hidden="true" />{k.categoryAdd}</Button>
              <Button busy={pending}><Check aria-hidden="true" />{c.editor.save}</Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
