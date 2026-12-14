import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-45",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--green)] text-white border border-[var(--green)] hover:bg-[var(--green-hover)]",
        outline:
          "bg-white text-[var(--ink)] border border-[var(--line)] hover:bg-[#eef5f0]",
        secondary:
          "bg-[var(--light)] text-[var(--green)] border border-[#d4e7da] hover:bg-[#dceee2]",
        ghost: "text-[var(--ink)] hover:bg-[#eef5f0]",
        danger:
          "bg-white text-[var(--danger)] border border-[var(--line)] hover:bg-[#fdf2ef]",
      },
      size: {
        default: "h-9 px-3.5 py-2",
        sm: "h-8 px-3 text-xs",
        lg: "h-10 px-4 text-sm",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "outline",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";
