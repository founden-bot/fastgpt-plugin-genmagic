import {
  createToolHandler,
  defineInputSchema,
  defineOutputSchema,
  defineToolSet,
} from "@fastgpt-plugin/sdk-factory";
import z from "zod";
import {
  InputType as generateImageInputType,
  OutputType as generateImageOutputType,
  tool as generateImageTool,
} from "./children/generateImage";
import {
  InputType as createVideoInputType,
  OutputType as createVideoOutputType,
  tool as createVideoTool,
} from "./children/createVideo";
import {
  InputType as getVideoInputType,
  OutputType as getVideoOutputType,
  tool as getVideoTool,
} from "./children/getVideo";
import {
  InputType as generateMusicInputType,
  OutputType as generateMusicOutputType,
  tool as generateMusicTool,
} from "./children/generateMusic";

const secretSchema = z.object({
  apiKey: z.string().meta({
    title: "GenMagic API Key",
    description: "GenMagic API 密钥",
    "x-i18n": {
      title: { en: "GenMagic API Key", "zh-CN": "GenMagic API 密钥" },
      description: {
        en: "Pay-as-you-go API key from https://genmagic.co/get-api-key ($0.50 free starter credit).",
        "zh-CN": "在 https://genmagic.co/get-api-key 获取的按量付费 API 密钥（新账号含 $0.50 免费额度）。",
      },
    },
    isSecret: true,
  }),
});

const generateImageInputSchema = defineInputSchema({
  prompt: {
    type: z.string().min(1).max(4000),
    title: { en: "Prompt", "zh-CN": "提示词" },
    description: {
      en: "Text description of the image to generate or edit.",
      "zh-CN": "要生成或编辑的图像描述。",
    },
    isToolParam: true,
  },
  model: {
    type: z.string().optional(),
    title: { en: "Model", "zh-CN": "模型" },
    description: {
      en: "GenMagic image model ID (default: google/gemini-nano-banana-3). Also supports black-forest-labs/flux-3-image-klein, black-forest-labs/flux-3-1-image, openai/gpt-image-2.6-flare, bytedance-seed/seedream-5-5, recraft/recraft-v4.1.",
      "zh-CN": "GenMagic 图像模型 ID（默认 google/gemini-nano-banana-3），也支持 FLUX 3.1、GPT Image 2.6、Seedream 5.5、Recraft v4.1 等。",
    },
    isToolParam: true,
  },
  size: {
    type: z
      .enum(["1024x1024", "1536x1024", "1024x1536", "1792x1024", "1024x1792"])
      .optional(),
    title: { en: "Size", "zh-CN": "尺寸" },
    description: {
      en: "Output image dimensions (default: 1024x1024).",
      "zh-CN": "输出图像分辨率（默认 1024x1024）。",
    },
    isToolParam: true,
  },
  outputFormat: {
    type: z.enum(["png", "jpeg", "webp"]).optional(),
    title: { en: "Output format", "zh-CN": "输出格式" },
    description: {
      en: "Image file format: png, jpeg, or webp.",
      "zh-CN": "图像输出格式：png、jpeg 或 webp。",
    },
    isToolParam: true,
  },
  referenceImageUrl: {
    type: z.string().url().optional(),
    title: { en: "Reference image URL", "zh-CN": "参考图链接" },
    description: {
      en: "Optional HTTPS image URL to transform or edit (image-to-image).",
      "zh-CN": "可选的参考图 HTTPS 链接，用于图生图或图像编辑。",
    },
    isToolParam: true,
  },
});

const generateImageOutputSchema = defineOutputSchema({
  imageUrl: {
    type: z.string(),
    title: { en: "Image URL", "zh-CN": "图像链接" },
    description: {
      en: "Hosted URL of the generated image.",
      "zh-CN": "生成图像的托管链接。",
    },
  },
  model: {
    type: z.string(),
    title: { en: "Model", "zh-CN": "模型" },
    description: {
      en: "Model ID used to generate the image.",
      "zh-CN": "生成该图像所使用的模型 ID。",
    },
  },
  revisedPrompt: {
    type: z.string().optional(),
    title: { en: "Revised prompt", "zh-CN": "修订后的提示词" },
    description: {
      en: "Revised prompt returned by the model, if any.",
      "zh-CN": "模型返回的修订提示词（如有）。",
    },
  },
  costCents: {
    type: z.number().optional(),
    title: { en: "Cost (cents)", "zh-CN": "费用（美分）" },
    description: {
      en: "Metered cost of this generation in US cents.",
      "zh-CN": "本次生成的实际费用（美分）。",
    },
  },
});

