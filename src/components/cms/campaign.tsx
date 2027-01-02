"use client";
import { Copy } from "lucide-react";
import { useState } from "react";
import { campaignLink, channelName, channels, slug } from "@/lib/traffic";
import { Combo } from "../controls";
import { toast } from "../feedback";
import { Button } from "../ui";
import { useCms } from "./fields";

const goals = ["/", "/pricing", "/practice", "/courses", "/content", "/sign-up"];
const places = channels.filter((c) => c !== "direct" && c !== "bing");
/** Makes the link an owner puts in an ad or a bio, so nobody has to know how such links are written. */
export function CampaignMaker({ base }: { base: string }) {
  const { c, locale } = useCms();
  const w = c.analytics.web;
  const [goal, setGoal] = useState("/"), [source, setSource] = useState<string>("instagram"), [medium, setMedium] = useState("post"), [name, setName] = useState("");
  const link = slug(name) ? campaignLink(base, `/${locale}${goal === "/" ? "" : goal}`, { source, medium, campaign: name }) : "";
  const copy = async () => {
    if (!link) return toast("error", w.needName);
    await navigator.clipboard.writeText(link).then(() => toast("success", w.copied), () => toast("error", c.editor.failed));
  };
  return (
    <section className="panel p-5">
      <h2 className="text-lg">{w.link}</h2>
      <p className="text-sm text-muted-foreground">{w.linkHint}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Combo label={w.goal} value={goal} onChange={setGoal} options={goals.map((g) => ({ value: g, label: w.pageNames[g] }))} />
        <Combo label={w.place} value={source} onChange={setSource} options={places.map((p) => ({ value: p, label: channelName(p, w.names) }))} />
        <Combo label={w.kind} value={medium} onChange={setMedium} options={Object.entries(w.kinds).map(([value, label]) => ({ value, label }))} />
        <label className="block"><span className="mb-1.5 block font-semibold">{w.name}</span><input value={name} maxLength={60} placeholder={c.eg.campaign} onChange={(e) => setName(e.target.value)} className="field" /></label>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <output className="mono min-h-11 min-w-0 flex-1 basis-72 rounded-md bg-muted px-3 py-2.5 text-sm break-all">{link || w.needName}</output>
        <Button type="button" onClick={copy}><Copy aria-hidden="true" />{w.copy}</Button>
      </div>
    </section>
  );
}
