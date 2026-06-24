"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const nav =
    user?.role === "superadmin"
      ? [{ href: "/platform", label: "Platform" }]
      : user?.role === "admin"
        ? [{ href: "/admin", label: "Admin" }]
        : user?.tenant
          ? [{ href: `/t/${user.tenant}`, label: "Chat" }]
          : [];
  nav.push({ href: "/account", label: "Akun" });

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b">
        <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <span className="font-semibold">CS Chatbot</span>
            <nav className="flex items-center gap-1">
              {nav.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-sm transition-colors hover:bg-accent",
                    pathname === n.href ? "bg-accent font-medium" : "text-muted-foreground"
                  )}
                >
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-2">
            {user && (
              <Badge variant={user.role === "user" ? "secondary" : "default"}>
                {user.username} · {user.role}
                {user.tenant ? ` · ${user.tenant}` : ""}
              </Badge>
            )}
            <Button variant="outline" size="sm" onClick={handleLogout}>
              Keluar
            </Button>
          </div>
        </div>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
