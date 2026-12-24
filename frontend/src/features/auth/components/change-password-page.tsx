import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";

import { routePaths } from "@/app/route-paths";
import { FormErrorSummary } from "@/components/common/form-error-summary";
import { FormFieldMessage } from "@/components/common/form-field-message";
import { Field, FieldLabel } from "@/components/ui/field";
import { RequiredFieldsNote } from "@/components/common/required-fields-note";
import { Button } from "@/components/ui/button";
import { getChangePasswordErrorMessage } from "@/features/auth/auth-error-messages";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { PasswordInput } from "@/features/auth/components/password-input";
import { useChangePassword } from "@/features/auth/hooks/use-auth-mutations";
import { useLogout } from "@/features/auth/hooks/use-logout";
import { isApiError } from "@/lib/api/api-client";

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Unesite trenutnu lozinku."),
    newPassword: z.string().min(1, "Unesite novu lozinku."),
    confirmPassword: z.string().min(1, "Potvrdite novu lozinku."),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "Potvrda nove lozinke se ne podudara.",
    path: ["confirmPassword"],
  })
  .refine((values) => values.newPassword !== values.currentPassword, {
    message: "Nova lozinka mora se razlikovati od trenutne.",
    path: ["newPassword"],
  });

type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

export function ChangePasswordPage() {
  const navigate = useNavigate();
  const changePasswordMutation = useChangePassword();
  const logoutMutation = useLogout();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(values: ChangePasswordValues) {
    setSubmitError(null);

    try {
      const session = await changePasswordMutation.mutateAsync(values);

      if (session.user?.mustChangePassword !== false) {
        setSubmitError("Promjena lozinke nije potvrđena. Pokušajte ponovo.");
        return;
      }

      form.reset();
      navigate(routePaths.dashboard, { replace: true });
    } catch (error) {
      if (isApiError(error) && error.code === "current_password_invalid") {
        form.setError(
          "currentPassword",
          { message: "Trenutna lozinka nije ispravna." },
          { shouldFocus: true },
        );
      }

      setSubmitError(getChangePasswordErrorMessage(error));
    }
  }

  async function onLogout() {
    setSubmitError(null);
    try {
      await logoutMutation.mutateAsync();
      navigate(routePaths.signIn, { replace: true });
    } catch {
      setSubmitError("Odjava trenutno nije uspjela. Pokušajte ponovo.");
    }
  }

  return (
    <AuthPageShell
      title="Promjena privremene lozinke"
      description="Prije nastavka morate promijeniti privremenu lozinku."
    >
      <form
        className="flex flex-col gap-5"
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
      >
        <p className="text-muted-foreground text-sm leading-6">
          Nova lozinka mora ispunjavati sigurnosna pravila sistema.
        </p>
        <FormErrorSummary errors={submitError} />
        <RequiredFieldsNote />
        {(
          [
            ["currentPassword", "Trenutna lozinka", "current-password"],
            ["newPassword", "Nova lozinka", "new-password"],
            ["confirmPassword", "Potvrdi novu lozinku", "new-password"],
          ] as const
        ).map(([name, label, autoComplete]) => {
          const error = form.formState.errors[name];
          const id = `change-password-${name}`;
          const isPending =
            changePasswordMutation.isPending || logoutMutation.isPending;
          return (
            <Field key={name} data-invalid={Boolean(error)}>
              <FieldLabel htmlFor={id} required>
                {label}
              </FieldLabel>
              <PasswordInput
                id={id}
                required
                autoComplete={autoComplete}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined}
                disabled={isPending}
                registration={form.register(name)}
              />
              <FormFieldMessage id={`${id}-error`} error={error} />
            </Field>
          );
        })}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="submit"
            disabled={
              changePasswordMutation.isPending || logoutMutation.isPending
            }
          >
            {changePasswordMutation.isPending
              ? "Čuvanje..."
              : "Sačuvaj novu lozinku"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={
              changePasswordMutation.isPending || logoutMutation.isPending
            }
            onClick={() => void onLogout()}
          >
            {logoutMutation.isPending ? "Odjava..." : "Odjava"}
          </Button>
        </div>
      </form>
    </AuthPageShell>
  );
}
