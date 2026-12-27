"use client";
import { BookOpen, ChevronDown, CircleHelp, Heading, Keyboard, LayoutDashboard, Lightbulb, Play, Plus, Table2, Type } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { charms, crestOf, tiers, type Crest } from "@/content/crests";
import { covers, topicIds, type Block, type Course, type Lesson, type Locale, type Module, type Question, type TopicId } from "@/content/types";
import { groupNames, shortcutGroups } from "@/content/shortcuts";
import { cms } from "@/i18n/cms";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import { labKinds, labReady, type LabKind } from "@/lib/lab";
import { deleteCourse, saveCourse } from "@/server/cms-actions";
import { Cover } from "../cover";
import { coursePath } from "../course-path";
import { Sheet } from "../sheet";
import { Combo, Segmented, Switch } from "../controls";
import { LabTool } from "../lab";
import { Medal } from "../medal";
import { ask } from "../feedback";
import { Flow, shift } from "../flow";
import { Tour } from "../tour";
import { Button } from "../ui";
import { drop, EditorBar, LangSwitch, Move, put, swap, TextL, useCms, type Status } from "./fields";

export type ExerciseOption = { id: string; title: string; topic: TopicId };
/** React needs stable keys while items move. The server drops them on save. */
type Keyed = { uid?: string };
let counter = 0;
const uid = <T extends object>(o: T): T & Keyed => ({ ...o, uid: `u${counter++}` });
const keyOf = (o: object) => (o as Keyed).uid;
const withKeys = (c: Course): Course => ({
  ...c, outcomes: c.outcomes.map(uid),
  modules: c.modules.map((m) => uid({ ...m, lessons: m.lessons.map((l) => uid(l.type === "read" ? { ...l, blocks: l.blocks.map(uid) } : l.type === "quiz" ? { ...l, questions: l.questions.map(uid) } : l)) as Lesson[] })),
});
const blank = () => ({ id: "", en: "" });
const youtube = (s: string) => /(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/.exec(s)?.[1] ?? (/^[\w-]{11}$/.test(s.trim()) ? s.trim() : "");
const add = "flex min-h-11 items-center gap-2 rounded-md border border-dashed border-border-strong px-3.5 font-semibold hover:border-foreground hover:bg-muted [&_svg]:size-4.5";

function VideoField({ block, onChange, lang }: { block: Extract<Block, { k: "video" }>; onChange: (b: Block) => void; lang: Locale }) {
  const { c } = useCms();
  const [link, setLink] = useState(block.youtubeId && `https://youtu.be/${block.youtubeId}`);
  return (
    <div className="space-y-4">
      <label className="block"><span className="mb-1.5 block font-semibold">{c.editor.youtube}</span>
        <input className="field" value={link} placeholder={c.eg.youtube} onChange={(e) => { setLink(e.target.value); onChange({ ...block, youtubeId: youtube(e.target.value) }); }} />
        {link && !block.youtubeId && <span className="mt-1 block text-sm font-semibold text-danger">{c.editor.youtubeBad}</span>}
      </label>
      <TextL eg="video" label={c.editor.videoTitle} lang={lang} max={160} value={block.title} onChange={(title) => onChange({ ...block, title })} />
    </div>
  );
}

const sample = "Kota|Produk|Omzet\nSolo|Teh|120\nSolo|Kopi|340\nKudus|Teh|210\nKudus|Kopi|90";
/** The owner solves the board once, and that becomes the answer. */
function LabField({ block: b, onChange, lang }: { block: Extract<Block, { k: "lab" }>; onChange: (b: Block) => void; lang: Locale }) {
  const { c } = useCms();
  const e = c.editor;
  const ready = labReady(b);
  return (
    <div className="space-y-4">
      <Combo className="max-w-80" label={e.labKind} value={b.lab} onChange={(lab) => onChange({ ...b, lab: lab as LabKind, goal: {} })} options={labKinds.map((k) => ({ value: k, label: e.labKinds[k] }))} />
      <TextL eg="labTask" label={e.labTask} lang={lang} max={400} rows={2} value={b.task} onChange={(task) => onChange({ ...b, task })} />
      <label className="block"><span className="mb-1.5 block font-semibold">{e.labData}</span><textarea rows={6} className="field mono py-2.5 text-sm leading-6" placeholder={sample} value={b.data} onChange={(ev) => onChange({ ...b, data: ev.target.value })} /></label>
      <div className="rounded-md border border-border-strong bg-surface p-4"><p className="mb-3 font-semibold">{e.labGoal}</p><LabTool key={b.lab} lab={b.lab} data={b.data} state={b.goal} onChange={(goal) => onChange({ ...b, goal })} /></div>
      <p className={cn("font-semibold", ready ? "text-on-text" : "text-danger")}>{ready ? e.labGood : e.labBad}</p>
    </div>
  );
}

function BlocksEditor({ blocks, onChange, lang }: { blocks: Block[]; onChange: (b: Block[]) => void; lang: Locale }) {
  const { c } = useCms();
  const names = c.editor.blocks;
  const kinds: [Block["k"], typeof Type, () => Block][] = [
    ["p", Type, () => ({ k: "p", text: blank() })], ["h", Heading, () => ({ k: "h", text: blank() })], ["tip", Lightbulb, () => ({ k: "tip", text: blank() })],
    ["sheet", Table2, () => ({ k: "sheet", cells: {}, caption: blank() })], ["video", Play, () => ({ k: "video", youtubeId: "", title: blank() })],
    ["lab", LayoutDashboard, () => ({ k: "lab", lab: "pivot", data: sample, task: blank(), goal: {} })], ["keys", Keyboard, () => ({ k: "keys", group: "formula" })],
  ];
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{c.editor.code}</p>
      <Flow className="space-y-4" onMove={(from, to) => onChange(shift(blocks, from, to))}>{blocks.map((b, i) => (
        <div key={keyOf(b)} className="rounded-md border border-border-strong p-4">
          <div className="mb-2 flex items-center justify-between"><p className="font-bold">{names[b.k]}</p><Move at={i} count={blocks.length} name={names[b.k]} onMove={(by) => onChange(swap(blocks, i, by))} onRemove={() => onChange(drop(blocks, i))} /></div>
          {b.k === "video" ? <VideoField block={b} lang={lang} onChange={(v) => onChange(put(blocks, i, v))} />
            : b.k === "sheet" ? (
              <div className="space-y-4">
                <Sheet cells={b.cells} formats={b.formats} minCols={8} minRows={10} onChange={(cells) => onChange(put(blocks, i, { ...b, cells }))} />
                <TextL eg="caption" label={c.editor.caption} lang={lang} max={400} value={b.caption} onChange={(caption) => onChange(put(blocks, i, { ...b, caption }))} />
              </div>
            ) : b.k === "lab" ? <LabField block={b} lang={lang} onChange={(v) => onChange(put(blocks, i, v))} />
            : b.k === "keys" ? <Combo className="max-w-80" label={c.editor.keysGroup} value={b.group} onChange={(group) => onChange(put(blocks, i, { ...b, group }))} options={shortcutGroups.map((g) => ({ value: g, label: groupNames[g].title[lang] }))} />
            : <TextL eg={b.k} label={names[b.k]} lang={lang} rows={b.k === "h" ? undefined : 3} max={3000} value={b.text} onChange={(text) => onChange(put(blocks, i, { ...b, text }))} />}
        </div>
      ))}</Flow>
      <div className="flex flex-wrap gap-2">{kinds.map(([k, Icon, make]) => <button key={k} type="button" className={add} onClick={() => onChange([...blocks, uid(make())])}><Icon aria-hidden="true" />{names[k]}</button>)}</div>
    </div>
  );
}

