import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium ring-offset-background transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90 border-transparent",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90 border-transparent",
        outline:
          "bg-transparent text-white/90 hover:text-white border-white/20 hover:border-white/40 hover:bg-white/5",
        secondary:
          "bg-gray-900/5 text-gray-700 hover:bg-gray-900/10 border-gray-200 hover:border-gray-300 hover:text-gray-900",
        accent:
          "bg-gradient-to-r from-primary/5 to-secondary/5 text-primary hover:from-primary/10 hover:to-secondary/10 border-primary/10 hover:border-primary/30",
        ghost: "bg-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50/50 border-transparent",
        link: "text-primary underline-offset-4 hover:underline border-transparent p-0 h-auto",
        minimal: "bg-primary/10 text-primary hover:bg-primary/20 border-primary/20 hover:border-primary/40 backdrop-blur-sm",
      },
      size: {
        default: "h-10 px-4 py-2 text-sm",
        sm: "h-8 px-3 text-xs",
        lg: "h-12 px-6 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }

import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium ring-offset-background transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90 border-transparent",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90 border-transparent",
        outline:
          "bg-transparent text-white/90 hover:text-white border-white/20 hover:border-white/40 hover:bg-white/5",
        secondary:
          "bg-gray-900/5 text-gray-700 hover:bg-gray-900/10 border-gray-200 hover:border-gray-300 hover:text-gray-900",
        accent:
          "bg-gradient-to-r from-primary/5 to-secondary/5 text-primary hover:from-primary/10 hover:to-secondary/10 border-primary/10 hover:border-primary/30",
        ghost: "bg-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50/50 border-transparent",
        link: "text-primary underline-offset-4 hover:underline border-transparent p-0 h-auto",
        minimal: "bg-primary/10 text-primary hover:bg-primary/20 border-primary/20 hover:border-primary/40 backdrop-blur-sm",
      },
      size: {
        default: "h-10 px-4 py-2 text-sm",
        sm: "h-8 px-3 text-xs",
        lg: "h-12 px-6 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }