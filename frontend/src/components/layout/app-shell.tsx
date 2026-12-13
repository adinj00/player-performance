import { type ReactNode, useState } from "react";
import { X } from "lucide-react";

import { AppMobileHeader } from "@/components/layout/app-mobile-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const closeSidebar = () => {
    setIsSidebarOpen(false);
  };

  return (
    <div className="bg-background text-foreground min-h-screen">
      <a
        className="app-control border-primary-border bg-primary text-primary-foreground fixed top-3 left-3 z-60 -translate-y-24 rounded-md border px-4 py-3 text-sm font-semibold shadow-lg transition-transform focus:translate-y-0"
        href="#glavni-sadrzaj"
      >
        Preskoči na glavni sadržaj
      </a>
      <div className="flex min-h-screen">
        <div className="hidden lg:block lg:w-72 lg:shrink-0">
          <AppSidebar className="sticky top-0 h-screen" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <Sheet open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
            <AppMobileHeader />
            <SheetContent
              className="w-[min(18rem,88vw)] gap-0 p-0 data-[side=left]:max-w-none"
              side="left"
              showCloseButton={false}
            >
              <SheetHeader className="sr-only">
                <SheetTitle>Navigacija aplikacije</SheetTitle>
                <SheetDescription>
                  Odaberite stranicu ili zatvorite navigaciju.
                </SheetDescription>
              </SheetHeader>
              <SheetClose
                render={
                  <Button
                    aria-label="Zatvori navigaciju"
                    className="absolute top-3 right-3"
                    size="icon-sm"
                    variant="ghost"
                  />
                }
              >
                <X />
              </SheetClose>
              <AppSidebar
                className="shadow-lg"
                onNavigate={closeSidebar}
                reserveCloseButtonSpace
              />
            </SheetContent>
          </Sheet>
          <main
            className="bg-surface min-w-0 flex-1"
            id="glavni-sadrzaj"
            tabIndex={-1}
          >
            <div className="mx-auto w-full max-w-7xl px-4 py-6 md:px-6 lg:px-8 lg:py-8">
              {children}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
