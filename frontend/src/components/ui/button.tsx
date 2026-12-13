import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "app-control group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border px-4 py-1 text-center text-sm font-medium transition-colors select-none disabled:pointer-events-none disabled:bg-muted disabled:text-muted-foreground aria-disabled:bg-muted aria-disabled:text-muted-foreground aria-invalid:border-destructive data-disabled:bg-muted data-disabled:text-muted-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "button-primary text-primary-foreground font-semibold",
        field: "app-field app-choice font-normal",
        outline:
          "border-input bg-transparent text-foreground hover:bg-accent active:bg-secondary-hover aria-expanded:bg-accent",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary-hover active:bg-secondary-active aria-expanded:bg-accent",
        ghost:
          "border-transparent text-foreground hover:bg-accent active:bg-secondary-hover aria-expanded:bg-accent",
        destructive:
          "border-transparent bg-destructive-surface text-destructive hover:bg-destructive-hover active:bg-destructive-active",
        link: "border-transparent text-link underline-offset-4 hover:text-link-hover hover:underline",
      },
      size: {
        default: "",
        xs: "app-compact px-3 text-xs",
        sm: "app-compact px-3",
        lg: "",
        icon: "px-0",
        "icon-xs": "app-compact px-0",
        "icon-sm": "app-compact px-0",
        "icon-lg": "px-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
