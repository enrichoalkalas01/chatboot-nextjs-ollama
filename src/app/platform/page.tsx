"use client";

import Platform from "@/components/Platform";
import { Protected } from "@/components/Protected";
import { AppShell } from "@/components/AppShell";

export default function PlatformPage() {
  return (
    <Protected roles={["superadmin"]}>
      <AppShell>
        <Platform />
      </AppShell>
    </Protected>
  );
}
