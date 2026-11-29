# Open-source, self-hostable audio-driven talking-head models and free GPU compute (state as of Nov 2026)

Context: Tayyari / "Vigya" avatar. We need a single AI-generated portrait lip-synced to arbitrary TTS audio (Gnani/Sarvam; English, Hindi and 5 other Indian languages), for a hackathon demo or pilot at zero or near-zero cost.

Legend: **[V]** means verified this session from a primary source (repo README, arXiv paper, official docs). **[UNVERIFIED]** means it comes from prior knowledge or a third-party aggregator and was not checked against a primary source this session. Treat those as leads and check them before relying on them.

---

## Q1. Which open model gives the most realistic real-time result, and what is the minimum GPU for ~25 fps?

### Takeaway
There are two practical real-time paths. **MuseTalk 1.5 served through LiveTalking** is the most mature: MIT/Apache, WebRTC built in, 42–72 fps on 3080Ti–4090 class GPUs. Its limitation is that it re-lips an *idle video* of the avatar rather than animating a still photo, so we would first need a short idle clip of Vigya, which LivePortrait/EchoMimic/Hallo-style tools can make from the portrait. For true *single-photo* real-time with head motion, the newer options are **Ditto** (Ant Group, Apache-2.0, RTF 0.64–0.9 on an A100 with TensorRT, ~385 ms first frame) and **SoulX-FlashHead Lite** (Feb 2026, 1.3B, 96 fps on one RTX 4090). Both are less battle-tested as servers. A realistic minimum for ~25 fps MuseTalk is an RTX 3060/3080-class card. Wav2Lip runs at 60 fps on a 3060 but cannot be used commercially and looks blurry. On a free Colab/Kaggle T4, real-time MuseTalk at 25 fps is **not confirmed** and is probably marginal.

