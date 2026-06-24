"use client";

import Admin from "@/components/Admin";
import { Protected } from "@/components/Protected";
import { AppShell } from "@/components/AppShell";

export default function AdminPage() {
  return (
    <Protected roles={["admin", "superadmin"]}>
      <AppShell>
        <Admin />
      </AppShell>
    </Protected>
  );
}