function QuizEditor({ questions, onChange, lang }: { questions: Question[]; onChange: (q: Question[]) => void; lang: Locale }) {
  const { c } = useCms();
  const e = c.editor;
  return (
    <div className="space-y-4">
      <Flow className="space-y-4" onMove={(from, to) => onChange(shift(questions, from, to))}>{questions.map((q, i) => {
        const set = (v: Partial<Question>) => onChange(put(questions, i, { ...q, ...v }));
        return (
          <div key={keyOf(q)} className="space-y-4 rounded-md border border-border-strong p-4">
            <div className="flex items-center justify-between"><p className="font-bold">{e.question} {i + 1}</p><Move at={i} count={questions.length} name={`${e.question} ${i + 1}`} onMove={(by) => onChange(swap(questions, i, by))} onRemove={() => onChange(drop(questions, i))} /></div>
            <TextL eg="question" label={e.question} lang={lang} max={400} value={q.q} onChange={(v) => set({ q: v })} />
            <div className="space-y-3">
              {q.options.map((o, n) => (
                <div key={n} className="flex items-end gap-3">
                  <label className="flex size-11 shrink-0 items-center justify-center" title={e.right}><input type="radio" name={`right-${keyOf(q)}`} checked={q.answer === n} onChange={() => set({ answer: n })} aria-label={`${e.right}: ${n + 1}`} className="size-5 accent-primary" /></label>
                  <div className="flex-1"><TextL eg="option" label={fill(e.option, { n: n + 1 }) + (q.answer === n ? ` (${e.right.toLowerCase()})` : "")} lang={lang} max={200} value={o} onChange={(v) => set({ options: put(q.options, n, v) })} /></div>
                </div>
              ))}
              {q.options.length < 6 && <button type="button" className={add} onClick={() => set({ options: [...q.options, blank()] })}><Plus aria-hidden="true" />{e.addOption}</button>}
            </div>
            <TextL eg="why" label={e.why} lang={lang} max={400} value={q.why} onChange={(v) => set({ why: v })} />
          </div>
        );
      })}</Flow>
      <button type="button" className={add} onClick={() => onChange([...questions, uid({ q: blank(), options: [blank(), blank(), blank()], answer: 0, why: blank() })])}><Plus aria-hidden="true" />{e.addQuestion}</button>
    </div>
  );
}

