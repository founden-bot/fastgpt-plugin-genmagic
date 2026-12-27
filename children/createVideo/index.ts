import z from "zod";
import { genmagicJsonRequest } from "../../client";

const VIDEO_START_TIMEOUT_MS = 60_000;

export const InputType = z.object({
  apiKey: z.string(),
  prompt: z.string().min(1).max(4000),
  model: z.string().optional(),
  duration: z.number().int().min(2).max(45).optional(),
  aspectRatio: z.enum(["16:9", "9:16", "1:1", "4:3", "3:4"]).optional(),
  resolution: z.enum(["480p", "720p", "1080p"]).optional(),
  generateAudio: z.boolean().optional(),
  imageUrl: z.string().url().optional(),
});

export const OutputType = z.object({
  jobId: z.string(),
  status: z.string(),
  model: z.string(),
  statusUrl: z.string(),
});

type VideoCreateResponse = {
  id?: string;
  status?: string;
  model?: string;
  status_url?: string;
};

export async function tool(
  input: z.infer<typeof InputType>,
  signal?: AbortSignal,
): Promise<z.infer<typeof OutputType>> {
  const model = input.model?.trim() || "google/veo-3.1-lite";
  const payload: Record<string, unknown> = {
    prompt: input.prompt.trim(),
    model,
    ...(input.duration !== undefined ? { duration: input.duration } : {}),
    ...(input.aspectRatio ? { aspect_ratio: input.aspectRatio } : {}),
    ...(input.resolution ? { resolution: input.resolution } : {}),
    ...(input.generateAudio !== undefined ? { generate_audio: input.generateAudio } : {}),
    ...(input.imageUrl ? { image: input.imageUrl } : {}),
  };

  const { data } = await genmagicJsonRequest<VideoCreateResponse>({
    apiKey: input.apiKey,
    method: "POST",
    path: "/videos",
    body: payload,
    timeoutMs: VIDEO_START_TIMEOUT_MS,
    signal,
  });

  if (!data.id) {
    throw new Error("GenMagic did not return a video job ID.");
  }

  return {
    jobId: data.id,
    status: data.status || "queued",
    model: data.model || model,
    statusUrl: data.status_url || `/api/v1/videos/${data.id}`,
  };
}
