import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded px-2 py-0.5 text-[10px] font-bold tracking-wide",
  {
    variants: {
      variant: {
        recorded: "bg-[var(--light)] text-[var(--green)]",
        forecast: "bg-[#eef1ee] text-[var(--muted)]",
        warning: "bg-[var(--amber-bg)] text-[var(--amber)] border border-[var(--amber-line)]",
        pill: "rounded-md border border-[var(--line)] bg-white px-2.5 py-1 text-[11px] font-medium text-[var(--muted)]",
      },
    },
    defaultVariants: {
      variant: "recorded",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant, className }))} {...props} />
  );
}
