import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

import { Button } from "@/components/ui/button";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
} from "@/components/ui/pagination";
import { withLocationQuery } from "@/lib/location-query";

type PageControl =
  | { queryKey: string; replace?: boolean; onPage?: never }
  | { onPage: (page: number) => void; queryKey?: never; replace?: never };

type ListPaginationProps = PageControl & {
  page: number;
  total: number;
  label?: string;
};

const directions = [
  { label: "Prethodna", icon: ChevronLeft, offset: -1 },
  { label: "Sljedeća", icon: ChevronRight, offset: 1 },
] as const;

export function ListPagination({
  page,
  total,
  label,
  ...control
}: ListPaginationProps) {
  const location = useLocation();
  return (
    <Pagination
      aria-label="Stranice rezultata"
      className="mx-0 w-full justify-end sm:w-auto"
    >
      <PaginationContent className="flex-wrap justify-end gap-2">
        <PaginationItem className="text-muted-foreground text-sm tabular-nums">
          {label ?? `Stranica ${page} od ${Math.max(1, total)}`}
        </PaginationItem>
        {directions.map(({ label, icon: Icon, offset }) => {
          const next = page + offset;
          const disabled = next < 1 || next > total;
          const content =
            offset < 0 ? (
              <>
                <Icon aria-hidden="true" />
                {label}
              </>
            ) : (
              <>
                {label}
                <Icon aria-hidden="true" />
              </>
            );
          return (
            <PaginationItem key={offset}>
              {control.queryKey && !disabled ? (
                <PaginationLink
                  size="default"
                  render={
                    <Link
                      to={withLocationQuery(location, {
                        [control.queryKey]: next === 1 ? null : String(next),
                      })}
                      replace={control.replace ?? true}
                      preventScrollReset
                    />
                  }
                >
                  {content}
                </PaginationLink>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={disabled}
                  onClick={
                    control.onPage ? () => control.onPage(next) : undefined
                  }
                >
                  {content}
                </Button>
              )}
            </PaginationItem>
          );
        })}
      </PaginationContent>
    </Pagination>
  );
}
