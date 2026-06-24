"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type Source = { source: string; chunks: number };
type Tenant = { slug: string; name: string; greeting?: string; examples?: string[]; persona?: string };

export default function Admin() {
  const { user } = useAuth();
  const [slug, setSlug] = useState<string | null>(null);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [sources, setSources] = useState<Source[]>([]);
  const [total, setTotal] = useState(0);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  // tenant admin -> tenant sendiri; superadmin -> dari ?tenant=
  useEffect(() => {
    if (!user) return;
    if (user.role === "admin") setSlug(user.tenant);
    else if (user.role === "superadmin") setSlug(new URLSearchParams(window.location.search).get("tenant"));
  }, [user]);

  const hdr = useCallback((): Record<string, string> => (slug ? { "x-tenant": slug } : {}), [slug]);

  const load = useCallback(async () => {
    if (!slug) return;
    try {
      const [sRes, tRes] = await Promise.all([
        apiFetch(`/admin/sources?tenant=${slug}`, { headers: hdr() }),
        apiFetch(`/admin/tenant?tenant=${slug}`, { headers: hdr() }),
      ]);
      const s = await sRes.json();
      const t = await tRes.json();
      if (s.ok) {
        setSources(s.sources);
        setTotal(s.total);
      }
      if (t.ok) setTenant(t.tenant);
    } catch {
      toast.error("Gagal terhubung ke backend");
    }
  }, [slug, hdr]);

  useEffect(() => {
    load();
  }, [load]);

  async function saveSettings() {
    if (!tenant) return;
    setBusy("settings");
    try {
      const r = await apiFetch(`/admin/tenant`, {
        method: "PUT",
        json: { ...tenant, tenant: slug },
        headers: hdr(),
      });
      const j = await r.json();
      if (j.ok) toast.success("Pengaturan disimpan");
      else toast.error(j.error || "Gagal menyimpan");
    } catch {
      toast.error("Gagal terhubung ke backend");
    } finally {
      setBusy("");
    }
  }

  async function addText() {
    if (!title.trim() || !content.trim()) return;
    setBusy("text");
    try {
      const r = await apiFetch("/admin/text", { method: "POST", json: { title, content, tenant: slug }, headers: hdr() });
      const j = await r.json();
      if (j.ok) {
        toast.success(`"${title}" ditambahkan (${j.chunks} chunk)`);
        setTitle("");
        setContent("");
        load();
      } else toast.error(j.error || "Gagal menambah knowledge");
    } catch {
      toast.error("Gagal terhubung ke backend");
    } finally {
      setBusy("");
    }
  }

  async function uploadFile() {
    const file = fileRef.current?.files?.[0];
    if (!file) return;
    setBusy("upload");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const r = await apiFetch("/admin/upload", { method: "POST", body: fd, headers: hdr() });
      const j = await r.json();
      if (j.ok) {
        toast.success(`"${file.name}" diproses (${j.chunks} chunk)`);
        if (fileRef.current) fileRef.current.value = "";
        load();
      } else toast.error(j.error || "Gagal upload");
    } catch {
      toast.error("Gagal terhubung ke backend");
    } finally {
      setBusy("");
    }
  }

  async function remove(key: string) {
    setBusy(key);
    try {
      const r = await apiFetch("/admin/source", { method: "DELETE", json: { key, tenant: slug }, headers: hdr() });
      const j = await r.json();
      if (j.ok) {
        toast.success(`"${key}" dihapus`);
        load();
      } else toast.error(j.error || "Gagal menghapus");
    } catch {
      toast.error("Gagal terhubung ke backend");
    } finally {
      setBusy("");
    }
  }

  if (!slug) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 text-sm text-muted-foreground">
        Pilih perusahaan yang ingin dikelola dari halaman Platform.
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Admin Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Mengelola <b>{tenant?.name || slug}</b>.
        </p>
      </div>

      {tenant && (
        <Card>
          <CardHeader>
            <CardTitle>Pengaturan Chatbot</CardTitle>
            <CardDescription>Identitas & sapaan yang dilihat pelanggan.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <Label>Nama perusahaan</Label>
              <Input value={tenant.name} onChange={(e) => setTenant({ ...tenant, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Greeting (sapaan pertama)</Label>
              <Textarea value={tenant.greeting || ""} onChange={(e) => setTenant({ ...tenant, greeting: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Contoh pertanyaan (satu per baris)</Label>
              <Textarea
                value={(tenant.examples || []).join("\n")}
                onChange={(e) => setTenant({ ...tenant, examples: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) })}
              />
            </div>
            <div className="space-y-2">
              <Label>Persona / instruksi AI</Label>
              <Textarea value={tenant.persona || ""} onChange={(e) => setTenant({ ...tenant, persona: e.target.value })} />
            </div>
            <Button onClick={saveSettings} disabled={busy === "settings"}>
              {busy === "settings" ? "Menyimpan…" : "Simpan pengaturan"}
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Tambah Knowledge (Teks)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <Label>Judul</Label>
            <Input placeholder="mis. Kebijakan Retur" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Isi</Label>
            <Textarea className="h-28" placeholder="Isi knowledge…" value={content} onChange={(e) => setContent(e.target.value)} />
          </div>
          <Button onClick={addText} disabled={busy === "text"}>
            {busy === "text" ? "Memproses…" : "Tambah"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Upload File</CardTitle>
          <CardDescription>.txt, .md, .pdf</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2">
            <Input ref={fileRef} type="file" accept=".txt,.md,.pdf" className="cursor-pointer" />
            <Button onClick={uploadFile} disabled={busy === "upload"}>
              {busy === "upload" ? "Mengunggah…" : "Upload"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Sumber Knowledge</CardTitle>
            <CardDescription>{total} chunk ter-index</CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={load}>
            ⟳ Refresh
          </Button>
        </CardHeader>
        <CardContent>
          {sources.length === 0 && <p className="text-sm text-muted-foreground">Belum ada knowledge.</p>}
          <ul className="divide-y">
            {sources.map((s) => (
              <li key={s.source} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span className="flex items-center gap-2 truncate">
                  <span className="truncate">{s.source}</span>
                  <Badge variant="secondary">{s.chunks} chunk</Badge>
                </span>
                <Button variant="ghost" size="sm" className="text-destructive shrink-0" onClick={() => remove(s.source)} disabled={busy === s.source}>
                  Hapus
                </Button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
