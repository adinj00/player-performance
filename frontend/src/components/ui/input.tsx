import * as React from "react";
import { Input as InputPrimitive } from "@base-ui/react/input";

import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "app-control app-field file:text-foreground placeholder:text-muted-foreground w-full min-w-0 text-sm transition-colors file:mr-2 file:inline-flex file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:cursor-not-allowed",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
