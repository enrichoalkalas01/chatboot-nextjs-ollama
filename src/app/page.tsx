"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { API_URL } from "@/lib/api";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

type TenantLite = { slug: string; name: string };

export default function Landing() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [tenants, setTenants] = useState<TenantLite[]>([]);

  useEffect(() => {
    if (loading || !user) return;
    if (user.role === "superadmin") router.replace("/platform");
    else if (user.role === "admin") router.replace("/admin");
    else if (user.tenant) router.replace(`/t/${user.tenant}`);
  }, [loading, user, router]);

  useEffect(() => {
    fetch(`${API_URL}/tenants`)
      .then(async (r) => setTenants((await r.json()).tenants || []))
      .catch(() => {});
  }, []);

  if (loading || user) {
    return <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">Memuat…</div>;
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12">
      <h1 className="text-2xl font-semibold">Pilih Perusahaan</h1>
      <p className="mt-1 text-sm text-muted-foreground">Pilih perusahaan untuk mulai mengobrol dengan asistennya.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {tenants.map((t) => (
          <Link key={t.slug} href={`/t/${t.slug}`}>
            <Card className="transition-colors hover:bg-accent">
              <CardHeader>
                <CardTitle className="text-base">{t.name}</CardTitle>
                <CardDescription>/{t.slug}</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
        {tenants.length === 0 && <p className="text-sm text-muted-foreground">Belum ada perusahaan.</p>}
      </div>
      <p className="mt-8 text-sm text-muted-foreground">
        Staf/admin?{" "}
        <Link href="/login" className="text-primary hover:underline">
          Masuk di sini
        </Link>
      </p>
    </div>
  );
}