const generateImageHandler = createToolHandler({
  inputSchema: generateImageInputSchema,
  outputSchema: generateImageOutputSchema,
  secretSchema: z.object({}),
  handler: async (input, ctx) => {
    const parsed = await generateImageInputType.parseAsync({
      ...input,
      ...ctx.secrets,
    });
    const out = await generateImageTool(parsed, ctx.signal);
    return generateImageOutputType.parseAsync(out);
  },
});

const createVideoInputSchema = defineInputSchema({
  prompt: {
    type: z.string().min(1).max(4000),
    title: { en: "Prompt", "zh-CN": "提示词" },
    description: {
      en: "Scene, subject, and motion description for the video clip.",
      "zh-CN": "视频画面的场景、主体与运镜描述。",
    },
    isToolParam: true,
  },
  model: {
    type: z.string().optional(),
    title: { en: "Model", "zh-CN": "模型" },
    description: {
      en: "GenMagic video model ID (default: google/veo-3.1-lite). Also supports alibaba/wan-3.0, bytedance-seed/seedance-2.6, meta/muse-video-2, alibaba/happywan.",
      "zh-CN": "GenMagic 视频模型 ID（默认 google/veo-3.1-lite），也支持 Wan 3.0、Seedance 2.6、Muse Video 2、HappyWan 等。",
    },
    isToolParam: true,
  },
  duration: {
    type: z.number().int().min(2).max(45).optional(),
    title: { en: "Duration (seconds)", "zh-CN": "时长（秒）" },
    description: {
      en: "Optional clip length in seconds.",
      "zh-CN": "可选视频时长（秒）。",
    },
    isToolParam: true,
  },
  aspectRatio: {
    type: z.enum(["16:9", "9:16", "1:1", "4:3", "3:4"]).optional(),
    title: { en: "Aspect ratio", "zh-CN": "宽高比" },
    description: {
      en: "Optional frame aspect ratio: 16:9, 9:16, 1:1, 4:3, or 3:4.",
      "zh-CN": "可选画面比例：16:9、9:16、1:1、4:3 或 3:4。",
    },
    isToolParam: true,
  },
  resolution: {
    type: z.enum(["480p", "720p", "1080p"]).optional(),
    title: { en: "Resolution", "zh-CN": "分辨率" },
    description: {
      en: "Optional video resolution: 480p, 720p, or 1080p.",
      "zh-CN": "可选视频分辨率：480p、720p 或 1080p。",
    },
    isToolParam: true,
  },
  generateAudio: {
    type: z.boolean().optional(),
    title: { en: "Generate audio", "zh-CN": "生成音频" },
    description: {
      en: "Whether to generate synchronized sound when supported by the model.",
      "zh-CN": "在模型支持时是否同步生成音效与人声。",
    },
    isToolParam: true,
  },
  imageUrl: {
    type: z.string().url().optional(),
    title: { en: "Opening frame URL", "zh-CN": "首帧图片链接" },
    description: {
      en: "Optional HTTPS image URL to animate (image-to-video).",
      "zh-CN": "可选首帧图片 HTTPS 链接，用于图生视频。",
    },
    isToolParam: true,
  },
});

const createVideoOutputSchema = defineOutputSchema({
  jobId: {
    type: z.string(),
    title: { en: "Job ID", "zh-CN": "任务 ID" },
    description: {
      en: "Video job ID to pass into getVideo for polling.",
      "zh-CN": "用于传入 getVideo 查询进度的视频任务 ID。",
    },
  },
  status: {
    type: z.string(),
    title: { en: "Status", "zh-CN": "状态" },
    description: {
      en: "Initial job status (queued).",
      "zh-CN": "任务初始状态（queued）。",
    },
  },
  model: {
    type: z.string(),
    title: { en: "Model", "zh-CN": "模型" },
    description: {
      en: "Video model ID running this job.",
      "zh-CN": "执行本次任务的视频模型 ID。",
    },
  },
  statusUrl: {
    type: z.string(),
    title: { en: "Status path", "zh-CN": "状态路径" },
    description: {
      en: "Relative API path to check job progress.",
      "zh-CN": "用于查询任务进度的 API 路径。",
    },
  },
});

