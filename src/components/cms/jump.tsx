"use client";
import { useRouter } from "next/navigation";
import { Combo } from "../controls";

/** A dropdown whose choices are addresses, for filters with too many choices to sit in a row. */
export function Jump({ label, value, options }: { label: string; value: string; options: { value: string; label: string; href: string }[] }) {
  const router = useRouter();
  return <Combo hideLabel label={label} value={value} options={options} onChange={(v) => router.replace(options.find((o) => o.value === v)!.href, { scroll: false })} />;
}
