# GenMagic FastGPT 插件

使用一个按量付费的 [GenMagic](https://genmagic.co) API 密钥，在 [FastGPT](https://tryfastgpt.ai) 工作流中调用 460+ AI 图像、视频与音乐模型，无需订阅。

## 包含工具

- **生成图像 (`generateImage`)**：支持 Nano Banana 3、FLUX 3.1、GPT Image 2.6、Seedream 5.5、Recraft v4.1 等模型的文生图与参考图编辑。
- **创建视频任务 (`createVideo`)**：支持 Veo 3.1 Lite、Wan 3.0、Seedance 2.6、Muse Video 2、HappyWan 等模型的文生视频与图生视频。
- **查询视频状态 (`getVideo`)**：按任务 ID 查询视频生成状态，完成后返回托管 MP4 链接（失败不扣费）。
- **生成音乐 (`generateMusic`)**：调用 Google Lyria 4 生成完整歌曲或纯音乐，并返回托管音频链接。

## 配置方式

1. 前往 [genmagic.co/get-api-key](https://genmagic.co/get-api-key) 创建 API 密钥（验证邮箱即赠 $0.50 试用额度，按量充值 $5 起，充值额度自购买之日起 12 个月内有效）。
2. 在 FastGPT 插件设置中填入 **GenMagic API 密钥** 即可使用。
