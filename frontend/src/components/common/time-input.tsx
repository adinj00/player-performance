import { ClockIcon } from "lucide-react";
import { useRef, useState, type ComponentProps, type Ref } from "react";

import { Field, FieldLabel } from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const minutes = Array.from({ length: 60 }, (_, value) =>
  String(value).padStart(2, "0"),
);
const hours = minutes.slice(0, 24);

type TimeInputProps = Omit<
  ComponentProps<typeof InputGroupInput>,
  "onChange" | "value" | "type"
> & {
  id: string;
  value: string;
  onValueChange: (value: string) => void;
};

export function TimeInput({
  id,
  value,
  onValueChange,
  disabled,
  "aria-describedby": describedBy,
  ...props
}: TimeInputProps) {
  const [hour = "", minute = ""] = value.split(":");
  const helpId = `${id}-help`;
  const [open, setOpen] = useState(false);
  const clock = useRef<HTMLButtonElement>(null);
  const hourTrigger = useRef<HTMLButtonElement>(null);

  return (
    <InputGroup
      onKeyDown={(event) => {
        if (!open || event.key !== "Escape" || event.nativeEvent.isComposing)
          return;
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        clock.current?.focus();
      }}
    >
      <InputGroupInput
        {...props}
        id={id}
        disabled={disabled}
        inputMode="numeric"
        placeholder="HH:mm"
        aria-describedby={describedBy ? `${helpId} ${describedBy}` : helpId}
        value={value}
        onChange={(event) => {
          onValueChange(
            event.target.value.replace(/^(\d{2})(\d{2})$/, "$1:$2"),
          );
        }}
      />
      <span className="sr-only" id={helpId}>
        Koristite 24-satni format.
      </span>
      <InputGroupAddon align="inline-end">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            render={
              <InputGroupButton
                ref={clock}
                size="icon-sm"
                disabled={disabled}
                aria-label="Odaberite vrijeme početka"
              />
            }
          >
            <ClockIcon />
          </PopoverTrigger>
          <PopoverContent
            align="end"
            aria-label="Vrijeme početka"
            initialFocus={hourTrigger}
            finalFocus={clock}
            className="grid w-48 grid-cols-2 gap-3 p-3"
          >
            <TimePart
              id={`${id}-hour`}
              label="Sati"
              triggerRef={hourTrigger}
              options={hours}
              value={hour}
              onValueChange={(next) =>
                onValueChange(
                  `${next}:${minutes.includes(minute) ? minute : "00"}`,
                )
              }
            />
            <TimePart
              id={`${id}-minute`}
              label="Minute"
              options={minutes}
              value={minute}
              onValueChange={(next) =>
                onValueChange(`${hours.includes(hour) ? hour : "00"}:${next}`)
              }
            />
          </PopoverContent>
        </Popover>
      </InputGroupAddon>
    </InputGroup>
  );
}

function TimePart({
  id,
  label,
  options,
  value,
  onValueChange,
  triggerRef,
}: {
  id: string;
  label: string;
  options: string[];
  value: string;
  onValueChange: (value: string) => void;
  triggerRef?: Ref<HTMLButtonElement>;
}) {
  return (
    <Field className="gap-1.5">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        value={options.includes(value) ? value : null}
        onValueChange={(next) => next !== null && onValueChange(next)}
      >
        <SelectTrigger ref={triggerRef} id={id} className="w-full tabular-nums">
          <SelectValue placeholder="00" />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}
