import { createUIMessageStream, createUIMessageStreamResponse } from "ai";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

import { TUTOR_SYSTEM_INSTRUCTION, isTutorConfigured, tutorModel } from "@/lib/tutor";

/*
 * The tutor's streaming route. @google/genai produces the tokens; the
 * Vercel AI SDK's official UI-message stream carries them to useChat —
 * no hand-rolled SSE, no provider adapter (see ADR-023). Inert unless
 * GEMINI_API_KEY is set: the route answers 503 and the page shows
 * setup steps instead of a composer.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Conversation window: the last N turns are sent; earlier turns drop. */
const MAX_TURNS = 24;
/** Per-text-part cap; the tutor is for questions, not payloads. */
const MAX_TEXT_CHARS = 8_000;

const partSchema = z.object({
  type: z.string(),
  text: z.string().optional(),
});

const messageSchema = z.object({
  role: z.enum(["user", "assistant", "system"]),
  parts: z.array(partSchema).default([]),
});

const bodySchema = z.object({
  messages: z.array(messageSchema).max(64),
});

/** useChat's UIMessages -> Google contents: text parts only, capped. */
function toContents(messages: z.infer<typeof bodySchema>["messages"]) {
  return messages
    .filter((message) => message.role !== "system")
    .slice(-MAX_TURNS)
    .map((message) => ({
      role: message.role === "assistant" ? ("model" as const) : ("user" as const),
      parts: message.parts
        .filter((part) => part.type === "text" && typeof part.text === "string" && part.text)
        .map((part) => ({ text: part.text!.slice(0, MAX_TEXT_CHARS) })),
    }))
    .filter((content) => content.parts.length > 0);
}

export async function POST(request: Request) {
  if (!isTutorConfigured()) {
    return Response.json(
      { error: "The tutor is not configured. Set GEMINI_API_KEY — see .env.example." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Malformed request." }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Malformed request." }, { status: 400 });
  }

  const contents = toContents(parsed.data.messages);
  if (contents.length === 0 || contents.at(-1)?.role !== "user") {
    return Response.json({ error: "Nothing to ask." }, { status: 400 });
  }

  const google = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

  const stream = createUIMessageStream({
    execute: async ({ writer }) => {
      const response = await google.models.generateContentStream({
        model: tutorModel(),
        contents,
        config: {
          systemInstruction: TUTOR_SYSTEM_INSTRUCTION,
          temperature: 0.2,
        },
      });

      writer.write({ type: "start" });
      const textId = crypto.randomUUID();
      writer.write({ type: "text-start", id: textId });

      for await (const chunk of response) {
        const delta = chunk.text;
        if (delta) writer.write({ type: "text-delta", id: textId, delta });
      }

      writer.write({ type: "text-end", id: textId });
      writer.write({ type: "finish" });
    },
    onError: () =>
      "The tutor stream failed. Check GEMINI_API_KEY and the model name, then ask again.",
  });

  return createUIMessageStreamResponse({ stream });
}
