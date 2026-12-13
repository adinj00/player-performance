import { Eye, EyeOff } from "lucide-react";
import { useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";

export function PasswordInput({
  registration,
  ...props
}: Omit<ComponentProps<"input">, "type" | "ref"> & {
  registration: UseFormRegisterReturn;
}) {
  const [visible, setVisible] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const selection = useRef<{
    start: number;
    end: number;
    direction: "forward" | "backward" | "none";
  } | null>(null);

  useLayoutEffect(() => {
    const saved = selection.current;
    if (saved) {
      inputRef.current?.setSelectionRange(
        saved.start,
        saved.end,
        saved.direction,
      );
      selection.current = null;
    }
  }, [visible]);

  function toggleVisibility() {
    const input = inputRef.current;
    if (input && input.selectionStart !== null && input.selectionEnd !== null) {
      selection.current = {
        start: input.selectionStart,
        end: input.selectionEnd,
        direction: input.selectionDirection ?? "none",
      };
    }
    setVisible((current) => !current);
  }

  return (
    <InputGroup>
      <InputGroupInput
        {...props}
        {...registration}
        type={visible ? "text" : "password"}
        ref={(input) => {
          inputRef.current = input;
          registration.ref(input);
        }}
      />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          size="icon-sm"
          aria-label={visible ? "Sakrij lozinku" : "Prikaži lozinku"}
          aria-pressed={visible}
          disabled={props.disabled}
          onClick={toggleVisibility}
        >
          {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}
