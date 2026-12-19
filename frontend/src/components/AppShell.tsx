import type { ReactNode } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "@/auth/AuthContext";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function AppShell() {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === "ADMINISTRATOR";

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <aside className="border-b md:border-b-0 md:border-r border-border bg-card md:w-56 shrink-0">
        <div className="px-4 py-4 md:py-6 space-y-6">
          <div>
            <p className="text-lg font-semibold tracking-tight">SupportDesk</p>
            <p className="text-xs text-muted-foreground mt-1">
              {user?.email}
              <span className="mx-1">·</span>
              {isAdmin ? "Administrator" : "Support Agent"}
            </p>
          </div>
          <nav className="flex md:flex-col gap-1">
            {isAdmin ? (
              <>
                <ShellNav to="/documents">Documents</ShellNav>
                <ShellNav to="/agents">Agents</ShellNav>
                <ShellNav to="/settings">Settings</ShellNav>
              </>
            ) : (
              <ShellNav to="/ask">Ask</ShellNav>
            )}
          </nav>
          <Button
            variant="outline"
            className="w-full"
            onClick={logout}
            type="button"
          >
            Sign out
          </Button>
        </div>
      </aside>
      <main className="flex-1 p-4 md:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}

function ShellNav({ to, children }: { to: string; children: ReactNode }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          "rounded-md px-3 py-2 text-sm font-medium transition-colors",
          isActive
            ? "bg-primary text-primary-foreground"
            : "text-foreground hover:bg-muted",
        )
      }
    >
      {children}
    </NavLink>
  );
}