const createVideoHandler = createToolHandler({
  inputSchema: createVideoInputSchema,
  outputSchema: createVideoOutputSchema,
  secretSchema: z.object({}),
  handler: async (input, ctx) => {
    const parsed = await createVideoInputType.parseAsync({
      ...input,
      ...ctx.secrets,
    });
    const out = await createVideoTool(parsed, ctx.signal);
    return createVideoOutputType.parseAsync(out);
  },
});

const getVideoInputSchema = defineInputSchema({
  jobId: {
    type: z.string().min(1).max(200),
    title: { en: "Job ID", "zh-CN": "任务 ID" },
    description: {
      en: "Video job ID returned by createVideo.",
      "zh-CN": "由 createVideo 返回的视频任务 ID。",
    },
    isToolParam: true,
  },
});

const getVideoOutputSchema = defineOutputSchema({
  jobId: {
    type: z.string(),
    title: { en: "Job ID", "zh-CN": "任务 ID" },
    description: { en: "Video job ID.", "zh-CN": "视频任务 ID。" },
  },
  status: {
    type: z.string(),
    title: { en: "Status", "zh-CN": "状态" },
    description: {
      en: "Current status: queued, processing, completed, or failed.",
      "zh-CN": "当前状态：queued、processing、completed 或 failed。",
    },
  },
  model: {
    type: z.string().optional(),
    title: { en: "Model", "zh-CN": "模型" },
    description: { en: "Video model ID.", "zh-CN": "视频模型 ID。" },
  },
  videoUrl: {
    type: z.string().optional(),
    title: { en: "Video URL", "zh-CN": "视频链接" },
    description: {
      en: "Hosted MP4 URL once status is completed.",
      "zh-CN": "状态为 completed 时返回的 MP4 视频链接。",
    },
  },
  costCents: {
    type: z.number().optional(),
    title: { en: "Cost (cents)", "zh-CN": "费用（美分）" },
    description: {
      en: "Final metered cost in US cents once completed.",
      "zh-CN": "完成后的实际费用（美分）。",
    },
  },
  error: {
    type: z.string().optional(),
    title: { en: "Error", "zh-CN": "错误信息" },
    description: {
      en: "Error message when status is failed (failed jobs are not billed).",
      "zh-CN": "当状态为 failed 时的错误信息（失败任务不扣费）。",
    },
  },
});

const getVideoHandler = createToolHandler({
  inputSchema: getVideoInputSchema,
  outputSchema: getVideoOutputSchema,
  secretSchema: z.object({}),
  handler: async (input, ctx) => {
    const parsed = await getVideoInputType.parseAsync({
      ...input,
      ...ctx.secrets,
    });
    const out = await getVideoTool(parsed, ctx.signal);
    return getVideoOutputType.parseAsync(out);
  },
});

const generateMusicInputSchema = defineInputSchema({
  prompt: {
    type: z.string().min(1).max(2000),
    title: { en: "Music prompt", "zh-CN": "音乐提示词" },
    description: {
      en: "Style, mood, instruments, or lyrics description for the song.",
      "zh-CN": "歌曲的风格、情绪、乐器或歌词描述。",
    },
    isToolParam: true,
  },
  model: {
    type: z.string().optional(),
    title: { en: "Model", "zh-CN": "模型" },
    description: {
      en: "GenMagic music model ID (default: google/lyria-4).",
      "zh-CN": "GenMagic 音乐模型 ID（默认 google/lyria-4）。",
    },
    isToolParam: true,
  },
});

