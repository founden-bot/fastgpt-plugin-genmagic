import z from "zod";
import { genmagicMediaRequest } from "../../client";

const MUSIC_TIMEOUT_MS = 180_000;

export const InputType = z.object({
  apiKey: z.string(),
  prompt: z.string().min(1).max(2000),
  model: z.string().optional(),
});

export const OutputType = z.object({
  audioUrl: z.string(),
  contentType: z.string(),
  model: z.string(),
  costCents: z.number().optional(),
});

export async function tool(
  input: z.infer<typeof InputType>,
  signal?: AbortSignal,
): Promise<z.infer<typeof OutputType>> {
  const model = input.model?.trim() || "google/lyria-4";
  const { headers } = await genmagicMediaRequest({
    apiKey: input.apiKey,
    path: "/audio/music",
    body: {
      prompt: input.prompt.trim(),
      model,
    },
    timeoutMs: MUSIC_TIMEOUT_MS,
    signal,
  });

  const audioUrl = headers.get("x-media-url");
  if (!audioUrl) {
    throw new Error("GenMagic returned audio bytes without a hosted X-Media-Url header.");
  }

  const rawCost = headers.get("x-cost-cents");
  const costCents = rawCost !== null && Number.isFinite(Number(rawCost)) ? Number(rawCost) : undefined;

  return {
    audioUrl,
    contentType: headers.get("content-type") || "audio/mpeg",
    model,
    ...(costCents !== undefined ? { costCents } : {}),
  };
}
