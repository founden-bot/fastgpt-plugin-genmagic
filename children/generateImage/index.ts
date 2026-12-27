import z from "zod";
import { genmagicJsonRequest } from "../../client";

const IMAGE_TIMEOUT_MS = 180_000;

export const InputType = z.object({
  apiKey: z.string(),
  prompt: z.string().min(1).max(4000),
  model: z.string().optional(),
  size: z
    .enum(["1024x1024", "1536x1024", "1024x1536", "1792x1024", "1024x1792"])
    .optional(),
  outputFormat: z.enum(["png", "jpeg", "webp"]).optional(),
  referenceImageUrl: z.string().url().optional(),
});

export const OutputType = z.object({
  imageUrl: z.string(),
  model: z.string(),
  revisedPrompt: z.string().optional(),
  costCents: z.number().optional(),
});

type ImageApiResponse = {
  data?: { url?: string; revised_prompt?: string }[];
};

export async function tool(
  input: z.infer<typeof InputType>,
  signal?: AbortSignal,
): Promise<z.infer<typeof OutputType>> {
  const model = input.model?.trim() || "google/gemini-nano-banana-3";
  const payload: Record<string, unknown> = {
    prompt: input.prompt.trim(),
    model,
    n: 1,
    response_format: "url",
    ...(input.size ? { size: input.size } : {}),
    ...(input.outputFormat ? { output_format: input.outputFormat } : {}),
    ...(input.referenceImageUrl ? { image: input.referenceImageUrl } : {}),
  };

  const { data, headers } = await genmagicJsonRequest<ImageApiResponse>({
    apiKey: input.apiKey,
    method: "POST",
    path: "/images/generations",
    body: payload,
    timeoutMs: IMAGE_TIMEOUT_MS,
    signal,
  });

  const item = data.data?.[0];
  if (!item?.url) {
    throw new Error("GenMagic returned no image URL.");
  }

  const rawCost = headers.get("x-cost-cents");
  const costCents = rawCost !== null && Number.isFinite(Number(rawCost)) ? Number(rawCost) : undefined;

  return {
    imageUrl: item.url,
    model,
    ...(item.revised_prompt ? { revisedPrompt: item.revised_prompt } : {}),
    ...(costCents !== undefined ? { costCents } : {}),
  };
}
