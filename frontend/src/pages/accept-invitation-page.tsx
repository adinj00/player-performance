import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { routePaths } from "@/app/route-paths";
import { FormErrorSummary } from "@/components/common/form-error-summary";
import { FormFieldMessage } from "@/components/common/form-field-message";
import { Field, FieldLabel } from "@/components/ui/field";
import { RequiredFieldsNote } from "@/components/common/required-fields-note";
import { Button, buttonVariants } from "@/components/ui/button";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { PasswordInput } from "@/features/auth/components/password-input";
import { useSession } from "@/features/auth/hooks/use-session";
import { acceptInvitation } from "@/features/users/api";

const schema = z
  .object({
    password: z.string().min(8, "Lozinka mora imati najmanje 8 znakova."),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Potvrda lozinke se ne podudara.",
  });
type Values = z.infer<typeof schema>;
export function AcceptInvitationPage() {
  const [params, setParams] = useSearchParams();
  const { isAuthenticated, isLoading } = useSession();
  const [credentials, setCredentials] = useState<{
    email: string;
    token: string;
  } | null>(() => {
    const email = params.get("email");
    const token = params.get("token");
    return email && token ? { email, token } : null;
  });
  const [done, setDone] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirmPassword: "" },
  });
  useEffect(() => {
    if (credentials) setParams({}, { replace: true });
  }, [credentials, setParams]);
  const mutation = useMutation({
    mutationFn: (v: Values) =>
      credentials
        ? acceptInvitation({ ...credentials, ...v })
        : Promise.reject(new Error("missing")),
    retry: false,
    onSuccess: () => {
      setCredentials(null);
      form.reset();
      setDone(true);
    },
  });
  if (isLoading) return null;
  return (
    <AuthPageShell
      title="Postavljanje lozinke"
      description="Dovršite aktivaciju pozvanog korisničkog računa."
    >
      {isAuthenticated ? (
        <p className="text-muted-foreground">
          Za postavljanje poziva prvo se odjavite iz trenutnog računa.
        </p>
      ) : done ? (
        <div className="flex flex-col gap-4">
          <p>Lozinka je postavljena. Sada se možete prijaviti.</p>
          <Link className={buttonVariants()} to={routePaths.signIn}>
            Nastavi na prijavu
          </Link>
        </div>
      ) : !credentials ? (
        <p className="text-muted-foreground">
          Ovaj link nije važeći. Zatražite novi poziv od administratora.
        </p>
      ) : (
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={form.handleSubmit((v) => mutation.mutate(v))}
        >
          <RequiredFieldsNote />
          {(
            [
              ["password", "Nova lozinka"],
              ["confirmPassword", "Potvrdite lozinku"],
            ] as const
          ).map(([name, label]) => {
            const id = `invite-${name}`;
            const error = form.formState.errors[name];
            return (
              <Field key={name} data-invalid={Boolean(error)}>
                <FieldLabel htmlFor={id} required>
                  {label}
                </FieldLabel>
                <PasswordInput
                  id={id}
                  required
                  autoComplete="new-password"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? `${id}-error` : undefined}
                  registration={form.register(name)}
                />
                <FormFieldMessage id={`${id}-error`} error={error} />
              </Field>
            );
          })}
          <FormErrorSummary
            errors={
              mutation.isError
                ? "Link nije važeći ili je istekao. Zatražite novi poziv od administratora."
                : null
            }
          />
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "Postavljanje..." : "Postavi lozinku"}
          </Button>
        </form>
      )}
    </AuthPageShell>
  );
}
