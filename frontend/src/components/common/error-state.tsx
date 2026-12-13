import type { ReactNode } from "react";
import { AlertCircle } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface ErrorStateProps {
  title?: string;
  description?: string;
  action?: ReactNode;
}

export function ErrorState({
  title = "Došlo je do greške",
  description,
  action,
}: ErrorStateProps) {
  return (
    <Alert variant="destructive">
      <AlertCircle aria-hidden="true" />
      <AlertTitle>
        <h2 className="text-lg font-semibold">{title}</h2>
      </AlertTitle>
      {description ? <AlertDescription>{description}</AlertDescription> : null}
      {action ? (
        <div className="col-start-2 mt-2 flex flex-wrap gap-2">{action}</div>
      ) : null}
    </Alert>
  );
}
