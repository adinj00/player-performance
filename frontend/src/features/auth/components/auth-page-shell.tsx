import type { ReactNode } from "react";

import { PageHeader } from "@/components/common/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { themeIcons } from "@/features/auth/components/theme-options";
import { themeOptions, useTheme } from "@/lib/theme";

interface AuthPageShellProps {
  title: string;
  description: string;
  children: ReactNode;
}

export function AuthPageShell({
  title,
  description,
  children,
}: AuthPageShellProps) {
  const { mode, setMode } = useTheme();
  const ThemeIcon = themeIcons[mode];

  return (
    <main className="bg-surface grid min-h-svh place-items-center px-4 py-8 md:px-6 md:py-12">
      <div className="flex w-full max-w-lg flex-col gap-5 sm:gap-6">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <div className="flex min-w-0 items-center gap-3">
            <img
              alt=""
              width={48}
              height={48}
              className="size-12 shrink-0"
              src="/fk-velez-mostar-logo.svg"
            />
            <div>
              <p className="text-foreground font-heading text-lg leading-tight">
                FK Velež Mostar
              </p>
              <p className="text-muted-foreground mt-0.5 text-xs">
                Analitika učinka
              </p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span
              id="auth-theme-label"
              className="text-muted-foreground text-xs font-medium"
            >
              Tema
            </span>
            <Select
              value={mode}
              onValueChange={(value) => {
                if (value) setMode(value);
              }}
            >
              <SelectTrigger aria-labelledby="auth-theme-label">
                <ThemeIcon aria-hidden="true" />
                <SelectValue>
                  {themeOptions.find((option) => option.value === mode)?.label}
                </SelectValue>
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false} align="end">
                <SelectGroup>
                  {themeOptions.map(({ value, label }) => {
                    const Icon = themeIcons[value];
                    return (
                      <SelectItem key={value} value={value}>
                        <Icon aria-hidden="true" />
                        {label}
                      </SelectItem>
                    );
                  })}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>
        <Card className="gap-0 py-0 forced-colors:outline forced-colors:outline-1">
          <CardHeader className="px-5 pt-6 sm:px-7">
            <PageHeader title={title} description={description} />
          </CardHeader>
          <CardContent className="px-5 py-6 sm:px-7">{children}</CardContent>
        </Card>
      </div>
    </main>
  );
}