### Cited Findings
**MuseTalk 1.5 (Tencent Music Lyra Lab)**
- v1.5 inference code, training code and weights were released 28 Mar 2025, and v1.5 is the recommended version [V] — [MuseTalk GitHub](https://github.com/TMElyralab/MuseTalk)
- Claims "30fps+ on NVIDIA Tesla V100" for real-time inference [V] — [MuseTalk GitHub](https://github.com/TMElyralab/MuseTalk)
- Runs in fp16 on a 4 GB RTX 3050 Ti laptop, where an 8 s clip took ~5 min through the Gradio demo [V] — [MuseTalk GitHub](https://github.com/TMElyralab/MuseTalk)
- The face region is 256×256. The authors suggest GFPGAN-style super-resolution for sharper output. They recommend 25 fps input video [V] — [MuseTalk GitHub](https://github.com/TMElyralab/MuseTalk)
- The real-time mode needs a one-time "preparation" step per avatar on a source video, after which it generates from audio clips. The README describes no live/streaming input [V] — [MuseTalk GitHub](https://github.com/TMElyralab/MuseTalk)
- Licence: code is MIT. Weights are "available for any purpose, including commercial use". Dependencies (whisper, sd-vae-ft-mse, dwpose, S3FD) keep their own licences. Test data is for non-commercial research only [V] — [MuseTalk GitHub](https://github.com/TMElyralab/MuseTalk); dependency manifest (sd-vae-ft-mse, Whisper, face-parsing MIT; DWpose Apache-2.0) — [Creative AI News licence review 2026](https://www.creativeainews.com/articles/open-source-lip-sync-licenses-commercial-use-2026/)
- In the Ditto paper's speed table MuseTalk has RTF 2.248 (slower than real-time on an A100), but this is its non-real-time offline pipeline [V] — [Ditto arXiv v3](https://arxiv.org/html/2411.19509v3)

**LiveTalking (lipku/LiveTalking, formerly metahuman-stream)**: the ready-made streaming server
- Supports wav2lip, musetalk, ernerf and Ultralight-Digital-Human. The paid commercial edition adds "wav2lipls" [V] — [LiveTalking GitHub](https://github.com/lipku/LiveTalking)
- Published real-time FPS: wav2lip256 at 60 fps on RTX 3060 and 120 fps on RTX 3080Ti; musetalk at 42 fps on RTX 3080Ti, 45 fps on RTX 3090 and 72 fps on RTX 4090. Both inference fps and streaming fps must be ≥25 to count as real-time [V] — [LiveTalking GitHub](https://github.com/lipku/LiveTalking)
- Outputs over WebRTC (browser), RTMP and virtual camera. Its TTS layer is modular (EdgeTTS, GPT-SoVITS, CosyVoice, Tencent Cloud) [V] — [LiveTalking GitHub](https://github.com/lipku/LiveTalking)
- Licence: Apache-2.0. The open-source edition is positioned for trials, secondary development and research. A paid commercial edition adds performance and features such as adaptive motion and real-time voice interaction [V] — [LiveTalking GitHub](https://github.com/lipku/LiveTalking)

**Ditto (Ant Group)**
- "Motion-Space Diffusion for Controllable Realtime Talking Head Synthesis". Inputs are a single portrait image plus audio. Supports PyTorch and TensorRT (pinned to TRT 8.6.1). Pre-built engines target Ampere+, and other GPUs need ONNX→TRT conversion. Ships `stream_pipeline_online.py`, but the README does not document how to run it. Licence: Apache-2.0. Tested on A100 [V] — [Ditto GitHub](https://github.com/antgroup/ditto-talkinghead)
- Paper speeds on one A100: talking-head offline RTF 0.635, online RTF 0.895 with a 385 ms first-frame delay. Head region is 512×512. Uses 10 denoising steps plus a TensorRT DiT. Comparison RTFs: EchoMimic 35.5, Hallo 53.1, Hallo2 56.8 [V] — [Ditto arXiv v3](https://arxiv.org/html/2411.19509v3)
- Since RTF < 1 means faster than real-time, online Ditto runs ~1.1× real-time on an A100 [V-derived]. No figures were published for 4090, L4 or T4 (see Gaps).

**SoulX-FlashHead (Soul AI Lab), new in 2026**
- 1.3B streaming talking-head model. Tech report 7 Feb 2026 (arXiv 2602.07449), code and weights 12 Feb 2026, ComfyUI node 2 Mar 2026 [V via README fork] — [SoulX-FlashHead repo (fork of official Soul-AILab repo)](https://github.com/RonaldXDZ/SoulX-FlashHead-); [arXiv 2602.07449](https://arxiv.org/abs/2602.07449); [project page](https://soul-ailab.github.io/soulx-flashhead)
- Lite: "96 FPS, or 3-concurrent real-time (25+ FPS) streaming on single RTX4090". Pro: 10.8 fps on one 4090, or real-time on 2× RTX 5090 with SageAttention [V via README] — [SoulX-FlashHead repo](https://github.com/RonaldXDZ/SoulX-FlashHead-)
- No self-hostable streaming server is described, only CLI scripts and a ComfyUI node [V] — same source
- Licence: a cnb.cool mirror lists Apache-2.0, but this was not confirmed on the official repo [UNVERIFIED] — [cnb.cool mirror](https://cnb.cool/cdshiftingstars/SoulX-FlashHead)
- Hosted versions exist on fal.ai (`fal-ai/flashhead`) and WaveSpeed [V existence; price not checked] — [fal FlashHead](https://fal.ai/models/fal-ai/flashhead/llms.txt); [WaveSpeed blog](https://wavespeed.ai/blog/posts/introducing-wavespeed-ai-soulx-flashhead-on-wavespeedai)
- Sibling project SoulX-FlashTalk (arXiv 2512.23379) does "Real-Time Infinite Streaming of Audio-Driven Avatars" [V title only] — [arXiv 2512.23379](https://arxiv.org/html/2512.23379v3)

**Other real-time candidates found (not deeply verified)**
- PersonaLive (GVCLab, CVPR 2026): "Expressive Portrait Image Animation for Live Streaming" [UNVERIFIED details] — [GitHub topic: talking-head](https://github.com/topics/talking-head)
- LLIA (arXiv 2506.05806): diffusion real-time portrait; 78 fps at 384×384 on an RTX 4090D with ~140 ms initial latency. Code availability not checked [V numbers from abstract-level summary] — [LLIA arXiv](https://arxiv.org/html/2506.05806v1)
- LiveAvatar (Tianbuyu-wwx): PCM audio in, MuseTalk video out over WebSocket, full-duplex with barge-in. ai-avatar-system (PunithVT): photo-upload, MuseTalk plus optional WebRTC. Linly-Talker-Stream: WebRTC full-duplex. All are small community projects [UNVERIFIED] — [LiveAvatar](https://github.com/Tianbuyu-wwx/LiveAvatar); [ai-avatar-system](https://github.com/PunithVT/ai-avatar-system); [Linly-Talker](https://github.com/Kedreamix/Linly-Talker)
- LivePortrait-AudioDriven (Hekenye) is a community audio-driven variant of LivePortrait [UNVERIFIED quality/speed] — [GitHub](https://github.com/Hekenye/LivePortrait-AudioDriven)

**Wav2Lip (fastest, but excluded on licence)**
- 60 fps on an RTX 3060 via LiveTalking [V] — [LiveTalking](https://github.com/lipku/LiveTalking)
- There is no licence file, and the README says "any form of commercial use is strictly prohibited" because of LRS2 training data [V via secondary] — [Creative AI News](https://www.creativeainews.com/articles/open-source-lip-sync-licenses-commercial-use-2026/)

**NeRF/3DGS person-specific models (ER-NeRF, GeneFace++, TalkingGaussian, MimicTalk)**
- ER-NeRF is a LiveTalking backend [V] — [LiveTalking](https://github.com/lipku/LiveTalking)
- These need a few minutes of *video of the same person* and per-identity training (hours on one GPU), so they do not fit a single AI-generated portrait. MimicTalk reduces per-identity adaptation to minutes, but it still wants a video. Licences are mostly MIT-style research code [UNVERIFIED, prior knowledge].

### Inferences
- **Most realistic *and* deployable real-time today: MuseTalk 1.5 + LiveTalking.** The workflow would be (1) render a 5–10 s neutral "idle/listening" clip of Vigya from the portrait with an offline model (EchoMimic v3 Flash, Hallo, LivePortrait driven by a reference video, or even a hosted model), (2) run MuseTalk "preparation" on that clip once, (3) stream TTS audio into LiveTalking to get WebRTC video into the Next.js page. Minimum GPU for 25 fps is roughly an RTX 3060/3080-class card. On cloud, an A10G/L4 (24 GB, Ampere/Ada) should be comfortable, and a T4 is doubtful. These cloud-GPU figures are extrapolated from the 3080Ti/3090 numbers and are not measured.
- **Best real-time from a single still with natural head motion:** Ditto (Apache-2.0, documented A100 numbers) or SoulX-FlashHead Lite (strong 4090 claims, newest). Both carry more integration risk: no ready WebRTC server and TensorRT version pinning.
- MuseTalk is language-agnostic (Whisper audio features), so it should handle Hindi and other Indian-language audio. Ditto uses HuBERT, and FlashHead uses wav2vec2-base-960h, which was trained on English. Lip accuracy on Indic phonemes is untested for all of them.
- MuseTalk's 256×256 mouth region looks soft at large display sizes. Keep the avatar tile small (~360–512 px), or add GFPGAN/CodeFormer and accept the latency cost.

### Gaps
- No published FPS for MuseTalk, Ditto or FlashHead on **T4, L4 or A10G**. I found no benchmark issues giving these numbers.
- Ditto FPS on an RTX 4090 is not in the paper, which reports only A100 RTF.
- The FlashHead licence on the official Soul-AILab repo and its VRAM needs are not confirmed.
- PersonaLive code, licence and speed were not checked.

---

## Q2. Which is the best quality for pre-rendering demo videos offline for free?

### Takeaway
For offline clips from one portrait, the commercially safe quality leaders are the diffusion-video models: **EchoMimic v3 Flash** (Apache-2.0, 1.3B on Wan2.1, 12 GB VRAM, 8 steps, up to 768×768, Jan 2026) and **Hallo3** (MIT but bound by the CogVideoX-5B licence, tested on H100, very slow). **Sonic** (Tencent) and **FLOAT** look excellent but are **non-commercial** (CC BY-NC-SA / CC BY-NC-ND). EchoMimic v3 Flash fits a free Kaggle/Colab T4 (16 GB) and is the best free-tier pick. Pre-render a library of common answers or intros, and keep real-time for dynamic answers.

### Cited Findings
**EchoMimic v3 (Ant Group)**
- 1.3B on Wan2.1-Fun-V1.1-1.3B-InP. Paper Jul 2025, code and weights 8 Aug 2025, accepted at AAAI 2026. Licence Apache-2.0 [V] — [EchoMimic v3 GitHub](https://github.com/antgroup/echomimic_v3)
- EchoMimicV3-Flash (22 Jan 2026): 8-step generation, no face mask needed, 12 GB VRAM, up to 768×768. A ComfyUI port runs on 16 GB. No wall-clock timings published [V] — [EchoMimic v3 GitHub](https://github.com/antgroup/echomimic_v3)
- EchoMimic v1's RTF is 35.5 on an A100 (35 s compute per 1 s of video) [V] — [Ditto arXiv](https://arxiv.org/html/2411.19509v3)
- EchoMimic v1/v2 are also Apache-2.0 (Ant Group) [UNVERIFIED this session]

**Hallo family (Fudan)**
- Hallo3 is a fine-tune of CogVideoX-5B I2V. The repo is MIT, but use must follow CogVideoX-5B's licence terms. Tested on H100 with CUDA 12.1. No VRAM or speed figures given. Reference image must be 1:1 or 3:2 [V] — [Hallo3 GitHub](https://github.com/fudan-generative-vision/hallo3)
- Hallo RTF 53.1 and Hallo2 RTF 56.8 on an A100 (~1 min compute per second of video) [V] — [Ditto arXiv](https://arxiv.org/html/2411.19509v3)
- Hallo/Hallo2 are MIT and run on ~16–24 GB; Hallo2 supports long-duration and 4K-upscaled output [UNVERIFIED this session]

**Sonic (Tencent)**
- Licence CC BY-NC-SA 4.0. The README says "our license is **non-commercial**" and points commercial users to Tencent Cloud. Tested on a single 32 GB GPU. Based on stable-video-diffusion-img2vid-xt + whisper-tiny + RIFE. Community ComfyUI_Sonic node exists [V] — [Sonic GitHub](https://github.com/jixiaozhong/Sonic)

**FLOAT (DeepBrain AI)**
- CC BY-NC-ND 4.0: "You may not use this work for commercial purposes and may use it only for research purposes." Tested on A100/V100. Flow-matching, claimed faster than diffusion methods (no numbers in text) [V] — [FLOAT GitHub](https://github.com/deepbrainai-research/float)

**LatentSync 1.5/1.6 (ByteDance)**
- Apache-2.0. v1.6 (Jun 2025) trained at 512×512. Inference VRAM is 8 GB (v1.5) and 18 GB (v1.6). It is **video-to-video lip-sync**: every demo pairs a source video with output. Use it to re-lip a pre-made Vigya idle video, not a still [V; video-only nature inferred from demos] — [LatentSync GitHub](https://github.com/bytedance/LatentSync)
- On fal.ai: $0.20 for up to 40 s, then $0.005 per output second [V via fal page snippet] — [fal LatentSync](https://fal.ai/models/fal-ai/latentsync)

**Older or lighter offline options**
- SadTalker: Apache-2.0 except listed third-party components. Last push Jun 2024. 3DMM-based, visibly dated (stiff head, blurry teeth) [V licence via secondary] — [Creative AI News](https://www.creativeainews.com/articles/open-source-lip-sync-licenses-commercial-use-2026/)
- LivePortrait (Kuaishou): code and weights MIT, but the default face detector uses InsightFace models, which are "for non-commercial research purposes only". Swap in MediaPipe for compliance. Natively video/expression-driven; audio needs a community add-on [V] — [LivePortrait HF card](https://huggingface.co/KwaiVGI/LivePortrait); [FacePoke LICENSE note](https://huggingface.co/spaces/jbilcke-hf/FacePoke/blob/main/LICENSE)
- LongCat-Video-Avatar 1.5: MIT per model card. No VRAM figure [V via secondary] — [Creative AI News](https://www.creativeainews.com/articles/open-source-lip-sync-licenses-commercial-use-2026/)
- MEMO (Skywork/NUS, Apache-2.0), AniPortrait (Tencent, Apache-2.0), V-Express (Tencent, Apache-2.0-ish), JoyVASA (JD, MIT, LivePortrait-based so inherits the InsightFace issue): all are 2024-era diffusion models, slower than or roughly equal to EchoMimic v3 and generally judged lower quality than Hallo3/EchoMimic v3/Sonic [UNVERIFIED this session, prior knowledge]

**Closed or hosted-only**
- OmniHuman (ByteDance): no open weights found. Hosted on fal (`fal-ai/bytedance/omnihuman`). OmniHuman v1.5 costs ~$0.16 per output second on fal (third-party figure) [V hosted page exists; price UNVERIFIED] — [fal OmniHuman](https://fal.ai/models/fal-ai/bytedance/omnihuman); [picassoia blog](https://blog.picassoia.com/omnihuman-1-5-api-pricing-lip-sync-and-avatar-videos)
- Other fal lip-sync prices: VEED $0.07/s, Kling LipSync $0.014 per input second, Sync lipsync $0.7/min, PixVerse $0.04/s. MuseTalk on fal shows "$0/compute-sec", which is likely a display artifact [UNVERIFIED, search snippets] — [fal MuseTalk](https://fal.ai/models/fal-ai/musetalk); [fal lip-sync guide](https://fal.ai/learn/tools/how-to-lip-sync-ai-videos-with-audio-using-an-api)

**Duix.Avatar / HeyGem (Duix.com / Silicon-Based Intelligence)**
- An offline "clone a person from video, then generate lip-synced video" toolkit with Docker deployment (Windows, Ubuntu 22.04). The official HeyGem test note says "Tested and verified on 5090 GPU". The "8 GB VRAM" claim comes from a third-party mirror. Licence text was not found: mirrors say "unspecified" [UNVERIFIED] — [Duix-Avatar GitHub](https://github.com/duixcom/Duix-Avatar); [README](https://cdn.jsdelivr.net/gh/duixcom/duix-avatar@main/README.md)
- It needs a source *video* of the person, like MuseTalk/LatentSync, and is not a still-photo animator [UNVERIFIED]

### Inferences
- **Best free offline route:** EchoMimic v3 Flash on Kaggle (T4 16 GB) or Colab. Generate 5–15 s answer clips at 512–768 px. Expect minutes per clip on a T4 (unmeasured).
- **Best quality ceiling:** Hallo3. It needs an H100/A100-80GB-class GPU, which is too heavy for free tiers. ZeroGPU's 48 GB half-Blackwell slice might fit it, but the free tier's 5 min/day makes that impractical.
- **Hybrid for the demo:** use EchoMimic v3 to make a natural 10 s idle and talking base clip of Vigya, then re-lip with MuseTalk (real-time) or LatentSync 1.6 (offline, higher fidelity) for every TTS answer. This sidesteps single-image limits while staying Apache/MIT.
- Avoid Sonic, FLOAT and Wav2Lip if the pilot may become commercial. They are fine for a pure research hackathon only if the hackathon rules allow non-commercial models.

### Gaps
- No measured seconds-per-clip for EchoMimic v3 Flash, Hallo3 or Sonic on T4/L4/A10G.
- Quality on Indian-language audio has not been benchmarked publicly for any model.
- The Duix/HeyGem licence is unconfirmed.

---

## Q3. Licence restrictions (non-commercial-only models)?

### Takeaway
Commercially usable (code and weights): **MuseTalk 1.5 (MIT), LatentSync (Apache-2.0), Ditto (Apache-2.0), EchoMimic v3 (Apache-2.0), LiveTalking (Apache-2.0)**, and Hallo3 (MIT plus the CogVideoX-5B licence). LivePortrait is MIT only if InsightFace is replaced. **Non-commercial: Wav2Lip (LRS2), Sonic (CC BY-NC-SA), FLOAT (CC BY-NC-ND)**, plus InsightFace models (used by LivePortrait/JoyVASA). OmniHuman is closed. SadTalker is Apache with third-party exceptions.

### Cited Findings
- MuseTalk: MIT code, weights for any purpose including commercial; test data non-commercial — [MuseTalk GitHub](https://github.com/TMElyralab/MuseTalk)
- LatentSync: Apache-2.0, "no carve-outs" — [LatentSync GitHub](https://github.com/bytedance/LatentSync); [Creative AI News](https://www.creativeainews.com/articles/open-source-lip-sync-licenses-commercial-use-2026/)
- Ditto: Apache-2.0 — [Ditto GitHub](https://github.com/antgroup/ditto-talkinghead)
- EchoMimic v3: Apache-2.0 — [EchoMimic v3 GitHub](https://github.com/antgroup/echomimic_v3)
- Hallo3: MIT, subject to the CogVideoX-5B licence — [Hallo3 GitHub](https://github.com/fudan-generative-vision/hallo3)
- LiveTalking: Apache-2.0 open edition plus a paid commercial edition — [LiveTalking GitHub](https://github.com/lipku/LiveTalking)
- Sonic: CC BY-NC-SA 4.0, non-commercial — [Sonic GitHub](https://github.com/jixiaozhong/Sonic)
- FLOAT: CC BY-NC-ND 4.0, research only — [FLOAT GitHub](https://github.com/deepbrainai-research/float)
- Wav2Lip: commercial use strictly prohibited — [Creative AI News](https://www.creativeainews.com/articles/open-source-lip-sync-licenses-commercial-use-2026/)
- LivePortrait: MIT, but the InsightFace detector is non-commercial and must be replaced — [LivePortrait HF](https://huggingface.co/KwaiVGI/LivePortrait); [FacePoke LICENSE](https://huggingface.co/spaces/jbilcke-hf/FacePoke/blob/main/LICENSE)
- SadTalker: Apache-2.0 except third-party components — [Creative AI News](https://www.creativeainews.com/articles/open-source-lip-sync-licenses-commercial-use-2026/)

### Inferences
- The CogVideoX-5B licence (relevant to Hallo3) historically had its own custom terms with commercial-registration conditions. Check it before commercial use [UNVERIFIED].
- GFPGAN (Apache-2.0) and CodeFormer (S-Lab licence, non-commercial) matter if adding face restoration. Prefer GFPGAN [UNVERIFIED this session].
- Whisper (MIT), wav2vec2 and HuBERT (Apache/MIT-style) audio encoders are fine [UNVERIFIED this session].

### Gaps
- Licences for FlashHead (official repo), Duix/HeyGem, PersonaLive, MEMO, AniPortrait, V-Express and JoyVASA were not verified this session.

---

## Q4. Is there a ready-made WebRTC streaming server that could be dropped in?

### Takeaway
Yes. **LiveTalking** is the clear drop-in: Apache-2.0, WebRTC/RTMP/virtual-cam, MuseTalk/Wav2Lip/ER-NeRF/Ultralight backends, and pluggable TTS. We would add a Gnani/Sarvam TTS adapter, or push audio directly. Smaller alternatives are LiveAvatar (WebSocket, MuseTalk), ai-avatar-system (MuseTalk plus WebRTC) and Linly-Talker-Stream. Ditto and FlashHead ship streaming *pipelines*, not servers.

### Cited Findings
- LiveTalking: WebRTC, RTMP, virtual camera; EdgeTTS/GPT-SoVITS/CosyVoice/Tencent TTS; Apache-2.0; 259 commits, © 2026 footer; paid edition for production — [LiveTalking GitHub](https://github.com/lipku/LiveTalking)
- LiveAvatar: PCM in, MuseTalk out over WebSocket, pluggable ASR/LLM/TTS, ms-level barge-in [UNVERIFIED] — [LiveAvatar](https://github.com/Tianbuyu-wwx/LiveAvatar)
- ai-avatar-system: "upload a photo… talk to any face in real time", MuseTalk with optional WebRTC [UNVERIFIED] — [ai-avatar-system](https://github.com/PunithVT/ai-avatar-system)
- Linly-Talker-Stream: WebRTC full-duplex [UNVERIFIED] — [Linly-Talker](https://github.com/Kedreamix/Linly-Talker)
- Ditto `stream_pipeline_online.py` is undocumented — [Ditto GitHub](https://github.com/antgroup/ditto-talkinghead)
- FlashHead offers only CLI and ComfyUI; the online demo ran inside the Soul App (Feb–Mar 2026) — [SoulX-FlashHead repo](https://github.com/RonaldXDZ/SoulX-FlashHead-)

### Inferences
- **Integration sketch for Tayyari:** the Next.js client calls our backend. The backend gets TTS audio (Gnani/Sarvam) and POSTs it to LiveTalking's "audio-in" or "human" endpoint. The client plays LiveTalking's WebRTC stream in a `<video>` element in place of the canvas avatar. Audio comes through the same WebRTC track, which keeps lip-sync aligned.
- LiveTalking needs a persistent GPU process with UDP/TURN-friendly networking. **This rules out HF ZeroGPU and Kaggle** and makes Colab awkward (tunnels only, no UDP). Modal or RunPod (with exposed TCP/UDP, or a TURN server) are the realistic hosts.

### Gaps
- Whether LiveTalking's WebRTC works behind Modal's HTTP-only tunnels (it may need a TURN relay) was not checked.
- Exact LiveTalking API endpoints for pushing external audio were not verified this session.

---

## Free / credit GPU options (supporting data for all questions)

### Takeaway
The best near-zero options are **Modal Starter ($30/month credit ≈ 27 h A10G or 37 h L4)** for a real-time LiveTalking server during a demo, and **Kaggle (~30 GPU-h/week T4, 12 h sessions)** or **Colab free (T4, unpublished quota)** for offline pre-rendering. HF ZeroGPU is good only for a hosted Gradio pre-render demo: free accounts get 5 min/day and Gradio-only. Startup credits (Google for Startups $2k, AWS Activate $1k, Azure up to $150k, NVIDIA Inception) need applications and take time.

### Cited Findings
- **HF ZeroGPU:** now backed by NVIDIA RTX Pro 6000 Blackwell. `large` is half a GPU with 48 GB (default); `xlarge` is the full 96 GB at 2× quota. Daily quota: 2 min unauthenticated, **5 min free**, 40 min PRO/Team, 60 min Enterprise. PRO can buy extra at $1 per 10 min. Free accounts older than 30 days can host 2 ZeroGPU Spaces, PRO 10. Gradio SDK only. Default 60 s per call (configurable). No `torch.compile` (AOT only) [V] — [HF ZeroGPU docs](https://huggingface.co/docs/hub/spaces-zerogpu)
- **Modal Starter:** $30/month credits, no rollover. T4 $0.59/h, L4 $0.80/h, A10 $1.10/h, plus CPU/RAM. ≈27 h A10G, 37 h L4 or 51 h T4 GPU-only. One aggregator says $5/month until a card is added [V via aggregators; conflict noted] — [omr.com Modal pricing](https://omr.com/en/reviews/product/modal/pricing); [morphllm](https://www.morphllm.com/modal-pricing); [Modal pricing](https://modal.com/pricing); [mintlify free-llm list](https://www.mintlify.com/cheahjs/free-llm-api-resources/providers/trial/modal)
- Modal also has an academic grant of up to $10k and startup credits (amount unstated) — [gpuperhour](https://gpuperhour.com/blog/free-cloud-gpus-and-credits)
- **Kaggle:** T4 and P100-class GPUs; 12 h GPU sessions; the weekly quota appears in settings and is commonly ~30 h but unpublished. Linked Colab Pro/Pro+ adds 15/30 h. One source claims P100 was retired on 15 Sep 2026, which other sources contradict — [gpuperhour](https://gpuperhour.com/blog/free-cloud-gpus-and-credits); [aimultiple](https://aimultiple.com/free-cloud-gpu)
- **Colab free:** GPU type unnamed (users report T4), 12 h session cap, no published quota — [gpuperhour](https://gpuperhour.com/blog/free-cloud-gpus-and-credits)
- **Lightning AI free:** one active Studio with 4 h restarts and 50 GB storage; monthly credit amount unconfirmed — [gpuperhour](https://gpuperhour.com/blog/free-cloud-gpus-and-credits)
- **Paperspace Gradient free:** M4000 8 GB with 6 h auto-shutdown. Too weak for these models — same source
- **SageMaker Studio Lab:** closed to new users. **Colab Pro for Education:** closed to new signups — same source
- **Replicate:** some models run free, but billing is required after limited use — same source
- **Startup credits:** Google for Startups $2k (MVP) up to $200k/$350k (AI-first, funded); AWS Activate $1k founders (some up to $5k); Microsoft for Startups up to $150k Azure; NVIDIA Inception gives partner cloud credits with no published amount; Koyeb up to $30k; RunPod referral bonus of $5–$500 after a $10 load. GCP's $300 trial cannot add GPUs — same source
- **fal.ai hosted pricing:** LatentSync $0.20 per ≤40 s, then $0.005/s; OmniHuman v1.5 ~$0.16/s; FlashHead is hosted (price not checked) — [fal LatentSync](https://fal.ai/models/fal-ai/latentsync); [fal OmniHuman](https://fal.ai/models/fal-ai/bytedance/omnihuman); [fal FlashHead](https://fal.ai/models/fal-ai/flashhead/llms.txt)

### Inferences
- A 2–3 hour live demo on a Modal A10G/L4 running LiveTalking + MuseTalk costs about $2–4, well within the $30 credit.
- LatentSync on fal costs ~$0.20 per 40 s clip, so pre-rendering 50 demo answers is ~$10. That is a cheap, low-effort fallback if self-hosting stalls.
- For India, check whether startup programmes (e.g., Google for Startups India, AWS Activate via accelerators) are faster to approve. This was not researched.

### Gaps
- fal.ai's free signup credits, Replicate's free credit amount and per-second prices for SadTalker/MuseTalk/Hallo were not confirmed.
- No RunPod, Lambda or Vast startup programmes with fixed amounts were found beyond the RunPod referral bonus.
- Lightning AI's monthly free credit amount (historically ~15 credits/month) is unconfirmed for 2026.
- Real-world 25 fps on T4/L4 for MuseTalk is not benchmarked in any source found.
