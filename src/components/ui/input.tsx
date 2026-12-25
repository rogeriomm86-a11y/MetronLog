import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const inputVariants = cva(
  "flex h-11 w-full rounded-md border px-3 py-2 text-base transition-[border-color,box-shadow,background-color] duration-150 ease-out file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground/80 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 md:text-sm",
  {
    variants: {
      variant: {
        default:
          "border-input bg-card text-foreground hover:border-border-strong focus-visible:border-primary focus-visible:shadow-focus",
        computed:
          "border-warning/30 bg-warning-soft font-medium text-warning-soft-foreground hover:border-warning/60 focus-visible:border-warning focus-visible:shadow-focus",
        readonly:
          "border-transparent bg-secondary font-semibold text-secondary-foreground shadow-inner focus-visible:border-primary",
        money:
          "border-input bg-card font-display font-semibold tabular-nums text-foreground hover:border-border-strong focus-visible:border-primary focus-visible:shadow-focus",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface InputProps
  extends React.ComponentProps<"input">,
    VariantProps<typeof inputVariants> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, variant, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(inputVariants({ variant }), className)}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

// eslint-disable-next-line react-refresh/only-export-components
export { Input, inputVariants }
