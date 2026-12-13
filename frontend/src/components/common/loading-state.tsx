import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface LoadingStateProps {
  label?: string;
  layout?: "section" | "table" | "detail";
}

const columns = ["w-28", "w-16", "w-24", "w-14"] as const;

export function LoadingState({
  label = "Učitavanje…",
  layout = "section",
}: LoadingStateProps) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      {layout === "table" ? (
        <div className="bg-card min-w-0 rounded-xl" aria-hidden="true">
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((width) => (
                  <TableHead key={width}>
                    <Skeleton className={`h-3 ${width}`} />
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {[0, 1, 2, 3, 4].map((row) => (
                <TableRow key={row}>
                  {columns.map((width) => (
                    <TableCell key={width}>
                      <Skeleton className={`my-2 h-4 ${width}`} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="flex flex-col gap-6" aria-hidden="true">
          {layout === "detail" && (
            <>
              <Skeleton className="h-5 w-52 max-w-full" />
              <Card>
                <CardHeader>
                  <Skeleton className="h-5 w-20" />
                  <Skeleton className="h-9 w-sm max-w-full" />
                  <Skeleton className="h-4 w-64 max-w-full" />
                </CardHeader>
              </Card>
              <Skeleton className="h-11 w-96 max-w-full" />
            </>
          )}
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-40 max-w-full" />
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-4 w-1/2" />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
