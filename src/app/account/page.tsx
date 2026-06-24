"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Protected } from "@/components/Protected";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/lib/auth";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

function ChangePassword() {
  const { user } = useAuth();
  const [oldPassword, setOld] = useState("");
  const [newPassword, setNew] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 6) return toast.error("Password baru minimal 6 karakter");
    setBusy(true);
    try {
      const r = await apiFetch("/auth/change-password", { method: "POST", json: { oldPassword, newPassword } });
      const j = await r.json();
      if (r.ok) {
        toast.success("Password berhasil diganti");
        setOld("");
        setNew("");
      } else toast.error(j.error || "Gagal mengganti password");
    } catch {
      toast.error("Gagal terhubung ke server");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-8 space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Akun</CardTitle>
          <CardDescription>
            Masuk sebagai <b>{user?.username}</b> ({user?.role}).
          </CardDescription>
        </CardHeader>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Ganti Password</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="o">Password lama</Label>
              <Input id="o" type="password" value={oldPassword} onChange={(e) => setOld(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="n">Password baru</Label>
              <Input id="n" type="password" value={newPassword} onChange={(e) => setNew(e.target.value)} required />
            </div>
            <Button type="submit" disabled={busy}>
              {busy ? "Memproses…" : "Simpan"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Protected>
      <AppShell>
        <ChangePassword />
      </AppShell>
    </Protected>
  );
}
