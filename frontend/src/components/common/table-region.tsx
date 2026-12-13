import type { ReactNode } from "react";

interface TableRegionProps {
  label: string;
  children: ReactNode;
}

/** Provides a named, contained overflow region for dense data tables. */
export function TableRegion({ label, children }: TableRegionProps) {
  return (
    <div
      aria-label={label}
      className="app-focus-inset bg-card relative w-full overflow-x-auto rounded-xl"
      data-slot="table-container"
      role="region"
      tabIndex={0}
    >
      {children}
    </div>
  );
}
