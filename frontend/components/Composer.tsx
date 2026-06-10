"use client";

import { useState } from "react";
import type { Tone } from "@/lib/api";

const TONES: { value: Tone; label: string }[] = [
  { value: "professional", label: "Professional" },
  { value: "friendly", label: "Friendly" },
  { value: "formal", label: "Formal" },
  { value: "casual", label: "Casual" },
];

interface ComposerProps {
  onSend: (prompt: string, tone: Tone) => void;
  disabled: boolean;
}

export default function Composer({ onSend, disabled }: ComposerProps) {
  const [prompt, setPrompt] = useState("");
  const [tone, setTone] = useState<Tone>("professional");

  function submit() {
    const text = prompt.trim();
    if (text.length < 3 || disabled) return;
    onSend(text, tone);
    setPrompt("");
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  return (
    <div className="border-t border-slate-800 bg-[#0b0f17]/80 px-4 py-3 backdrop-blur">
      <div className="mx-auto max-w-3xl">
        <div className="rounded-2xl border border-slate-700 bg-[#121826] p-2 shadow-lg focus-within:border-indigo-500">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={onKeyDown}
            rows={2}
            placeholder="Describe the email you need…  (e.g. Follow-up after an interview)"
            className="w-full resize-none bg-transparent px-2 py-1.5 text-sm leading-relaxed text-slate-100 placeholder-slate-500 outline-none"
          />
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-500">Tone</span>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as Tone)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-xs outline-none focus:border-indigo-500"
              >
                {TONES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={submit}
              disabled={disabled || prompt.trim().length < 3}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Generate
              <span className="text-base leading-none">↑</span>
            </button>
          </div>
        </div>
        <p className="mt-1.5 text-center text-[11px] text-slate-600">
          Enter to send · Shift+Enter for a new line
        </p>
      </div>
    </div>
  );
}
