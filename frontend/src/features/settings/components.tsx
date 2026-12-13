import { RequiredFieldsNote } from "@/components/common/required-fields-note";
import { zodResolver } from "@hookform/resolvers/zod";
import { Archive, ArrowDown, ArrowUp, RotateCcw } from "lucide-react";
import {
  Link,
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { routePaths } from "@/app/route-paths";
import { ErrorState } from "@/components/common/error-state";
import { DatePicker } from "@/components/common/date-picker";
import { FormErrorSummary } from "@/components/common/form-error-summary";
import { PageHeader } from "@/components/common/page-header";
import { PageBreadcrumb } from "@/components/common/page-breadcrumb";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSession } from "@/features/auth/hooks/use-session";
import { isApiError } from "@/lib/api/api-client";

import { settingsNavigation } from "./settings-navigation";
import {
  trackingLevelHelp,
  trackingLevelLabels,
  type TeamTrackingLevel,
} from "./types";

export function SettingsLayout() {
  const { user } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const activeSettingsLabel =
    settingsNavigation.find(([, path]) => path === location.pathname)?.[0] ??
    "Postavke";
  if (user?.primaryRole !== "ADMIN") {
    return (
      <ErrorState
        title="Pristup nije dozvoljen"
        description="Ovu stranicu mogu otvoriti samo administratori."
        action={
          <Button
            nativeButton={false}
            render={<Link to={routePaths.dashboard} />}
          >
            Na kontrolnu ploču
          </Button>
        }
      />
    );
  }
  return (
    <div className="flex flex-col gap-6">
      <PageBreadcrumb
        parent={{ label: "Postavke" }}
        current={activeSettingsLabel}
      />
      <PageHeader
        title="Postavke"
        description="Upravljajte osnovnim podacima koji se koriste kroz sistem."
      />
      <div className="md:hidden">
        <Select
          value={location.pathname}
          onValueChange={(path) => {
            if (path) navigate(path);
          }}
        >
          <SelectTrigger className="w-full">
            <SelectValue>{activeSettingsLabel}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {settingsNavigation.map(([label, path]) => (
                <SelectItem key={path} value={path}>
                  {label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
      <Tabs
        className="hidden md:flex"
        value={location.pathname}
        onValueChange={(path) => navigate(path)}
      >
        <TabsList aria-label="Navigacija postavki">
          {settingsNavigation.map(([label, path]) => (
            <TabsTrigger key={path} value={path}>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <Outlet />
    </div>
  );
}

export function ArchivedFilter() {
  const [params, setParams] = useSearchParams();
  const includeArchived = params.get("archived") === "include";
  return (
    <label className="flex items-center gap-2 text-sm">
      <Checkbox
        id="include-archived"
        checked={includeArchived}
        onCheckedChange={(checked) => {
          const next = new URLSearchParams(params);
          if (checked === true) next.set("archived", "include");
          else next.delete("archived");
          setParams(next, { replace: true });
        }}
      />
      <span>Prikaži arhivirane</span>
    </label>
  );
}

function safeError(error: unknown) {
  if (isApiError(error)) {
    if (error.status === 409)
      return "Zapis sa ovim nazivom već postoji ili promjena više nije moguća.";
    if (error.status === 404)
      return "Zapis više nije dostupan. Lista je osvježena.";
    if (error.status === 403) return "Nemate ovlaštenje za ovu radnju.";
  }
  return "Promjene nije moguće sačuvati. Provjerite unesene podatke.";
}

const nameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Unesite naziv.")
    .max(120, "Naziv može imati najviše 120 znakova."),
});
const seasonSchema = nameSchema
  .extend({
    startDate: z.string().min(1, "Unesite datum početka."),
    endDate: z.string().min(1, "Unesite datum završetka."),
  })
  .refine((value) => value.startDate <= value.endDate, {
    path: ["endDate"],
    message: "Datum završetka ne može biti prije datuma početka.",
  });
const teamSchema = nameSchema.extend({
  trackingLevel: z.enum(["BASIC", "STANDARD", "FULL"]),
});

type DialogKind = "name" | "season" | "team";
type FormValues = z.infer<typeof nameSchema> &
  Partial<z.infer<typeof seasonSchema> & z.infer<typeof teamSchema>>;

export function SettingFormDialog({
  open,
  onClose,
  kind,
  title,
  initial,
  pending,
  error,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  kind: DialogKind;
  title: string;
  initial?: FormValues;
  pending: boolean;
  error: unknown;
  onSubmit: (values: FormValues) => void;
}) {
  const schema =
    kind === "season"
      ? seasonSchema
      : kind === "team"
        ? teamSchema
        : nameSchema;
  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as never,
    defaultValues: initial ?? {
      name: "",
      startDate: "",
      endDate: "",
      trackingLevel: "BASIC",
    },
  });
  useEffect(() => {
    if (open) {
      form.reset(
        initial ?? {
          name: "",
          startDate: "",
          endDate: "",
          trackingLevel: "BASIC",
        },
      );
    }
  }, [form, initial, open]);
  const values = useWatch({ control: form.control }) as FormValues;
  const field = (name: keyof FormValues) =>
    form.formState.errors[name]?.message as string | undefined;
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => !value && !pending && onClose()}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Popunite obavezna polja i sačuvajte promjene.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-5"
        >
          <FormErrorSummary errors={error ? safeError(error) : null} />
          <RequiredFieldsNote />
          <FieldGroup>
            <Field data-invalid={Boolean(field("name"))}>
              <FieldLabel htmlFor="setting-name" required>
                Naziv
              </FieldLabel>
              <Input
                id="setting-name"
                required
                aria-describedby={
                  field("name") ? "setting-name-error" : undefined
                }
                autoFocus
                aria-invalid={Boolean(field("name"))}
                {...form.register("name")}
              />
              <FieldError id="setting-name-error">{field("name")}</FieldError>
            </Field>
            {kind === "season" ? (
              <>
                <Field data-invalid={Boolean(field("startDate"))}>
                  <FieldLabel htmlFor="start-date" required>
                    Datum početka
                  </FieldLabel>
                  <DatePicker
                    id="start-date"
                    required
                    aria-describedby={
                      field("startDate") ? "start-date-error" : undefined
                    }
                    aria-invalid={Boolean(field("startDate"))}
                    ref={(element) => form.register("startDate").ref(element)}
                    value={values.startDate}
                    onChange={(value) =>
                      form.setValue("startDate", value, {
                        shouldValidate: true,
                      })
                    }
                  />
                  <FieldError id="start-date-error">
                    {field("startDate")}
                  </FieldError>
                </Field>
                <Field data-invalid={Boolean(field("endDate"))}>
                  <FieldLabel htmlFor="end-date" required>
                    Datum završetka
                  </FieldLabel>
                  <DatePicker
                    id="end-date"
                    required
                    aria-describedby={
                      field("endDate") ? "end-date-error" : undefined
                    }
                    aria-invalid={Boolean(field("endDate"))}
                    ref={(element) => form.register("endDate").ref(element)}
                    value={values.endDate}
                    onChange={(value) =>
                      form.setValue("endDate", value, {
                        shouldValidate: true,
                      })
                    }
                  />
                  <FieldError id="end-date-error">
                    {field("endDate")}
                  </FieldError>
                </Field>
              </>
            ) : null}
            {kind === "team" ? (
              <Field data-invalid={Boolean(field("trackingLevel"))}>
                <FieldLabel htmlFor="setting-tracking" required>
                  Nivo praćenja
                </FieldLabel>
                <Select
                  value={values.trackingLevel as TeamTrackingLevel}
                  onValueChange={(value) =>
                    form.setValue("trackingLevel", value as TeamTrackingLevel, {
                      shouldValidate: Boolean(field("trackingLevel")),
                    })
                  }
                >
                  <SelectTrigger
                    id="setting-tracking"
                    ref={(element) =>
                      form.register("trackingLevel").ref(element)
                    }
                    aria-required="true"
                    aria-invalid={Boolean(field("trackingLevel"))}
                    aria-describedby={
                      field("trackingLevel")
                        ? "setting-tracking-help setting-tracking-error"
                        : "setting-tracking-help"
                    }
                    className="w-full"
                  >
                    <SelectValue>
                      {
                        trackingLevelLabels[
                          values.trackingLevel as TeamTrackingLevel
                        ]
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {(
                        Object.keys(trackingLevelLabels) as TeamTrackingLevel[]
                      ).map((level) => (
                        <SelectItem key={level} value={level}>
                          {trackingLevelLabels[level]}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <FieldDescription id="setting-tracking-help">
                  {trackingLevelHelp[values.trackingLevel as TeamTrackingLevel]}{" "}
                  Nivo određuje budući obim dostupnih podataka i tokova rada.
                </FieldDescription>
                <FieldError id="setting-tracking-error">
                  {field("trackingLevel")}
                </FieldError>
              </Field>
            ) : null}
          </FieldGroup>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={onClose}
            >
              Odustani
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Čuvanje..." : "Sačuvaj"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ConfirmDialog({
  target,
  action,
  pending,
  error,
  onClose,
  onConfirm,
}: {
  target: string;
  action: "archive" | "restore" | "activate" | "deactivate";
  pending: boolean;
  error: unknown;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const archive = action === "archive";
  const title = archive
    ? "Arhiviraj zapis"
    : action === "restore"
      ? "Vrati zapis"
      : action === "activate"
        ? "Aktiviraj selekciju"
        : "Deaktiviraj selekciju";
  return (
    <Dialog open onOpenChange={(value) => !value && !pending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {archive ? (
              <>Da li ste sigurni da želite arhivirati „{target}“?</>
            ) : (
              <>Potvrdite promjenu statusa za „{target}“.</>
            )}
          </DialogDescription>
        </DialogHeader>
        <FormErrorSummary errors={error ? safeError(error) : null} />
        <DialogFooter>
          <Button variant="outline" disabled={pending} onClick={onClose}>
            Odustani
          </Button>
          <Button
            variant={archive ? "destructive" : "default"}
            disabled={pending}
            onClick={onConfirm}
          >
            {pending ? "Obrada..." : "Potvrdi"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function LifecycleButtons({
  archived,
  status,
  onEdit,
  onAction,
  ordering,
  moveUp,
  moveDown,
  reorderPending,
}: {
  archived?: boolean;
  status?: string;
  onEdit?: () => void;
  onAction: (action: "archive" | "restore" | "activate" | "deactivate") => void;
  ordering?: boolean;
  moveUp?: () => void;
  moveDown?: () => void;
  reorderPending?: boolean;
}) {
  if (archived || status === "ARCHIVED")
    return (
      <Button size="sm" variant="outline" onClick={() => onAction("restore")}>
        <RotateCcw data-icon="inline-start" />
        Vrati
      </Button>
    );
  return (
    <div className="flex flex-wrap gap-2">
      {ordering ? (
        <>
          <Button
            size="icon-sm"
            variant="outline"
            aria-label="Pomjeri gore"
            disabled={reorderPending || !moveUp}
            onClick={moveUp}
          >
            <ArrowUp />
          </Button>
          <Button
            size="icon-sm"
            variant="outline"
            aria-label="Pomjeri dolje"
            disabled={reorderPending || !moveDown}
            onClick={moveDown}
          >
            <ArrowDown />
          </Button>
        </>
      ) : null}
      {status === "ACTIVE" ? (
        <Button
          size="sm"
          variant="outline"
          onClick={() => onAction("deactivate")}
        >
          Deaktiviraj
        </Button>
      ) : status === "INACTIVE" ? (
        <Button
          size="sm"
          variant="outline"
          onClick={() => onAction("activate")}
        >
          Aktiviraj
        </Button>
      ) : null}
      {onEdit ? (
        <Button size="sm" variant="outline" onClick={onEdit}>
          Uredi
        </Button>
      ) : null}
      <Button
        size="sm"
        variant="destructive"
        onClick={() => onAction("archive")}
      >
        <Archive data-icon="inline-start" />
        Arhiviraj
      </Button>
    </div>
  );
}
