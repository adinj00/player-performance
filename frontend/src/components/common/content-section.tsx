import type { ReactNode } from "react";

interface ContentSectionProps {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function ContentSection({
  title,
  description,
  actions,
  children,
}: ContentSectionProps) {
  const hasHeader = title || description || actions;

  return (
    <section className="bg-card rounded-xl">
      {hasHeader ? (
        <div className="flex flex-col gap-4 px-5 pt-5 md:flex-row md:items-start md:justify-between lg:px-6 lg:pt-6">
          <div className="min-w-0 space-y-1.5">
            {title ? (
              <h2 className="text-foreground text-panel-heading font-semibold">
                {title}
              </h2>
            ) : null}

            {description ? (
              <p className="text-muted-foreground max-w-3xl text-sm leading-6">
                {description}
              </p>
            ) : null}
          </div>

          {actions ? (
            <div className="flex shrink-0 items-center gap-2">{actions}</div>
          ) : null}
        </div>
      ) : null}

      <div className="p-5 lg:p-6">{children}</div>
    </section>
  );
}
