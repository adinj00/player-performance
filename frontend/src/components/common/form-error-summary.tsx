import { AlertCircle } from "lucide-react";
import { useEffect, useRef } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

import {
  DEFAULT_FORM_ERROR_MESSAGE,
  normalizeFormErrors,
} from "@/lib/form-errors";

interface FormErrorSummaryProps {
  errors?: string | string[] | null;
}

export function FormErrorSummary({ errors }: FormErrorSummaryProps) {
  const summaryRef = useRef<HTMLDivElement>(null);
  const normalizedErrors = normalizeFormErrors(errors);
  const summaryErrors =
    normalizedErrors.length > 0
      ? normalizedErrors
      : errors
        ? [DEFAULT_FORM_ERROR_MESSAGE]
        : [];
  const errorKey = summaryErrors.join("|");
  const hasErrors = summaryErrors.length > 0;

  useEffect(() => {
    if (hasErrors) summaryRef.current?.focus();
  }, [errorKey, hasErrors]);

  if (!hasErrors) {
    return null;
  }

  return (
    <Alert
      variant="destructive"
      aria-live="polite"
      ref={summaryRef}
      tabIndex={-1}
    >
      <AlertCircle aria-hidden="true" />
      <AlertTitle>Provjerite unesene podatke.</AlertTitle>
      <AlertDescription className="min-w-0 wrap-anywhere">
        {summaryErrors.length === 1 ? (
          <p>{summaryErrors[0]}</p>
        ) : (
          <ul className="list-disc space-y-1 pl-5">
            {summaryErrors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        )}
      </AlertDescription>
    </Alert>
  );
}
