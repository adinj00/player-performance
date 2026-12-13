import { NavLink } from "react-router-dom";

import { navigationGroups } from "@/app/route-paths";
import { UserMenu } from "@/features/auth";
import { useSession } from "@/features/auth/hooks/use-session";
import { cn } from "@/lib/utils";

interface AppSidebarProps {
  className?: string;
  onNavigate?: () => void;
  reserveCloseButtonSpace?: boolean;
}

export function AppSidebar({
  className,
  onNavigate,
  reserveCloseButtonSpace = false,
}: AppSidebarProps) {
  const { user, isLoading } = useSession();
  const groups = navigationGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        item.path === "/imports"
          ? !isLoading &&
            (user?.primaryRole === "ADMIN" ||
              (user?.primaryRole === "DATA_OPERATOR" &&
                user.permissions.canImportData))
          : (item.path !== "/users" && item.path !== "/settings") ||
            (!isLoading && user?.primaryRole === "ADMIN"),
      ),
    }))
    .filter((group) => group.items.length > 0);
  return (
    <aside
      className={cn(
        "bg-sidebar text-sidebar-foreground flex h-full min-h-0 w-full max-w-72 flex-col",
        className,
      )}
    >
      <div className={cn("px-4 py-4", reserveCloseButtonSpace && "pr-16")}>
        <div className="flex items-center gap-3">
          <img
            aria-hidden="true"
            alt=""
            width={48}
            height={48}
            className="size-12 shrink-0"
            src="/fk-velez-mostar-logo.svg"
          />
          <div className="min-w-0">
            <p className="text-foreground font-heading truncate text-lg leading-tight">
              FK Velež Mostar
            </p>
            <p className="text-muted-foreground mt-0.5 truncate text-xs">
              Analitika učinka
            </p>
          </div>
        </div>
      </div>

      <nav
        aria-label="Glavna navigacija"
        className="flex-1 overflow-y-auto overscroll-contain px-3 py-5"
      >
        {groups.map((group) => (
          <div key={group.label} className="mb-5 last:mb-0">
            <p className="text-muted-foreground px-3 text-xs font-semibold">
              {group.label}
            </p>
            <ul className="mt-2 flex flex-col gap-1">
              {group.items.map((item) => {
                const Icon = item.icon;

                return (
                  <li key={item.label}>
                    <NavLink
                      to={item.path}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        cn(
                          "app-control app-focus-inset relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                          isActive
                            ? "button-primary text-primary-foreground font-semibold forced-colors:border forced-colors:border-[Highlight]"
                            : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground active:bg-secondary-hover",
                        )
                      }
                    >
                      <Icon
                        aria-hidden="true"
                        className="size-[18px] shrink-0"
                      />
                      <span>{item.label}</span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-sidebar-border border-t p-3">
        <UserMenu />
      </div>
    </aside>
  );
}
