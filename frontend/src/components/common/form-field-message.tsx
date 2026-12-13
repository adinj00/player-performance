import type { FieldError } from "react-hook-form";

import { getFieldErrorMessage } from "@/lib/form-errors";
import { FieldError as FieldErrorText } from "@/components/ui/field";

interface FormFieldMessageProps {
  error?: FieldError;
  id: string;
}

export function FormFieldMessage({ error, id }: FormFieldMessageProps) {
  const message = getFieldErrorMessage(error);

  if (!message) {
    return null;
  }

  return <FieldErrorText id={id}>{message}</FieldErrorText>;
}
