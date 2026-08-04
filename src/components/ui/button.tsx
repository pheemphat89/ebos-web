import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * CI 5 buttons: 12px radius (--radius-md).
 *   Primary   — gold background, black text  -> variant "brand"
 *   Secondary — transparent, gold border      -> variant "outline"
 *   Text      — gold link                     -> variant "link"
 */
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-md)] text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--color-brand)]",
  {
    variants: {
      variant: {
        default: "bg-[var(--color-ink)] text-white hover:bg-[var(--color-graphite)]",
        brand: "bg-[var(--color-brand)] text-[var(--color-brand-foreground)] hover:brightness-95",
        outline:
          "border border-[var(--color-brand)] bg-transparent text-[var(--color-ink)] hover:bg-[var(--color-brand-subtle)]",
        ghost: "hover:bg-[var(--color-canvas-subtle)]",
        link: "text-[var(--color-brand)] underline-offset-4 hover:underline p-0 h-auto",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 px-3 text-xs",
        lg: "h-11 px-6",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  )
);
Button.displayName = "Button";
