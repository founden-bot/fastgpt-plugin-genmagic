# GenMagic Plugin for FastGPT

Generate AI images, videos, and full music tracks inside [FastGPT](https://tryfastgpt.ai) using one pay-as-you-go [GenMagic](https://genmagic.co) API key covering 460+ models.

## Tools Included

- **Generate Image (`generateImage`)**: Text-to-image and reference-image editing with `google/gemini-nano-banana-3`, `black-forest-labs/flux-3-image-klein`, `black-forest-labs/flux-3-1-image`, `openai/gpt-image-2.6-flare`, `bytedance-seed/seedream-5-5`, and `recraft/recraft-v4.1`.
- **Create Video (`createVideo`)**: Start text-to-video or image-to-video jobs on `google/veo-3.1-lite`, `alibaba/wan-3.0`, `bytedance/seedance-2.6`, `meta/muse-video-2`, and `alibaba/happywan`.
- **Get Video Status (`getVideo`)**: Poll a video job ID until `completed` and retrieve its hosted MP4 URL. Failed renders are not billed.
- **Generate Music (`generateMusic`)**: Generate a full song or instrumental with `google/lyria-4` and return its hosted audio URL.

## Setup

1. Create an account and API key at [genmagic.co/get-api-key](https://genmagic.co/get-api-key) ($0.50 free starter credit after email verification; top-ups from $5 are valid for 12 months).
2. Paste your API key into the **GenMagic API Key** field in FastGPT plugin settings.

## Development

```bash
pnpm install
pnpm type-check
pnpm test
pnpm build
pnpm check
pnpm pack
```
