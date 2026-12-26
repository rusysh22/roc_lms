import type { Cover as Color } from "@/content/types";
import { cn } from "@/lib/cn";

/** Course cover: a solid worksheet with one formula in its selected cell. */
export function Cover({ color, text, className }: { color: Color; text: string; className?: string }) {
  return (
    <div data-color={color} aria-hidden="true" className={cn("cover flex aspect-[2/1] items-center justify-center overflow-hidden p-5", className)}>
      <span className="cell-active mono max-w-full truncate bg-[var(--cover)] px-3 py-1.5 text-lg font-bold sm:text-xl" style={{ "--cell": "currentColor", "--cell-gap": "var(--cover)" } as React.CSSProperties}>{text}</span>
    </div>
  );
}
