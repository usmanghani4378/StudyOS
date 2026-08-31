"use client";

import { useEffect, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import type { UIMessage } from "ai";
import { Square } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/*
 * The tutor surface: a transcript and a composer, nothing else. One
 * conversation per page load, in memory — leaving ends it. The empty
 * state offers real first questions; the composer is keyboard-first
 * (Enter asks, Shift+Enter breaks a line); Stop interrupts a stream.
 */

const EXAMPLES: readonly string[] = [
  "Derive the time period of a simple pendulum using Newton's second law, and state exactly where the small-angle approximation enters.",
  "Evaluate lim x->0 of sin(3x)/tan(5x), naming each rule you use at every step.",
  "Why does len({1.0, 1, True}) return 1 in Python? Explain using equality and hashing.",
];

export function TutorPanel() {
  const chat = useChat();
  const [draft, setDraft] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const pinnedRef = useRef(true);

  const busy = chat.status === "submitted" || chat.status === "streaming";

  /* Follow the stream only while the reader is already at the bottom. */
  useEffect(() => {
    function onScroll() {
      pinnedRef.current =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 160;
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (pinnedRef.current) bottomRef.current?.scrollIntoView({ block: "end" });
  }, [chat.messages]);

  function ask(text: string) {
    const question = text.trim();
    if (!question || busy) return;
    pinnedRef.current = true;
    setDraft("");
    void chat.sendMessage({ text: question });
  }

  return (
    <div>
      {chat.messages.length === 0 ? (
        <div className="border-rule border-t pt-8">
          <p className="text-ink-700 max-w-[60ch] text-sm leading-6">
            Ask one question at a time, the way you would raise a hand: what you tried, and where it
            stopped making sense.
          </p>
          <ul className="mt-5 space-y-2">
            {EXAMPLES.map((example) => (
              <li key={example}>
                <button
                  type="button"
                  onClick={() => ask(example)}
                  className="border-rule bg-paper-raised text-ink-700 hover:border-rule-strong hover:text-ink-950 w-full max-w-[60ch] rounded-xs border px-3.5 py-2.5 text-left text-[13px] leading-6 transition-colors"
                >
                  {example}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div role="log" aria-busy={busy} className="border-rule border-t">
          {chat.messages.map((message) => (
            <Turn key={message.id} message={message} />
          ))}
          {chat.error && (
            <p className="text-danger-700 border-rule border-t px-1 py-4 text-[13px] leading-6">
              {chat.error.message || "The tutor could not answer."} Ask again, or check the key in
              Settings.
            </p>
          )}
          <div ref={bottomRef} />
        </div>
      )}

      <div className="border-rule bg-paper sticky bottom-0 border-t pt-3 pb-1">
        <div className="flex items-end gap-2">
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                ask(draft);
              }
            }}
            rows={2}
            aria-label="Question for the tutor"
            placeholder="What are you stuck on?"
            className="border-rule-strong bg-paper-raised text-ink-900 placeholder:text-ink-400 focus:border-accent-400 min-h-[2.75rem] w-full resize-none rounded-xs border px-3 py-2 text-[13px] leading-6 outline-none"
          />
          {busy ? (
            <Button variant="secondary" size="sm" onClick={() => chat.stop()} className="shrink-0">
              <Square size={11} aria-hidden /> Stop
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              disabled={!draft.trim()}
              onClick={() => ask(draft)}
              className="shrink-0"
            >
              Ask
            </Button>
          )}
        </div>
        <p className="text-ink-500 text-2xs mt-1.5">
          Enter asks · Shift+Enter starts a new line · the answer streams with the key you
          configured
        </p>
      </div>
    </div>
  );
}

/** One transcript turn: labelled, rule-separated; code fences render mono. */
function Turn({ message }: { message: UIMessage }) {
  const isUser = message.role === "user";
  const text = message.parts
    .filter((part): part is { type: "text"; text: string } => part.type === "text")
    .map((part) => part.text)
    .join("\n");

  return (
    <div className="border-rule border-b py-5 last:border-b-0">
      <p className={cn("section-label mb-2", isUser ? "text-ink-600" : "text-accent-700")}>
        {isUser ? "You" : "Tutor"}
      </p>
      {isUser ? (
        <p className="text-ink-950 max-w-[68ch] text-[13.5px] leading-7 font-medium whitespace-pre-wrap">
          {text}
        </p>
      ) : (
        <div className="max-w-[68ch] space-y-3">{renderAnswer(text)}</div>
      )}
    </div>
  );
}

/** Answers render as plain paragraphs plus mono fenced code blocks. */
function renderAnswer(text: string) {
  const blocks = text.split("```");
  return blocks.map((block, index) => {
    if (index % 2 === 0) {
      const paragraph = block.replace(/^\n+|\n+$/g, "");
      if (!paragraph) return null;
      return (
        <p key={index} className="text-ink-800 text-[13.5px] leading-7 whitespace-pre-wrap">
          {paragraph}
        </p>
      );
    }
    const lines = block.replace(/^\n+|\n+$/g, "").split("\n");
    const first = lines.at(0) ?? "";
    const body = /^[a-zA-Z0-9+#-]{1,16}$/.test(first.trim())
      ? lines.slice(1).join("\n")
      : lines.join("\n");
    return (
      <pre
        key={index}
        className="border-rule bg-paper-raised num text-ink-900 overflow-x-auto rounded-xs border px-3.5 py-3 text-xs leading-6"
      >
        <code>{body}</code>
      </pre>
    );
  });
}
