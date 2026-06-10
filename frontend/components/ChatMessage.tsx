"use client";

import { useState } from "react";

export interface UserMessage {
  role: "user";
  prompt: string;
  tone: string;
}

export interface AssistantMessage {
  role: "assistant";
  subject?: string;
  body: string;
  provider?: string;
  model?: string;
  streaming?: boolean;
  error?: boolean;
}

export type ChatMsg = UserMessage | AssistantMessage;

const TONE_BADGE: Record<string, string> = {
  professional: "bg-indigo-500/15 text-indigo-300",
  friendly: "bg-emerald-500/15 text-emerald-300",
  formal: "bg-sky-500/15 text-sky-300",
  casual: "bg-amber-500/15 text-amber-300",
};

export default function ChatMessage({ msg }: { msg: ChatMsg }) {
  if (msg.role === "user") {
    return (
      <div className="flex animate-fadeup justify-end">
        <div className="max-w-[80%] rounded-2xl rounded-br-sm bg-indigo-600 px-4 py-2.5 text-sm shadow-lg">
          <span
            className={`mb-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
              TONE_BADGE[msg.tone] || "bg-white/15 text-white"
            }`}
          >
            {msg.tone}
          </span>
          <p className="whitespace-pre-wrap leading-relaxed">{msg.prompt}</p>
        </div>
      </div>
    );
  }

  return <AssistantBubble msg={msg} />;
}

function AssistantBubble({ msg }: { msg: AssistantMessage }) {
  const [copied, setCopied] = useState(false);

  function copy() {
    const text = msg.subject
      ? `Subject: ${msg.subject}\n\n${msg.body}`
      : msg.body;
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  if (msg.error) {
    return (
      <div className="flex animate-fadeup justify-start">
        <div className="max-w-[85%] rounded-2xl rounded-bl-sm border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {msg.body}
        </div>
      </div>
    );
  }

  if (msg.streaming) {
    return (
      <div className="flex animate-fadeup justify-start gap-3">
        <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs">
          ✦
        </div>
        <div className="flex items-center gap-3 rounded-2xl rounded-bl-sm border border-slate-800 bg-[#121826] px-4 py-3 text-sm text-slate-400 shadow-lg">
          <Spinner />
          Drafting your email…
        </div>
      </div>
    );
  }

  return (
    <div className="flex animate-fadeup justify-start gap-3">
      <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs">
        ✦
      </div>
      <div className="max-w-[85%] flex-1">
        <div className="rounded-2xl rounded-bl-sm border border-slate-800 bg-[#121826] shadow-lg">
          {msg.subject && (
            <div className="border-b border-slate-800 px-4 py-2.5">
              <span className="text-[10px] uppercase tracking-wide text-slate-500">
                Subject
              </span>
              <p className="text-sm font-semibold text-indigo-300">
                {msg.subject}
              </p>
            </div>
          )}
          <div className="px-4 py-3">
            <pre className="whitespace-pre-wrap break-words font-sans text-[13.5px] leading-relaxed text-slate-100">
              {msg.body}
            </pre>
          </div>
        </div>

        {!msg.streaming && (
          <div className="mt-1.5 flex items-center gap-3 px-1 text-[11px] text-slate-500">
            <button
              onClick={copy}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 hover:bg-slate-800 hover:text-slate-200"
            >
              {copied ? "✓ Copied" : "⧉ Copy"}
            </button>
            {msg.provider && (
              <span>
                {msg.provider} · {msg.model}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin text-indigo-400" viewBox="0 0 24 24" fill="none">
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.4 0 0 5.4 0 12h4z"
      />
    </svg>
  );
}
