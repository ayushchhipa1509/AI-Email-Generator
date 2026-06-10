"use client";

import { useEffect, useRef, useState } from "react";
import Sidebar from "@/components/Sidebar";
import Composer from "@/components/Composer";
import ChatMessage, { type ChatMsg } from "@/components/ChatMessage";
import {
  clearHistory,
  DEFAULT_PROVIDERS,
  fetchHistory,
  fetchProviders,
  loadKeys,
  saveKey,
  streamGenerate,
  type HistoryItem,
  type ProviderInfo,
  type Tone,
} from "@/lib/api";

const EXAMPLES = [
  "Write a follow-up email after an interview",
  "Generate a leave request email for next Monday",
  "Write a cold outreach email for a SaaS product",
  "Reply declining a meeting politely",
];

export default function Home() {
  const [providers, setProviders] = useState<ProviderInfo[]>(DEFAULT_PROVIDERS);
  const [selectedProvider, setSelectedProvider] = useState(
    DEFAULT_PROVIDERS[0].name,
  );
  const [keys, setKeys] = useState<Record<string, string>>({});

  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setKeys(loadKeys());
    fetchProviders()
      .then((list) => {
        if (list.length) {
          setProviders(list);
          const preferred = list.find((p) => p.configured) ?? list[0];
          setSelectedProvider(preferred.name);
        }
      })
      .catch(() => {
        // Keep the fallback catalog so the dropdown still works; the user can
        // pick a model and paste a key. We surface the connectivity issue only
        // when they actually try to generate.
      });
    loadHistory();
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  function loadHistory() {
    fetchHistory().then(setHistory).catch(() => {});
  }

  function onSaveKey(provider: string, key: string) {
    setKeys(saveKey(provider, key));
  }

  async function send(prompt: string, tone: Tone) {
    setBusy(true);
    setMessages((m) => [
      ...m,
      { role: "user", prompt, tone },
      { role: "assistant", body: "", streaming: true },
    ]);

    const apiKey = keys[selectedProvider];

    try {
      await streamGenerate(
        { prompt, tone, provider: selectedProvider, api_key: apiKey },
        (chunk) =>
          setMessages((m) => {
            const next = [...m];
            const last = next[next.length - 1];
            if (last.role === "assistant") last.body += chunk;
            return next;
          }),
        (final) => {
          setMessages((m) => {
            const next = [...m];
            next[next.length - 1] = {
              role: "assistant",
              subject: final.subject,
              body: final.body,
              provider: final.provider,
              model: final.model,
            };
            return next;
          });
          loadHistory();
        },
      );
    } catch (e) {
      const detail = e instanceof Error ? e.message : "Generation failed.";
      setMessages((m) => {
        const next = [...m];
        next[next.length - 1] = { role: "assistant", body: detail, error: true };
        return next;
      });
    } finally {
      setBusy(false);
    }
  }

  function openHistory(item: HistoryItem) {
    setMessages([
      { role: "user", prompt: item.prompt, tone: item.tone },
      {
        role: "assistant",
        subject: item.subject,
        body: item.body,
        provider: item.provider,
        model: item.model,
      },
    ]);
    setSidebarOpen(false);
  }

  async function onClearHistory() {
    await clearHistory();
    setHistory([]);
  }

  const empty = messages.length === 0;

  return (
    <div className="flex h-full">
      <Sidebar
        providers={providers}
        selectedProvider={selectedProvider}
        onSelectProvider={setSelectedProvider}
        keys={keys}
        onSaveKey={onSaveKey}
        history={history}
        onOpenHistory={openHistory}
        onClearHistory={onClearHistory}
        onNewChat={() => {
          setMessages([]);
          setSidebarOpen(false);
        }}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="flex items-center gap-3 border-b border-slate-800 px-4 py-3">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg border border-slate-700 px-2 py-1 text-slate-300 md:hidden"
          >
            ☰
          </button>
          <h1 className="text-sm font-semibold">AI Email Generator</h1>
          <span className="ml-auto text-xs text-slate-500">
            {providers.find((p) => p.name === selectedProvider)?.model}
          </span>
        </header>

        {/* Chat area */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto">
          {empty ? (
            <EmptyState
              onPick={(text) => send(text, "professional")}
              disabled={busy || !selectedProvider}
            />
          ) : (
            <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-6">
              {messages.map((m, i) => (
                <ChatMessage key={i} msg={m} />
              ))}
            </div>
          )}
        </div>

        <Composer onSend={send} disabled={busy || !selectedProvider} />
      </div>
    </div>
  );
}

function EmptyState({
  onPick,
  disabled,
}: {
  onPick: (text: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-2xl shadow-lg">
        ✦
      </div>
      <h2 className="text-2xl font-semibold">What email can I write for you?</h2>
      <p className="mt-2 text-sm text-slate-400">
        Describe your goal and pick a tone — I&apos;ll draft a complete,
        ready-to-send email with a subject line.
      </p>
      <div className="mt-6 grid w-full gap-2 sm:grid-cols-2">
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            disabled={disabled}
            onClick={() => onPick(ex)}
            className="rounded-xl border border-slate-800 bg-[#121826] px-4 py-3 text-left text-sm text-slate-300 transition hover:border-indigo-500/50 hover:bg-[#161d2d] disabled:opacity-50"
          >
            {ex}
          </button>
        ))}
      </div>
    </div>
  );
}
