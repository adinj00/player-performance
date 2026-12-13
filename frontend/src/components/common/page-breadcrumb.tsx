import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

import { routePaths } from "@/app/route-paths";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";

export function PageBreadcrumb({
  parent,
  current,
}: {
  parent: { label: string; to?: string };
  current: string;
}) {
  return (
    <Breadcrumb aria-label="Putanja stranice">
      <BreadcrumbList className="gap-x-2 gap-y-0">
        <BreadcrumbItem className="hidden md:inline-flex">
          <BreadcrumbLink render={<Link to={routePaths.dashboard} />}>
            Kontrolna ploča
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbItem>
          <ChevronRight
            aria-hidden="true"
            className="hidden size-3.5 md:block"
          />
          {parent.to ? (
            <BreadcrumbLink render={<Link to={parent.to} />}>
              {parent.label}
            </BreadcrumbLink>
          ) : (
            <span>{parent.label}</span>
          )}
        </BreadcrumbItem>
        <BreadcrumbItem className="min-w-0">
          <ChevronRight aria-hidden="true" className="size-3.5 shrink-0" />
          <BreadcrumbPage className="min-w-0 wrap-anywhere">
            {current}
          </BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}
