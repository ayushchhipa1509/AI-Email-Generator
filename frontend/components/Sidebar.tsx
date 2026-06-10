"use client";

import { useState } from "react";
import type { HistoryItem, ProviderInfo } from "@/lib/api";

interface SidebarProps {
  providers: ProviderInfo[];
  selectedProvider: string;
  onSelectProvider: (name: string) => void;
  keys: Record<string, string>;
  onSaveKey: (provider: string, key: string) => void;
  history: HistoryItem[];
  onOpenHistory: (item: HistoryItem) => void;
  onClearHistory: () => void;
  onNewChat: () => void;
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({
  providers,
  selectedProvider,
  onSelectProvider,
  keys,
  onSaveKey,
  history,
  onOpenHistory,
  onClearHistory,
  onNewChat,
  open,
  onClose,
}: SidebarProps) {
  const [settingsOpen, setSettingsOpen] = useState(true);

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-20 bg-black/50 md:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-72 flex-col border-r border-slate-800 bg-[#0d121c] transition-transform md:static md:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="flex items-center gap-2 px-4 py-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-bold">
            ✦
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold">MailCraft AI</p>
            <p className="text-[11px] text-slate-500">Email generator</p>
          </div>
        </div>

        <div className="px-3">
          <button
            onClick={onNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800/40 px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
          >
            <span className="text-lg leading-none">＋</span> New email
          </button>
        </div>

        <div className="mt-4 flex-1 overflow-y-auto px-3 pb-4">
          {/* Settings */}
          <SectionHeader
            label="Settings"
            open={settingsOpen}
            onToggle={() => setSettingsOpen((v) => !v)}
          />
          {settingsOpen && (
            <div className="mt-2 space-y-3">
              <div>
                <label className="mb-1 block text-[11px] uppercase tracking-wide text-slate-500">
                  AI model
                </label>
                <select
                  value={selectedProvider}
                  onChange={(e) => onSelectProvider(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm outline-none focus:border-indigo-500"
                >
                  {providers.map((p) => (
                    <option key={p.name} value={p.name}>
                      {labelFor(p.name)} · {p.model}
                    </option>
                  ))}
                </select>
              </div>

              <ProviderKeyField
                key={selectedProvider}
                provider={providers.find((p) => p.name === selectedProvider)}
                value={keys[selectedProvider] || ""}
                onSave={(k) => onSaveKey(selectedProvider, k)}
              />
            </div>
          )}

          {/* History */}
          <div className="mt-6 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              History
            </span>
            {history.length > 0 && (
              <button
                onClick={onClearHistory}
                className="text-[11px] text-slate-500 hover:text-red-400"
              >
                Clear
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <p className="mt-2 text-xs text-slate-600">No emails yet.</p>
          ) : (
            <ul className="mt-2 space-y-1">
              {history.map((h) => (
                <li key={h.id}>
                  <button
                    onClick={() => onOpenHistory(h)}
                    className="group w-full rounded-lg px-2.5 py-2 text-left transition hover:bg-slate-800/60"
                  >
                    <p className="truncate text-[13px] text-slate-200">
                      {h.subject}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {labelFor(h.provider)} · {h.tone}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-t border-slate-800 px-4 py-3 text-[11px] text-slate-600">
          FastAPI · Next.js · Multi-provider
        </div>
      </aside>
    </>
  );
}

function SectionHeader({
  label,
  open,
  onToggle,
}: {
  label: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      onClick={onToggle}
      className="flex w-full items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-slate-500 hover:text-slate-300"
    >
      {label}
      <span className={`transition ${open ? "rotate-90" : ""}`}>›</span>
    </button>
  );
}

function ProviderKeyField({
  provider,
  value,
  onSave,
}: {
  provider?: ProviderInfo;
  value: string;
  onSave: (key: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  const [show, setShow] = useState(false);

  if (!provider) return null;

  // Already configured server-side via .env — no need to ask.
  if (provider.configured) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-emerald-600/30 bg-emerald-500/5 px-2.5 py-2 text-xs text-emerald-300">
        <span className="h-2 w-2 rounded-full bg-emerald-400" />
        Key configured in .env
      </div>
    );
  }

  const saved = value.length > 0;

  return (
    <div>
      <label className="mb-1 block text-[11px] uppercase tracking-wide text-slate-500">
        {labelFor(provider.name)} API key
      </label>
      <div className="flex gap-1.5">
        <input
          type={show ? "text" : "password"}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Paste key…"
          // Keep password managers / extensions from injecting into this field,
          // which can break React hydration and freeze the whole page.
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          data-lpignore="true"
          data-1p-ignore="true"
          data-form-type="other"
          suppressHydrationWarning
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs outline-none focus:border-indigo-500"
        />
        <button
          onClick={() => setShow((s) => !s)}
          className="rounded-lg border border-slate-700 px-2 text-xs text-slate-400 hover:text-slate-200"
          title={show ? "Hide" : "Show"}
        >
          {show ? "🙈" : "👁"}
        </button>
      </div>
      <div className="mt-1.5 flex items-center justify-between">
        <span
          className={`text-[11px] ${
            saved ? "text-emerald-400" : "text-amber-400"
          }`}
        >
          {saved ? "● saved in this browser" : "● not set"}
        </span>
        <button
          onClick={() => onSave(draft)}
          className="rounded-md bg-indigo-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-indigo-500"
        >
          Save
        </button>
      </div>
    </div>
  );
}

function labelFor(name: string): string {
  const map: Record<string, string> = {
    openai: "OpenAI",
    anthropic: "Claude",
    gemini: "Gemini",
    openrouter: "OpenRouter",
  };
  return map[name] || name;
}
