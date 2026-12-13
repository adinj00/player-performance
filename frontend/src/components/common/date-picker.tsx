import { format } from "date-fns";
import { bs } from "date-fns/locale/bs";
import { CalendarIcon } from "lucide-react";
import { useState, type ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/date-format";

interface DatePickerProps {
  id: string;
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  disabledDates?: ComponentProps<typeof Calendar>["disabled"];
  className?: string;
  ref?: ComponentProps<"button">["ref"];
  required?: boolean;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}

function fromIso(value?: string) {
  if (!value) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function toIso(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function DatePicker({
  id,
  value,
  onChange,
  placeholder = "Odaberite datum",
  disabled,
  disabledDates,
  className,
  ref,
  required,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const selected = fromIso(value);
  const requiredId = required ? `${id}-required` : undefined;
  const description = [requiredId, describedBy].filter(Boolean).join(" ");
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            id={id}
            ref={ref}
            aria-labelledby={labelledBy}
            aria-describedby={description || undefined}
            variant="field"
            className={cn("w-full justify-start", className)}
            disabled={disabled}
            aria-invalid={ariaInvalid}
            aria-label={ariaLabel}
          />
        }
      >
        <CalendarIcon data-icon="inline-start" />
        {selected ? formatDate(value!) : placeholder}
      </PopoverTrigger>
      {required && (
        <span id={requiredId} className="sr-only">
          Obavezno polje.
        </span>
      )}
      <PopoverContent
        align="start"
        collisionPadding={2}
        className="w-auto overflow-hidden p-0"
      >
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected}
          disabled={disabledDates}
          onSelect={(date) => {
            if (date) {
              onChange(toIso(date));
              setOpen(false);
            }
          }}
          captionLayout="dropdown"
          locale={bs}
          labels={{
            labelMonthDropdown: () => "Mjesec",
            labelYearDropdown: () => "Godina",
            labelPrevious: () => "Prethodni mjesec",
            labelNext: () => "Sljedeći mjesec",
            labelDayButton: (date, { today, selected }) =>
              [
                format(date, "PPPP", { locale: bs }),
                today && "Danas",
                selected && "Odabrano",
              ]
                .filter(Boolean)
                .join(", "),
          }}
          weekStartsOn={1}
        />
      </PopoverContent>
    </Popover>
  );
}