const generateMusicOutputSchema = defineOutputSchema({
  audioUrl: {
    type: z.string(),
    title: { en: "Audio URL", "zh-CN": "音频链接" },
    description: {
      en: "Hosted URL of the generated music track.",
      "zh-CN": "生成音乐的托管音频链接。",
    },
  },
  contentType: {
    type: z.string(),
    title: { en: "Content type", "zh-CN": "内容类型" },
    description: {
      en: "Audio MIME type (e.g. audio/mpeg).",
      "zh-CN": "音频 MIME 类型（如 audio/mpeg）。",
    },
  },
  model: {
    type: z.string(),
    title: { en: "Model", "zh-CN": "模型" },
    description: {
      en: "Model ID used for generation.",
      "zh-CN": "本次生成使用的音乐模型 ID。",
    },
  },
  costCents: {
    type: z.number().optional(),
    title: { en: "Cost (cents)", "zh-CN": "费用（美分）" },
    description: {
      en: "Metered cost of this song in US cents.",
      "zh-CN": "本次生成的费用（美分）。",
    },
  },
});

const generateMusicHandler = createToolHandler({
  inputSchema: generateMusicInputSchema,
  outputSchema: generateMusicOutputSchema,
  secretSchema: z.object({}),
  handler: async (input, ctx) => {
    const parsed = await generateMusicInputType.parseAsync({
      ...input,
      ...ctx.secrets,
    });
    const out = await generateMusicTool(parsed, ctx.signal);
    return generateMusicOutputType.parseAsync(out);
  },
});

const toolSet = defineToolSet({
  manifest: {
    pluginId: "genmagic",
    name: {
      en: "GenMagic",
      "zh-CN": "GenMagic",
    },
    description: {
      en: "Generate AI images, videos (Veo 3.1, Wan 3.0, Seedance 2.6, Muse Video 2), and music (Lyria 4) across 460+ models on one pay-as-you-go GenMagic API key.",
      "zh-CN":
        "使用一个按量付费的 GenMagic API 密钥，在 FastGPT 中调用 460+ 图像、视频（Veo 3.1、Wan 3.0、Seedance 2.6、Muse Video 2）和音乐（Lyria 4）模型。",
    },
    version: "0.1.0",
    versionDescription: {
      en: "Initial GenMagic image, video, and music tools",
      "zh-CN": "初始版本：支持 GenMagic 图像、视频与音乐生成工具",
    },
    tags: ["multimodal"],
    author: "GenMagic",
  },
  secretSchema,
  children: [
    {
      id: "generateImage",
      name: { en: "Generate Image", "zh-CN": "生成图像" },
      description: {
        en: "Generate or edit an image with Nano Banana 3, FLUX 3.1, GPT Image 2.6, Seedream 5.5, or Recraft v4.1.",
        "zh-CN": "使用 Nano Banana 3、FLUX 3.1、GPT Image 2.6、Seedream 5.5 或 Recraft v4.1 生成或编辑图像。",
      },
      handler: generateImageHandler,
    },
    {
      id: "createVideo",
      name: { en: "Create Video", "zh-CN": "创建视频任务" },
      description: {
        en: "Start a text-to-video or image-to-video job on Veo 3.1, Wan 3.0, Seedance 2.6, Muse Video 2, or HappyWan.",
        "zh-CN": "使用 Veo 3.1、Wan 3.0、Seedance 2.6、Muse Video 2 或 HappyWan 启动文生视频或图生视频任务。",
      },
      handler: createVideoHandler,
    },
    {
      id: "getVideo",
      name: { en: "Get Video Status", "zh-CN": "查询视频状态" },
      description: {
        en: "Poll a GenMagic video job by ID and retrieve the finished MP4 URL once completed.",
        "zh-CN": "按任务 ID 查询 GenMagic 视频生成状态，并在完成后获取 MP4 链接。",
      },
      handler: getVideoHandler,
    },
    {
      id: "generateMusic",
      name: { en: "Generate Music", "zh-CN": "生成音乐" },
      description: {
        en: "Create a full AI song or instrumental track with Google Lyria 4 and return its hosted audio URL.",
        "zh-CN": "使用 Google Lyria 4 生成完整 AI 歌曲或伴奏，并返回托管音频链接。",
      },
      handler: generateMusicHandler,
    },
  ],
});

export default toolSet;
