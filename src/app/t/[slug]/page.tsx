"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { API_URL } from "@/lib/api";
import Chat from "@/components/Chat";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type TenantInfo = { slug: string; name: string; greeting?: string; examples?: string[] };

export default function TenantChatPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [tenant, setTenant] = useState<TenantInfo | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    fetch(`${API_URL}/tenant/${slug}`)
      .then(async (r) => (r.ok ? setTenant(await r.json()) : setNotFound(true)))
      .catch(() => setNotFound(true));
  }, [slug]);

  useEffect(() => {
    if (!loading && !user) router.replace(`/t/${slug}/login`);
  }, [loading, user, slug, router]);

  if (notFound)
    return <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">Perusahaan tidak ditemukan.</div>;
  if (loading || !user || !tenant)
    return <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">Memuat…</div>;

  // akun dari tenant lain (superadmin/admin/tenant lain) tidak boleh chat di sini
  if (user.role !== "user" || user.tenant !== slug) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-sm">
        <p className="text-muted-foreground">Akun Anda bukan pelanggan {tenant.name}.</p>
        <Button variant="outline" onClick={() => { logout(); router.replace(`/t/${slug}/login`); }}>
          Masuk sebagai pelanggan {tenant.name}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between px-4">
          <span className="font-semibold">{tenant.name}</span>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{user.username}</Badge>
            <Button variant="ghost" size="sm" onClick={() => router.push("/account")}>
              Akun
            </Button>
            <Button variant="outline" size="sm" onClick={() => { logout(); router.replace(`/t/${slug}/login`); }}>
              Keluar
            </Button>
          </div>
        </div>
      </header>
      <Chat greeting={tenant.greeting} examples={tenant.examples} />
    </div>
  );
}
