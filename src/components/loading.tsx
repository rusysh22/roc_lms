"use client";
import { useLocale } from "./locale";
import { mascot, Ninja } from "./ninja";
import { useViewer } from "./viewer";

/** Shown while a page is on its way: the ninja above a row of cells being filled. */
export default function Loading() {
  const { t } = useLocale();
  return (
    <div role="status" className="anim-late flex min-h-[60dvh] flex-1 flex-col items-center justify-center gap-5">
      <Ninja look={useViewer() ?? mascot} alive className="size-24" />
      <span aria-hidden="true" className="flex gap-1.5">{[0, 1, 2, 3, 4].map((i) => <span key={i} className="cell-wait h-5 w-10 border-2 border-primary" style={{ animationDelay: `${i * 130}ms` }} />)}</span>
      <p className="font-semibold">{t.ui.loading}</p>
    </div>
  );
}
