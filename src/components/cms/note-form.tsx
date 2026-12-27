"use client";
import { useState, useTransition } from "react";
import { saveNote } from "@/server/cms-actions";
import { toast } from "../feedback";
import { Button } from "../ui";
import { useCms } from "./fields";

export function NoteForm({ id, note, save = saveNote }: { id: string; note: string; save?: (id: string, note: string) => Promise<void> }) {
  const { c } = useCms();
  const [text, setText] = useState(note);
  const [pending, start] = useTransition();
  return (
    <form className="panel p-5" onSubmit={(e) => { e.preventDefault(); start(async () => { const ok = await save(id, text).then(() => true, () => false); toast(ok ? "success" : "error", ok ? c.editor.saved : c.editor.failed); }); }}>
      <label className="block"><span className="text-lg font-bold">{c.insight.note}</span><span className="mb-3 block text-sm text-muted-foreground">{c.insight.noteHint}</span><textarea rows={4} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder={c.insight.noteEg} className="field py-2.5 leading-6" /></label>
      <Button variant="outline" busy={pending} disabled={text.trim() === note} className="mt-3">{c.insight.saveNote}</Button>
    </form>
  );
}
