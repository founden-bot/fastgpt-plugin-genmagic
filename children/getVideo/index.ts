import z from "zod";
import { genmagicJsonRequest } from "../../client";

const VIDEO_POLL_TIMEOUT_MS = 60_000;

export const InputType = z.object({
  apiKey: z.string(),
  jobId: z.string().min(1).max(200),
});

export const OutputType = z.object({
  jobId: z.string(),
  status: z.string(),
  model: z.string().optional(),
  videoUrl: z.string().optional(),
  costCents: z.number().optional(),
  error: z.string().optional(),
});

type VideoPollResponse = {
  id?: string;
  status?: string;
  model?: string;
  url?: string;
  cost_cents?: number;
  error?: string;
};

export async function tool(
  input: z.infer<typeof InputType>,
  signal?: AbortSignal,
): Promise<z.infer<typeof OutputType>> {
  const safeId = input.jobId.trim();
  if (!/^[a-zA-Z0-9_-]+$/.test(safeId)) {
    throw new Error("Invalid GenMagic video job ID.");
  }

  const { data } = await genmagicJsonRequest<VideoPollResponse>({
    apiKey: input.apiKey,
    method: "GET",
    path: `/videos/${encodeURIComponent(safeId)}`,
    timeoutMs: VIDEO_POLL_TIMEOUT_MS,
    signal,
  });

  return {
    jobId: data.id || safeId,
    status: data.status || "processing",
    ...(data.model ? { model: data.model } : {}),
    ...(data.url ? { videoUrl: data.url } : {}),
    ...(typeof data.cost_cents === "number" ? { costCents: data.cost_cents } : {}),
    ...(data.error ? { error: data.error } : {}),
  };
}
