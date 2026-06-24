"use client";

import { useEffect, useRef, useState } from "react";
import { API_URL, getToken } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Message = { role: "user" | "assistant"; content: string };

type Stats = {
  promptTokens: number;
  promptTps: number;
  evalTokens: number;
  evalTps: number;
  totalMs: number;
  tools?: string[];
};

export default function Chat({ greeting, examples }: { greeting?: string; examples?: string[] }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const sessionId = useRef<string>("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    sessionId.current = crypto.randomUUID();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send(text: string) {
    const msg = text.trim();
    if (!msg || loading) return;
    setInput("");
    setLoading(true);
    setStats(null);
    setMessages((m) => [...m, { role: "user", content: msg }, { role: "assistant", content: "" }]);

    try {
      const res = await fetch(`${API_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ sessionId: sessionId.current, message: msg }),
      });
      if (!res.body) throw new Error("No response body");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const events = buf.split("\n\n");
        buf = events.pop() ?? "";
        for (const evt of events) {
          const dataLine = evt.split("\n").find((l) => l.startsWith("data:"));
          if (!dataLine) continue;
          const payload = dataLine.slice(5).trim();
          if (!payload) continue;
          try {
            const json = JSON.parse(payload);
            if (json.token) {
              setMessages((m) => {
                const next = [...m];
                next[next.length - 1] = { role: "assistant", content: next[next.length - 1].content + json.token };
                return next;
              });
            } else if (json.stats) setStats(json.stats as Stats);
          } catch {
            // ignore
          }
        }
      }
    } catch {
      setMessages((m) => {
        const next = [...m];
        next[next.length - 1] = { role: "assistant", content: "Maaf, terjadi kesalahan koneksi ke server." };
        return next;
      });
    } finally {
      setLoading(false);
    }
  }

  const showGreeting = messages.length === 0;

  return (
    <div className="flex flex-1 flex-col w-full max-w-3xl mx-auto px-4 py-6">
      <div className="flex-1 overflow-y-auto space-y-3 rounded-lg border p-4">
        {showGreeting && (
          <div className="space-y-3">
            <div className="text-left">
              <span className="inline-block whitespace-pre-wrap rounded-2xl bg-muted px-4 py-2 text-sm">
                {greeting || "Halo! Ada yang bisa saya bantu?"}
              </span>
            </div>
            {examples && examples.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {examples.map((q) => (
                  <button
                    key={q}
                    onClick={() => send(q)}
                    disabled={loading}
                    className="rounded-full border px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "text-right" : "text-left"}>
            <span
              className={`inline-block whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm ${
                m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
              }`}
            >
              {m.content || (loading ? "…" : "")}
            </span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {stats && (
        <p className="mt-2 text-xs text-muted-foreground font-mono">
          {stats.tools && stats.tools.length > 0 && <>🔧 {stats.tools.join(", ")}{" | "}</>}
          ⏱ prompt {stats.promptTokens} tok · {stats.promptTps} t/s{" | "}jawaban {stats.evalTokens} tok ·{" "}
          {stats.evalTps} t/s{" | "}total {(stats.totalMs / 1000).toFixed(1)}s
        </p>
      )}

      <div className="mt-4 flex gap-2">
        <Input
          placeholder="Tulis pesan…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send(input)}
          disabled={loading}
        />
        <Button onClick={() => send(input)} disabled={loading}>
          Kirim
        </Button>
      </div>
    </div>
  );
}