const icons = { read: BookOpen, quiz: CircleHelp, practice: Table2 };
function LessonEditor({ lesson, onChange, lang, exercises }: { lesson: Lesson; onChange: (l: Lesson) => void; lang: Locale; exercises: ExerciseOption[] }) {
  const { c, t, locale } = useCms();
  return (
    <div className="anim-rise space-y-5 border-t bg-surface-2 p-4 sm:p-5">
      <div className="grid gap-4 sm:grid-cols-[1fr_7rem]">
        <TextL eg="lesson" label={c.editor.lessonTitle} lang={lang} max={120} value={lesson.title} onChange={(title) => onChange({ ...lesson, title })} />
        <label className="block"><span className="mb-1.5 block font-semibold">{c.editor.minutes}</span><input type="number" placeholder={c.eg.minutes} min={1} max={240} className="field" value={lesson.minutes} onChange={(e) => onChange({ ...lesson, minutes: Math.min(240, Math.max(1, Math.round(Number(e.target.value)) || 1)) })} /></label>
      </div>
      {lesson.type === "read" && <BlocksEditor lang={lang} blocks={lesson.blocks} onChange={(blocks) => onChange({ ...lesson, blocks })} />}
      {lesson.type === "quiz" && <QuizEditor lang={lang} questions={lesson.questions} onChange={(questions) => onChange({ ...lesson, questions })} />}
      {lesson.type === "practice" && (
        <div className="flex flex-wrap items-end gap-3">
          <Combo className="min-w-60 flex-1" label={c.editor.exercise} value={lesson.exercise} options={topicIds.flatMap((topic) => exercises.filter((x) => x.topic === topic).map((x) => ({ value: x.id, label: x.title, group: t.topics[topic] })))} onChange={(id) => {
            const picked = exercises.find((x) => x.id === id);
            onChange({ ...lesson, exercise: id, title: lesson.title.id || !picked ? lesson.title : { id: picked.title, en: picked.title } });
          }} />
          <Button asChild variant="outline"><Link href={`/${locale}/admin/exercises${lesson.exercise && `/${lesson.exercise}`}`} target="_blank">{lesson.exercise ? c.list.edit : c.list.newExercise}</Link></Button>
        </div>
      )}
    </div>
  );
}

