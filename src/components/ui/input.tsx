import * as React from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "flex h-9 w-full min-w-0 rounded-lg border border-[#cfdcd4] bg-[#fbfdfb] px-2.5 py-2 text-sm text-[var(--ink)] tabular-nums transition-colors placeholder:text-[var(--muted)]/60 disabled:cursor-not-allowed disabled:bg-[#f0f3f0] disabled:opacity-70",
        className
      )}
      {...props}
    />
  )
);
Input.displayName = "Input";
