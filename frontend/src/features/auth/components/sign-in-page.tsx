import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";

import { routePaths } from "@/app/route-paths";
import { FormErrorSummary } from "@/components/common/form-error-summary";
import { FormFieldMessage } from "@/components/common/form-field-message";
import { Field, FieldLabel } from "@/components/ui/field";
import { RequiredFieldsNote } from "@/components/common/required-fields-note";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { getSignInErrorMessage } from "@/features/auth/auth-error-messages";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { PasswordInput } from "@/features/auth/components/password-input";
import { useLogin } from "@/features/auth/hooks/use-auth-mutations";
import { resolveReturnPath } from "@/features/auth/route-decisions";

const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Unesite e-mail adresu.")
    .email("Unesite ispravnu e-mail adresu."),
  password: z.string().min(1, "Unesite lozinku."),
});

type SignInValues = z.infer<typeof signInSchema>;

export function SignInPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const loginMutation = useLogin();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: SignInValues) {
    setSubmitError(null);

    try {
      const session = await loginMutation.mutateAsync({
        email: values.email.trim(),
        password: values.password,
      });

      form.reset({ email: values.email.trim(), password: "" });
      navigate(
        session.user?.mustChangePassword
          ? routePaths.changePassword
          : resolveReturnPath(location.state, session.user?.id),
        { replace: true },
      );
    } catch (error) {
      form.setValue("password", "");
      setSubmitError(getSignInErrorMessage(error));
    }
  }

  return (
    <AuthPageShell
      title="Prijava za osoblje"
      description="Prijavite se svojim službenim korisničkim podacima."
    >
      <form
        className="flex flex-col gap-5"
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
      >
        <FormErrorSummary errors={submitError} />
        <RequiredFieldsNote />

        <Field data-invalid={Boolean(form.formState.errors.email)}>
          <FieldLabel htmlFor="sign-in-email" required>
            E-mail adresa
          </FieldLabel>
          <Input
            id="sign-in-email"
            required
            type="email"
            autoComplete="username"
            aria-invalid={Boolean(form.formState.errors.email)}
            aria-describedby={
              form.formState.errors.email ? "sign-in-email-error" : undefined
            }
            disabled={loginMutation.isPending}
            {...form.register("email")}
          />
          <FormFieldMessage
            id="sign-in-email-error"
            error={form.formState.errors.email}
          />
        </Field>

        <Field data-invalid={Boolean(form.formState.errors.password)}>
          <FieldLabel htmlFor="sign-in-password" required>
            Lozinka
          </FieldLabel>
          <PasswordInput
            id="sign-in-password"
            required
            autoComplete="current-password"
            aria-invalid={Boolean(form.formState.errors.password)}
            aria-describedby={
              form.formState.errors.password
                ? "sign-in-password-error"
                : undefined
            }
            disabled={loginMutation.isPending}
            registration={form.register("password")}
          />
          <FormFieldMessage
            id="sign-in-password-error"
            error={form.formState.errors.password}
          />
        </Field>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Button type="submit" disabled={loginMutation.isPending}>
            {loginMutation.isPending ? "Prijava…" : "Prijavi se"}
          </Button>
          <Link
            to={routePaths.forgotPassword}
            className={cn(
              buttonVariants({ variant: "link" }),
              "px-0 underline",
            )}
          >
            Zaboravljena lozinka
          </Link>
        </div>
      </form>
    </AuthPageShell>
  );
}
