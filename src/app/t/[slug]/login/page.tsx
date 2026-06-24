"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { API_URL } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function TenantLoginPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { user, loading, login } = useAuth();
  const [name, setName] = useState(slug);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`${API_URL}/tenant/${slug}`)
      .then(async (r) => r.ok && setName((await r.json()).name))
      .catch(() => {});
  }, [slug]);

  useEffect(() => {
    if (!loading && user?.role === "user" && user.tenant === slug) router.replace(`/t/${slug}`);
  }, [loading, user, slug, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const u = await login(username, password);
      if (u.role === "user" && u.tenant === slug) router.replace(`/t/${slug}`);
      else if (u.role === "superadmin") router.replace("/platform");
      else if (u.role === "admin") router.replace("/admin");
      else toast.error("Akun ini bukan pelanggan perusahaan ini");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal login");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-1 items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Masuk — {name}</CardTitle>
          <CardDescription>Masuk untuk mengobrol dengan asisten {name}.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="u">Username</Label>
              <Input id="u" value={username} onChange={(e) => setUsername(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="p">Password</Label>
              <Input id="p" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Memproses…" : "Masuk"}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Belum punya akun?{" "}
            <Link href={`/t/${slug}/register`} className="text-primary hover:underline">
              Daftar
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