export function CourseEditor({ course: first, status, exercises }: { course: Course; status: Status; exercises: ExerciseOption[] }) {
  const { c, locale } = useCms();
  const e = c.editor;
  const [course, setCourse] = useState(() => withKeys(first));
  const [lang, setLang] = useState<Locale>("id");
  const [open, setOpen] = useState<string | undefined>();
  const set = (v: Partial<Course>) => setCourse((x) => ({ ...x, ...v }));
  const sure = (name: string) => ask({ title: fill(e.removeAsk, { name }), body: e.removePart, yes: e.remove, danger: true });
  const { modules } = course;
  const crest = course.badge ?? crestOf({ ...course, slug: first.slug, kind: first.kind });
  const setCrest = (v: Partial<Crest>) => set({ badge: { ...crest, ...v } });
  const setModule = (i: number, m: Module) => set({ modules: put(modules, i, m) });
  const make: [string, typeof Type, () => Lesson][] = [
    [e.types.read, BookOpen, () => ({ slug: "", type: "read", minutes: 4, title: blank(), blocks: [uid<Block>({ k: "p", text: blank() })] })],
    [e.types.video, Play, () => ({ slug: "", type: "read", minutes: 8, title: blank(), blocks: [uid<Block>({ k: "video", youtubeId: "", title: blank() })] })],
    [e.types.practice, Table2, () => ({ slug: "", type: "practice", minutes: 6, title: blank(), exercise: "" })],
    [e.types.quiz, CircleHelp, () => ({ slug: "", type: "quiz", minutes: 3, title: blank(), questions: [uid({ q: blank(), options: [blank(), blank(), blank()], answer: 0, why: blank() })] })],
  ];
  return (
    <>
      <EditorBar
        title={course.title.id || e.title} back={`/${locale}/admin/${first.kind === "case" ? "cases" : "courses"}`} preview={coursePath(locale, first)} status={status} value={course}
        save={(v, s) => saveCourse(first.slug, v, s)} remove={() => deleteCourse(first.slug)}
        // New lessons receive their permanent address on the first save.
        onSaved={(saved, sent) => {
          const slugs = new Map(sent.modules.flatMap((m, i) => m.lessons.map((l, n) => [keyOf(l), saved.modules[i].lessons[n].slug])));
          const merge = (c: Course) => ({ ...c, modules: c.modules.map((m) => ({ ...m, lessons: m.lessons.map((l) => ({ ...l, slug: l.slug || (slugs.get(keyOf(l)) ?? "") })) })) });
          const merged = merge(sent);
          setCourse((now) => (now === sent ? merged : merge(now)));
          return merged;
        }}
      />
      <Tour name="editor" />
      <div className="wrap space-y-10 pt-6">
        <LangSwitch lang={lang} onChange={setLang} />
        <section data-tour="info" className="panel grid gap-6 p-5 sm:p-6 lg:grid-cols-[1fr_20rem]">
          <div className="space-y-5">
            <h2 className="text-2xl">{e.info}</h2>
            <TextL eg={first.kind === "case" ? "case" : "title"} label={e.title} lang={lang} max={90} value={course.title} onChange={(title) => set({ title })} />
            <TextL eg="summary" label={e.summary} lang={lang} max={240} value={course.summary} onChange={(summary) => set({ summary })} />
            <fieldset><legend className="mb-1.5 font-semibold">{e.outcomes}</legend>
              <div className="space-y-2">
                <Flow className="space-y-2" onMove={(from, to) => set({ outcomes: shift(course.outcomes, from, to) })}>{course.outcomes.map((o, i) => (
                  <div key={keyOf(o)} className="flex items-center gap-2">
                    <input className="field" aria-label={`${e.outcomes} ${i + 1}`} maxLength={140} value={o[lang]} placeholder={(lang === "en" && o.id) || cms[lang].eg.outcome} onChange={(ev) => set({ outcomes: put(course.outcomes, i, lang === "id" && o.id === o.en ? { ...o, id: ev.target.value, en: ev.target.value } : { ...o, [lang]: ev.target.value }) })} />
                    <Move at={i} count={course.outcomes.length} name={o.id} onMove={(by) => set({ outcomes: swap(course.outcomes, i, by) })} onRemove={() => set({ outcomes: drop(course.outcomes, i) })} />
                  </div>
                ))}</Flow>
                {course.outcomes.length < 8 && <button type="button" className={add} onClick={() => set({ outcomes: [...course.outcomes, uid(blank())] })}><Plus aria-hidden="true" />{e.addOutcome}</button>}
              </div>
            </fieldset>
          </div>
          <div className="space-y-5">
            <Cover color={course.color} text={course.cover || "="} className="rounded-lg" />
            <fieldset><legend className="mb-1.5 font-semibold">{e.color}</legend>
              <div className="flex flex-wrap gap-2">{covers.map((k) => <label key={k} className="cursor-pointer"><input type="radio" name="color" value={k} checked={course.color === k} onChange={() => set({ color: k })} aria-label={k} className="peer sr-only" /><span data-color={k} className="cover block size-11 rounded-md outline-offset-2 peer-checked:outline-3 peer-checked:outline-foreground peer-focus-visible:outline-3 peer-focus-visible:outline-primary" /></label>)}</div>
            </fieldset>
            <label className="block"><span className="mb-1.5 block font-semibold">{e.cover}</span><input className="field mono" placeholder={c.eg.cover} maxLength={24} value={course.cover} onChange={(ev) => set({ cover: ev.target.value })} /></label>
          </div>
        </section>

        <section className="panel grid items-center gap-6 p-5 sm:grid-cols-[13rem_1fr] sm:p-6">
          <div data-tier={crest.tier} className="medal-stand flex justify-center rounded-lg p-5"><Medal crest={crest} className="w-36" /></div>
          <div className="min-w-0 space-y-4">
            <div><h2 className="text-2xl">{e.badge}</h2><p className="mt-1 text-muted-foreground">{e.badgeHint}</p></div>
            <div><p className="mb-1.5 font-semibold">{e.tier}</p><Segmented label={e.tier} value={crest.tier} onChange={(tier) => setCrest({ tier })} options={tiers.map((k) => ({ value: k, label: e.tiers[k] }))} className="w-fit" /></div>
            <Combo className="max-w-72" label={e.charm} value={crest.charm} onChange={(charm) => setCrest({ charm: charm as Crest["charm"] })} options={charms.map((k) => ({ value: k, label: e.charms[k] }))} />
            <TextL eg="badge" label={e.badgeName} lang={lang} max={40} value={crest.name} onChange={(name) => setCrest({ name })} />
          </div>
        </section>

        <section>
          <h2 data-tour="contents" className="w-fit text-2xl">{e.contents}</h2>
          <Flow as="ol" className="mt-4 space-y-5" onMove={(from, to) => set({ modules: shift(modules, from, to) })}>
            {modules.map((m, i) => (
              <li key={keyOf(m)} className="panel overflow-hidden">
                <div className="flex flex-wrap items-end gap-x-4 gap-y-3 border-b border-border-strong p-4 sm:p-5">
                  <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-foreground text-lg font-bold text-background">{i + 1}</span>
                  <div className="min-w-48 flex-1"><TextL eg="group" label={`${e.group} ${i + 1}`} lang={lang} max={90} value={m.title} onChange={(title) => setModule(i, { ...m, title })} /></div>
                  <Switch checked={Boolean(m.free)} onChange={(free) => setModule(i, { ...m, free })} label={e.free} />
                  <Move at={i} count={modules.length} name={m.title.id} onMove={(by) => set({ modules: swap(modules, i, by) })} onRemove={async () => { if (!m.lessons.length || (await sure(m.title.id))) setCourse((x) => ({ ...x, modules: x.modules.filter((y) => keyOf(y) !== keyOf(m)) })); }} />
                </div>
                {!m.lessons.length && <p className="px-5 pt-4 text-muted-foreground">{e.noLessons}</p>}
                <Flow as="ol" className="divide-y" onMove={(from, to) => setModule(i, { ...m, lessons: shift(m.lessons, from, to) })}>
                  {m.lessons.map((l, n) => {
                    const Icon = l.type === "read" && l.blocks[0]?.k === "video" ? Play : icons[l.type];
                    const key = keyOf(l);
                    const name = l.title.id || c.editor.types[l.type];
                    return (
                      <li key={key}>
                        <div className="flex items-center gap-2 px-3 py-1.5 sm:px-5">
                          <button type="button" aria-expanded={open === key} onClick={() => setOpen(open === key ? undefined : key)} className="flex min-h-12 min-w-0 flex-1 items-center gap-3 text-left font-semibold hover:text-primary-text"><Icon aria-hidden="true" className="size-5 shrink-0" /><span className="truncate">{name}</span><ChevronDown aria-hidden="true" className={cn("ml-auto size-5 shrink-0 transition-transform", open === key && "rotate-180")} /></button>
                          <Move at={n} count={m.lessons.length} name={name} onMove={(by) => setModule(i, { ...m, lessons: swap(m.lessons, n, by) })} onRemove={async () => { if (await sure(name)) setCourse((x) => ({ ...x, modules: x.modules.map((y) => ({ ...y, lessons: y.lessons.filter((z) => keyOf(z) !== key) })) })); }} />
                        </div>
                        {open === key && <LessonEditor lesson={l} lang={lang} exercises={exercises} onChange={(v) => setModule(i, { ...m, lessons: put(m.lessons, n, v) })} />}
                      </li>
                    );
                  })}
                </Flow>
                <div className="flex flex-wrap items-center gap-2 border-t p-4 sm:px-5"><span className="mr-2 text-sm font-semibold text-muted-foreground">{e.addLesson}</span>{make.map(([label, Icon, build]) => <button key={label} type="button" className={add} onClick={() => { const l = uid(build()); setModule(i, { ...m, lessons: [...m.lessons, l] }); setOpen(l.uid); }}><Icon aria-hidden="true" />{label}</button>)}</div>
              </li>
            ))}
          </Flow>
          <Button type="button" variant="outline" className="mt-5" onClick={() => set({ modules: [...modules, uid<Module>({ title: blank(), lessons: [] })] })}><Plus aria-hidden="true" />{e.addGroup}</Button>
        </section>
      </div>
    </>
  );
}
