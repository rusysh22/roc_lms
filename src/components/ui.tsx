import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

const button = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md font-semibold transition-[background-color,border-color,transform] select-none active:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4.5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
        outline: "border border-border-strong bg-surface hover:border-foreground/50",
        ghost: "hover:bg-muted",
        light: "bg-white text-[#0b2e1b] hover:bg-[#dff1e6]",
        danger: "border border-danger text-danger hover:bg-danger-soft",
        destroy: "bg-danger text-surface hover:opacity-90",
      },
      size: { md: "min-h-11 px-4 text-[0.9375rem]", lg: "min-h-12 px-5 text-base", icon: "size-11" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);
export function Button({
  className, variant, size, asChild, busy, children, ...props
}: React.ComponentProps<"button"> & VariantProps<typeof button> & { asChild?: boolean; busy?: boolean }) {
  const classes = cn(button({ variant, size }), className);
  if (asChild) return <Slot className={classes} {...props}>{children}</Slot>;
  // While busy, the spinner takes the place of the icon.
  return <button className={cn(classes, busy && "[&>svg:not(:first-child)]:hidden")} {...props} disabled={busy || props.disabled} aria-busy={busy || undefined}>{busy && <LoaderCircle aria-hidden="true" className="animate-spin" />}{children}</button>;
}

const tones = {
  ok: "bg-on-soft text-on-text", wait: "bg-points-soft text-points", bad: "bg-danger-soft text-danger", info: "bg-info-soft text-info", off: "bg-muted text-muted-foreground",
};
/** Status label: a filled cell with an icon, never plain text. */
export function Badge({ tone, icon: Icon, children, className }: { tone: keyof typeof tones; icon: LucideIcon; children: React.ReactNode; className?: string }) {
  return <span className={cn("inline-flex min-h-7 shrink-0 items-center gap-1.5 rounded-sm px-2 text-sm font-bold whitespace-nowrap", tones[tone], className)}><Icon aria-hidden="true" className="size-4 shrink-0" />{children}</span>;
}

/** Text with `code` spans written in backticks. */
export function Rich({ text, as: Tag = "p", className }: { text: string; as?: "p" | "span"; className?: string }) {
  return (
    <Tag className={cn("rich", className)}>
      {text.split("`").map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))}
    </Tag>
  );
}

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="96 98 982 936" className={className} fill="currentColor" aria-hidden="true">
      <path d="M380 102H790A283 283 0 0 1 790 668H158L100 573 150 485H765A95 95 0 0 0 765 295H270Z" />
      <path opacity=".78" d="M388 668 270 850 380 1030H775C900 1030 1000 950 1073 825L938 742C895 805 840 850 745 850H503Z" />
    </svg>
  );
}
export const LogoText = ({ sub = "academy" }: { sub?: string }) => (
  <span className="text-[1.0625rem] leading-[1.05] font-bold tracking-tight">excelhack<span className="block text-[0.9375rem] font-normal">{sub}</span></span>
);
export const Logo = ({ sub }: { sub?: string }) => <span className="flex items-center gap-2.5"><Mark className="h-7 w-auto" /><LogoText sub={sub} /></span>;

export function Bar({ value, className, label }: { value: number; className?: string; label: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className={cn("h-2 overflow-hidden rounded-xs bg-muted", className)}>
      <div className="anim-grow h-full rounded-xs bg-primary" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function PageHead({ title, lead, children }: { title: string; lead?: string; children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 pt-8 pb-6 sm:pt-12">
      <div className="max-w-2xl">
        <h1 className="text-3xl leading-tight sm:text-4xl">{title}</h1>
        {lead && <p className="mt-2 text-[1.0625rem] text-muted-foreground">{lead}</p>}
      </div>
      {children}
    </header>
  );
}

export { formatDay } from "@/lib/day";
