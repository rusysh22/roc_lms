"use client";
import { Check, X } from "lucide-react";
import { useTransition } from "react";
import { fill } from "@/i18n/messages";
import { decideOrder } from "@/server/actions";
import { ask, toast } from "./feedback";
import { useLocale } from "./locale";
import { Button } from "./ui";

export function OrderActions({ id, name }: { id: string; name: string }) {
  const { t } = useLocale();
  const a = t.admin;
  const [pending, start] = useTransition();
  const decide = async (yes: boolean) => {
    if (!(await ask({ title: fill(yes ? a.approveAsk : a.rejectAsk, { code: id }), body: name, yes: yes ? a.approve : a.reject, danger: !yes }))) return;
    start(async () => {
      const ok = await decideOrder(id, yes).then(() => true, () => false);
      toast(ok ? "success" : "error", ok ? fill(yes ? a.approved : a.rejected, { name }) : t.practice.failed);
    });
  };
  return (
    <div className="flex gap-2">
      <Button busy={pending} onClick={() => decide(true)}><Check aria-hidden="true" />{a.approve}</Button>
      <Button variant="danger" disabled={pending} onClick={() => decide(false)}><X aria-hidden="true" />{a.reject}</Button>
    </div>
  );
}
