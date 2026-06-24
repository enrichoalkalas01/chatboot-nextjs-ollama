"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { apiFetch, API_URL } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type TenantLite = { slug: string; name: string };

const empty = {
  slug: "",
  name: "",
  greeting: "",
  examples: "",
  persona: "",
  adminUsername: "",
  adminPassword: "",
  mongoUri: "",
  mongoDb: "",
  mongoCollection: "",
};

export default function Platform() {
  const [tenants, setTenants] = useState<TenantLite[]>([]);
  const [f, setF] = useState({ ...empty });
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const r = await fetch(`${API_URL}/tenants`);
      setTenants((await r.json()).tenants || []);
    } catch {
      toast.error("Gagal memuat daftar perusahaan");
    }
  }
  useEffect(() => {
    load();
  }, []);

  async function create() {
    if (!f.slug.trim() || !f.name.trim()) return toast.error("Slug & nama wajib");
    setBusy(true);
    try {
      const body: Record<string, unknown> = {
        slug: f.slug,
        name: f.name,
        greeting: f.greeting,
        examples: f.examples.split("\n").map((s) => s.trim()).filter(Boolean),
        persona: f.persona,
      };
      if (f.adminUsername && f.adminPassword) {
        body.adminUsername = f.adminUsername;
        body.adminPassword = f.adminPassword;
      }
      if (f.mongoUri) body.mongo = { uri: f.mongoUri, db: f.mongoDb, collection: f.mongoCollection };
      const r = await apiFetch("/tenants", { method: "POST", json: body });
      const j = await r.json();
      if (j.ok) {
        toast.success(`Perusahaan "${f.name}" dibuat`);
        setF({ ...empty });
        load();
      } else toast.error(j.error || "Gagal membuat perusahaan");
    } catch {
      toast.error("Gagal terhubung ke backend");
    } finally {
      setBusy(false);
    }
  }

  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF({ ...f, [k]: e.target.value });

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Platform — Perusahaan</h1>
        <p className="text-sm text-muted-foreground">Kelola perusahaan (tenant) yang memakai chatbot.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daftar Perusahaan ({tenants.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {tenants.map((t) => (
              <li key={t.slug} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span>
                  {t.name} <span className="text-muted-foreground">/{t.slug}</span>
                </span>
                <span className="flex gap-2">
                  <Link href={`/admin?tenant=${t.slug}`}>
                    <Button variant="outline" size="sm">Kelola</Button>
                  </Link>
                  <Link href={`/t/${t.slug}`} target="_blank">
                    <Button variant="ghost" size="sm">Buka chat</Button>
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Buat Perusahaan Baru</CardTitle>
          <CardDescription>Mongo & admin opsional. Greeting/persona bisa diubah nanti di Admin.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Slug (URL)</Label>
              <Input placeholder="acme" value={f.slug} onChange={set("slug")} />
            </div>
            <div className="space-y-2">
              <Label>Nama</Label>
              <Input placeholder="Acme Coffee" value={f.name} onChange={set("name")} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Greeting</Label>
            <Textarea placeholder="Selamat datang di…" value={f.greeting} onChange={set("greeting")} />
          </div>
          <div className="space-y-2">
            <Label>Contoh pertanyaan (satu per baris)</Label>
            <Textarea value={f.examples} onChange={set("examples")} />
          </div>
          <div className="space-y-2">
            <Label>Persona / instruksi AI</Label>
            <Textarea placeholder="Kamu asisten…" value={f.persona} onChange={set("persona")} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Admin username (opsional)</Label>
              <Input value={f.adminUsername} onChange={set("adminUsername")} />
            </div>
            <div className="space-y-2">
              <Label>Admin password (opsional)</Label>
              <Input type="password" value={f.adminPassword} onChange={set("adminPassword")} />
            </div>
          </div>
          <details className="text-sm">
            <summary className="cursor-pointer text-muted-foreground">Sumber produk (MongoDB, opsional)</summary>
            <div className="mt-3 space-y-3">
              <Input placeholder="MONGO_URI" value={f.mongoUri} onChange={set("mongoUri")} />
              <div className="grid grid-cols-2 gap-3">
                <Input placeholder="Database" value={f.mongoDb} onChange={set("mongoDb")} />
                <Input placeholder="Collection" value={f.mongoCollection} onChange={set("mongoCollection")} />
              </div>
            </div>
          </details>
          <Button onClick={create} disabled={busy}>
            {busy ? "Membuat…" : "Buat Perusahaan"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
