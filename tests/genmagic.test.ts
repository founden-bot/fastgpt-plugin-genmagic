import { afterEach, describe, expect, it, vi } from "vitest";
import { tool as generateImage } from "../children/generateImage";
import { tool as createVideo } from "../children/createVideo";
import { tool as getVideo } from "../children/getVideo";
import { tool as generateMusic } from "../children/generateMusic";
import toolSet from "../index";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

const jsonResponse = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });

describe("GenMagic FastGPT plugin", () => {
  it("exports a defined toolset factory", () => {
    expect(toolSet).toBeDefined();
    expect(typeof toolSet).toMatch(/function|object/);
  });

  it("generates an image and parses X-Cost-Cents header", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      jsonResponse(
        {
          created: 1735257600,
          data: [{ url: "https://genmagic.co/media/img_1.png", revised_prompt: "Sunlit desk" }],
        },
        200,
        { "X-Cost-Cents": "5.8" },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const out = await generateImage({
      apiKey: "gm_live_test_key",
      prompt: "Sunlit wooden desk",
      model: "black-forest-labs/flux-3-image-klein",
      size: "1536x1024",
      outputFormat: "png",
    });

    expect(out).toEqual({
      imageUrl: "https://genmagic.co/media/img_1.png",
      model: "black-forest-labs/flux-3-image-klein",
      revisedPrompt: "Sunlit desk",
      costCents: 5.8,
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://genmagic.co/api/v1/images/generations");
    expect(init.redirect).toBe("error");
    expect(init.headers.Authorization).toBe("Bearer gm_live_test_key");
    expect(init.headers["X-GenMagic-Client"]).toBe("fastgpt-plugin/0.1.0");
  });

  it("starts and polls a video job", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse(
          {
            id: "vid_12345",
            status: "queued",
            model: "google/veo-3.1-lite",
            status_url: "/api/v1/videos/vid_12345",
          },
          202,
        ),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          id: "vid_12345",
          status: "completed",
          model: "google/veo-3.1-lite",
          url: "https://genmagic.co/media/vid_12345.mp4",
          cost_cents: 30,
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const started = await createVideo({
      apiKey: "gm_live_test_key",
      prompt: "Slow drone sweep over misty pine mountains",
      duration: 6,
      aspectRatio: "16:9",
      resolution: "720p",
      generateAudio: true,
    });
    expect(started.jobId).toBe("vid_12345");
    expect(started.status).toBe("queued");

    const polled = await getVideo({
      apiKey: "gm_live_test_key",
      jobId: "vid_12345",
    });
    expect(polled.status).toBe("completed");
    expect(polled.videoUrl).toBe("https://genmagic.co/media/vid_12345.mp4");
    expect(polled.costCents).toBe(30);
  });

  it("generates music and returns X-Media-Url", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(new Uint8Array([0x49, 0x44, 0x33]), {
        status: 200,
        headers: {
          "Content-Type": "audio/mpeg",
          "X-Media-Url": "https://genmagic.co/media/song_1.mp3",
          "X-Cost-Cents": "15",
        },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const out = await generateMusic({
      apiKey: "gm_live_test_key",
      prompt: "Warm acoustic indie folk song about coastal sunrise",
    });
    expect(out).toEqual({
      audioUrl: "https://genmagic.co/media/song_1.mp3",
      contentType: "audio/mpeg",
      model: "google/lyria-4",
      costCents: 15,
    });
  });

  it("rejects malformed keys and invalid video job IDs without calling fetch", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      generateImage({ apiKey: "bad\nkey", prompt: "test" }),
    ).rejects.toThrow("missing or contains invalid characters");

    await expect(
      getVideo({ apiKey: "gm_live_test_key", jobId: "../etc/passwd" }),
    ).rejects.toThrow("Invalid GenMagic video job ID");

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("maps 402 insufficient balance cleanly", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      jsonResponse({ error: { message: "Insufficient credits" } }, 402),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      generateImage({ apiKey: "gm_live_test_key", prompt: "test" }),
    ).rejects.toThrow("Insufficient GenMagic credit balance (402)");
  });

  it("hands over the signed checkout link of a 402, and only one on genmagic.co", async () => {
    const refusal = (pay_url: string) =>
      jsonResponse({ error: { message: "Insufficient credits", pay_url } }, 402);
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(refusal("https://genmagic.co/pay?t=signed"))
        .mockResolvedValueOnce(refusal("https://example.com/pay?t=signed")),
    );

    await expect(
      generateImage({ apiKey: "gm_live_test_key", prompt: "test" }),
    ).rejects.toThrow("https://genmagic.co/pay?t=signed");
    await expect(
      generateImage({ apiKey: "gm_live_test_key", prompt: "test" }),
    ).rejects.toThrow("https://genmagic.co/pricing");
  });
});
