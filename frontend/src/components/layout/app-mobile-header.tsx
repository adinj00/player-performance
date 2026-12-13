import { Menu } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SheetTrigger } from "@/components/ui/sheet";

export function AppMobileHeader() {
  return (
    <header className="bg-card sticky top-0 z-20 lg:hidden">
      <div className="flex min-h-16 items-center gap-3 px-4 py-2 md:px-6">
        <SheetTrigger
          render={<Button type="button" variant="ghost" size="icon" />}
          aria-label="Otvori navigaciju"
        >
          <Menu aria-hidden="true" />
        </SheetTrigger>

        <img
          aria-hidden="true"
          alt=""
          width={36}
          height={36}
          className="size-9 shrink-0"
          src="/fk-velez-mostar-logo.svg"
        />

        <div className="min-w-0">
          <p className="text-foreground font-heading truncate text-base leading-tight">
            FK Velež Mostar
          </p>
          <p className="text-muted-foreground truncate text-xs">
            Analitika učinka
          </p>
        </div>
      </div>
    </header>
  );
}
