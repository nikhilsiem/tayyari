# Free, client-side (in-browser) talking-avatar options for Tayyari's "Vigya" (as of Nov 2026)

Context: Next.js PWA on low-end Android and laptops. Audio comes from external TTS (Gnani/Sarvam) or browser `speechSynthesis`, in English, Hindi and 5 other Indian languages. The current avatar is a canvas photo with an audio-level mouth box. Goal: look professional at zero cost.

Research was limited to about 16 tool calls. Claims that come only from model knowledge are marked as inferences or gaps.

## Q1: What is the best-looking zero-cost option that lip-syncs to arbitrary Indian-language audio?

### Takeaway
The strongest free 3D route is TalkingHead.js (MIT) plus a free Avaturn or VRoid avatar, driven by an audio-only viseme detector (HeadAudio or wLipSync). Neither needs a transcript, so both work with Gnani/Sarvam audio in any language, but they are only approximately accurate. For a stylised look, a Rive character (MIT runtime, free plan) with a few mouth shapes and layered idle animation reads as "designed" (the Duolingo model). It is the lowest-risk choice for low-end Android. A polished orb or waveform is the safest fallback, because nothing can look uncanny.

### Cited Findings

**TalkingHead.js (met4citizen)**
- MIT licence. It is a JS class that renders a full-body GLB avatar in three.js; the CDN import map uses three.js 0.186. — [GitHub TalkingHead](https://github.com/met4citizen/TalkingHead)
- Avatar requirements: a Mixamo-compatible rig (root named "Armature") with 52 ARKit blendshapes and 15 Oculus viseme shape keys. Mixamo FBX animations are supported. Meshopt compression works by default and Draco when enabled. — [GitHub TalkingHead](https://github.com/met4citizen/TalkingHead)
- Lip-sync paths:
  - **Text plus word timestamps:** the default uses Google TTS SSML `<mark>` tags; ElevenLabs WebSocket timestamps also work.
  - **Built-in language modules:** English, German, French, Brazilian Portuguese, Finnish, Lithuanian and **Bengali** (the only Indian language).
  - **Viseme-providing TTS:** for example Azure Speech, which covers 100+ languages.
  - **HeadAudio:** an audio-driven add-on.
  - **HeadTTS:** in-browser Kokoro TTS on WebGPU that outputs visemes.
  — [GitHub TalkingHead](https://github.com/met4citizen/TalkingHead)
- New languages need a custom `lipsync-xx.mjs` module with `preProcessText` and `wordsToVisemes`. The author favours fast rule-based modules: about 4k for Finnish and about 12k for rule-based English, versus a 5M CMU dictionary or 50M+ parameter neural models. — [GitHub TalkingHead](https://github.com/met4citizen/TalkingHead)
- Compatible avatar sources: Avaturn (Type-2 avatars are "fully compatible"), Avatar SDK, VRoid Studio (needs Blender conversion from VRM), MPFB, and Microsoft RocketBox (needs re-rigging). VRM is not supported directly. — [GitHub TalkingHead](https://github.com/met4citizen/TalkingHead)
- Licence trap: the bundled example avatar `brunette.glb` came from Ready Player Me and is CC BY-NC 4.0 (non-commercial only). — [GitHub TalkingHead](https://github.com/met4citizen/TalkingHead)
- Other details:
  - Default `modelFPS` is 30.
  - Streaming mode uses an AudioWorklet.
  - `avatarOnly` mode (experimental) lets the avatar render inside your own three.js scene.
  - Projects using it include an OpenAI Realtime WebRTC demo, Ava (Hugging Face), DialogLab and a CHI 2025 study.
  - There is an online test app on GitHub Pages.
  — [GitHub TalkingHead](https://github.com/met4citizen/TalkingHead)

**HeadAudio (audio-only visemes)**
- An AudioWorklet node with no dependencies. Method: 12-coefficient MFCC features, matched against Gaussian prototypes with a Mahalanobis-distance classifier, with an energy gate for voice detection. It outputs Oculus viseme blendshape values. — [GitHub HeadAudio](https://github.com/met4citizen/HeadAudio)
- Model is about 14 kB. It adds about 50–100 ms of latency, and the author suggests putting a `DelayNode` on the speech path to compensate. MIT licence. Tested on desktop Chrome, Edge, Firefox and Safari, plus iPad and iPhone. — [GitHub HeadAudio](https://github.com/met4citizen/HeadAudio)
- Caveats:
  - The model was trained on **English voices**; no results are documented for other languages.
  - The author calls voice detection and accuracy "far from optimal", especially with noisy audio.
  - It is less accurate and more CPU-heavy than TalkingHead's text-driven lip-sync.
  — [GitHub HeadAudio](https://github.com/met4citizen/HeadAudio)
- Demos: `openai.html` (OpenAI Realtime speech-to-speech) and `tester.html` (your own audio files or mic). — [GitHub HeadAudio](https://github.com/met4citizen/HeadAudio)

**wLipSync (WASM port of uLipSync)**
- An MFCC-based lip-sync library for WebAudio, running WASM in an AudioWorklet, shipped as a single file (`wlipsync-single.js`). MIT licence. Needs a secure context (HTTPS). Includes a three.js + VRM demo. — [GitHub wLipSync](https://github.com/mrxz/wLipSync)
- Uses **calibratable profiles** (JSON or binary). You create them in Unity with uLipSync's calibration tool. This means you could calibrate a profile on the actual Sarvam/Gnani voice speaking Hindi vowels. — [GitHub wLipSync](https://github.com/mrxz/wLipSync)

**wawa-lipsync**
- A small MIT TypeScript library. It attaches to an HTML `<audio>` element; you call `processAudio()` every animation frame and read the current viseme. There is a live demo and a three.js / React Three Fiber example. The API changed between v0.0.1 and v0.0.2. — [jsDelivr README 0.0.2](https://cdn.jsdelivr.net/npm/wawa-lipsync@0.0.2/README.md), [unpkg README 0.0.1](https://unpkg.com/wawa-lipsync@0.0.1/README.md)

**Rhubarb Lip Sync (offline, not in-browser)**
- A desktop CLI (Windows, macOS, Linux) that outputs mouth cues A–F plus optional G, H and X as JSON (`mouthCues` with start, end and value).
  - The PocketSphinx recognizer is English-only.
  - The **phonetic recognizer is language-independent** but less precise.
  - No WASM port is mentioned.
  — [GitHub Rhubarb](https://github.com/DanielSWolf/rhubarb-lip-sync)
- Use case: pre-baking mouth cues for fixed or canned lines (for example a scripted showcase demo), not live TTS.

**Rive (stylised 2D)**
- Rive runtimes are MIT open source, with no royalties or runtime fees. — [Rive pricing](https://rive.app/pricing)
- On the free plan you can ship what you make, but "Free exports play a Rive splash screen"; the paid Cadet tier and above remove it. The free plan also limits you to 3 collaborative files and 1 project. — [Rive pricing](https://rive.app/pricing)
- Duolingo's approach:
  - 20+ visemes, designed per character in Rive.
  - Timing from in-house speech recognition, mapped phoneme to viseme.
  - Mouth layered over body animation.
  - Idle blinks and nods, plus right/wrong reactions.
  - The app receives audio plus timing data, not video.
  — [Duolingo blog](https://blog.duolingo.com/world-character-visemes)
- Common Rive pattern: a number input for the viseme index in the state machine; 8–10 grouped visemes are usually enough. — [DEV tutorial (agency-written)](https://dev.to/uianimation/how-to-build-real-time-ai-lip-sync-using-rive-state-machine-viseme-data-26o7)
- One developer said amplitude-only lip sync "always felt fake". — [GitHub discussion](https://github.com/petry-projects/TalkTerm/discussions/365)
- Visemes driven through an Additive Blend in the state machine can be controlled from JS. — [Rive forum](https://rive.app/community/forums/support/fsnLLkXUaA62/blending-between-inputs/ftNEp8TkjtJb)

### Inferences
- **No zero-cost browser solution does accurate phoneme lip-sync for Hindi or other Indian languages from audio alone.** Every audio-only method (HeadAudio, wLipSync, wawa-lipsync) gives approximate visemes, which mostly track vowel openness. This still looks far better than a mouth box that just opens with volume, especially on a stylised or 3D face where jaw, lips and cheeks move together.
- For Indian languages, audio-only MFCC visemes are a sensible choice: Hindi and other Indic languages are fairly vowel-transparent, so vowel-driven open/round/spread shapes read plausibly. This is an inference; it was not tested.
- If Sarvam or Gnani return word or phoneme timestamps (not verified), a Hindi `lipsync-hi.mjs` rule module would be feasible. Devanagari is close to phonemic, and TalkingHead's Bengali module is a nearby template. This would give better sync than audio-only detection.
- Browser `speechSynthesis` audio cannot be routed into Web Audio, so audio-driven lip-sync will not work with it. The only option there is the `onboundary` word-boundary event (unreliable on Android) or a generic talking loop. This is from model knowledge; verify it.
- Recommended stack for the showcase:
  1. TalkingHead in `avatarOnly` mode or as a standard class.
  2. Avaturn Type-2 female avatar (or VRoid converted in Blender).
  3. HeadAudio connected to the TTS audio's gain node.
  4. Mixamo idle and gesture clips.
  5. Rive or orb fallback on low-end devices.

### Gaps
- No source for HeadAudio or wLipSync accuracy on Hindi, Tamil or other Indian-language TTS. This needs hands-on testing.
- Whether Sarvam or Gnani TTS APIs return word, phoneme or viseme timestamps was not checked here.
- Meta/Oculus OVR LipSync web ports: none was found in this research. TalkingHead and HeadAudio use the Oculus viseme set (15 shapes: sil, PP, FF, TH, DD, kk, CH, SS, nn, RR, aa, E, ih, oh, ou), which is effectively the web standard. The original OVR LipSync SDK is Unity/Unreal native. The shape list comes from model knowledge and has not been cited.
- Azure viseme IDs (0–21) are a known mapping target, but no Azure doc was fetched. Azure is paid beyond its free tier, so it is off-plan for zero cost.

## Q2: Licences for commercial/edu use, and the status of avatar sources

### Takeaway
All the code libraries are permissive:
- TalkingHead, HeadAudio, wLipSync and wawa-lipsync are MIT.
- Rive runtimes are MIT.
- Inochi2D / Inox2D are BSD-2.

The licence risk lies in the **assets**:
- RPM avatars (CC BY-NC, and the service is now shut down).
- Avaturn terms (unverified).
- Live2D's Cubism SDK: free for "individuals and small-scale businesses", but its proprietary Core needs a publication licence for larger publishers.
- The Rive free-plan splash screen.

### Cited Findings
- **Ready Player Me is gone.** Netflix acquired it (announced 19 Dec 2025) and services wound down on **31 Jan 2026**, including the avatar creator and PlayerZero. — [TechCrunch](https://techcrunch.com/2025/12/19/netflix-acquires-gaming-avatar-maker-ready-player-me/)
  - Third-party reports say the APIs and developer tools no longer work and that avatar data became inaccessible. — [ToolRadar](https://toolradar.com/tools/ready-player-me), [Genies blog](https://genies.com/blog/ready-player-me-shutdown)
  - Several of these sources are competitors (Avatar SDK, Genies). Alternatives they promote: Avatar SDK MetaPerson, Genies, rooom. — [Avatar SDK migration guide](https://avatarsdk.com/blog/2026/07/07/ready-player-me-migration-guide/), [Avatar SDK "who's alive" 2026](https://avatarsdk.com/blog/2026/08/31/avatar-platforms-2026-whos-alive-whos-gone/)
  - Union Avatars has also shut down. — [Avatar SDK](https://avatarsdk.com/blog/2026/07/07/union-avatars-shut-down/)
- **Avaturn:** third-party listings say it exports GLB with a humanoid rig, ARKit blendshapes and 15 visemes. Free-tier and licence terms conflict across aggregators, and no official terms were found. — [similarlabs listing](https://similarlabs.com/p/avaturn)
  - TalkingHead lists Avaturn Type-2 avatars as fully compatible. — [GitHub TalkingHead](https://github.com/met4citizen/TalkingHead)
- **Live2D Cubism SDK:**
  - Free to download and develop with. A licence is "only required upon releasing your content".
  - "Individuals and small-scale businesses are exempt from the license agreement and payment" (except Expandable Applications).
  - The SDK licence page does not define "small-scale". The JPY 20M figure appears only in the VTuber section.
  - Web AI/chatbot apps fall under plans B, D, E and G.
  - The licence must be agreed at least one month before release.
  — [Live2D SDK licence](https://www.live2d.com/en/sdk/license/)
- **pixi-live2d-display:** the original guansss repo is stale (last push 20 Aug 2024; PixiJS v6/v7). Community forks:
  - naari3 fork: PixiJS v8 and Cubism 5.
  - Panzer-Jack fork / easy-live2d: PixiJS v8 and Cubism 5.
  - untitled-pixi-live2d-engine: a rewrite for PixiJS v8 covering Cubism 2–5, advertising lip-sync.
  - pixi-live2d-display-lipsyncpatch: adds lip-sync.
  — [naari3 README](https://cdn.jsdelivr.net/npm/@naari3/pixi-live2d-display@1.2.5/README.md), [easy-live2d DEV post](https://dev.to/panzer_jack/easy-live2d-making-live2d-integration-easier-4ia8), [untitled-pixi-live2d-engine](https://www.pkgstats.com/pkg:untitled-pixi-live2d-engine), [lipsyncpatch npm](https://npmjs.com/package/pixi-live2d-display-lipsyncpatch), [ecosyste.ms entry](https://awesome.ecosyste.ms/projects/github.com%2Fguansss%2Fpixi-live2d-display)
- **Inochi2D / Inox2D:** BSD-2-Clause. Inox2D (Rust) has WebGL/WASM renderers and a `render_webgl` demo. NLnet says the 0.9 update targets web via WASM, WebGL and WebGPU. — [GitHub inox2d](https://github.com/Inochi2D/inox2d), [NLnet](https://nlnet.nl/project/Inochi2D/)
- **Rive:** MIT runtimes, with no royalties or per-device fees. The free plan adds a splash screen to exports. "Enterprise" means companies with more than $10M annual gross revenue. — [Rive pricing](https://rive.app/pricing)
- **Rhubarb:** the repo links a LICENSE.md; the fetched summary did not name the licence type. — [GitHub Rhubarb](https://github.com/DanielSWolf/rhubarb-lip-sync)
- **LivePortrait:** the official HF model card is MIT. — [HF KwaiVGI/LivePortrait README](https://huggingface.co/KwaiVGI/LivePortrait/raw/main/README.md)

### Inferences
- Tayyari as a hackathon or early-stage edu startup almost certainly counts as "small-scale" under Live2D, so Live2D is effectively free. The bigger costs are making a Live2D model (Cubism Editor plus rigging skill) and the proprietary Cubism Core blob.
- Do not ship TalkingHead's `brunette.glb` (RPM, CC BY-NC) in anything commercial. Make your own avatar in Avaturn, VRoid Studio or MPFB.
- Mixamo animations are generally free to use in projects, but the licence was not checked in this research (gap).

### Gaps
- Exact Avaturn free-export commercial terms: no official ToS was fetched.
- VRoid Studio output licence and three-vrm licence: not fetched. From model knowledge, three-vrm is MIT and VRoid models are user-owned with VRM metadata licence fields; verify both.
- Mixamo licence terms: not fetched.
- Character Creator exports are paid software. MetaHuman's licence restricts use to Unreal Engine rendering (model knowledge, unverified), so it is likely not usable in a three.js web app.
- The Rhubarb licence type was not confirmed (believed MIT from model knowledge).

## Q3: Photo-real tricks without a GPU server, design advice (orb vs face), performance, and demos

### Takeaway
- **Photo-real in the browser is still immature.** The only browser-targeted LivePortrait-style model found is an experimental 71 MiB, 256×256 ONNX proof of concept, which is unsuitable for low-end Android.
- **Pre-rendered video loops are the cheapest photo-real trick.** Use an idle loop plus talking loops, crossfaded on a speaking signal. Hard cuts and framing jumps are the known failure mode, so crossfades and identical framing are mandatory.
- **For a showcase, a polished orb or stylised character beats a semi-real face.** Realistic faces with uneven lip-sync risk the uncanny valley, which is why ChatGPT voice uses an orb.

### Cited Findings
**In-browser neural talking heads**
- **LP-Distilled0.1 ONNX:**
  - Experimental, "proof-of-concept" browser distillation of LivePortrait.
  - Runs on ONNX Runtime Web with WebGPU (WASM fallback).
  - About 71 MiB; outputs 256×256 frames.
  - Needs separate face detection and alignment models.
  - Warns that snapping between viseme vectors looks jerky.
  - No benchmarks.
  — [HF LP-Distilled0.1-ONNX](https://huggingface.co/slperez/LP-Distilled0.1-ONNX)
- FasterLivePortrait runs on desktop ONNX/TensorRT GPUs, not in the browser. — [FasterLivePortrait docs](https://docsearch.algolia.com/mcp/docs/repo/warmshao/fasterliveportrait)
- Academic mobile work exists (MobilePortrait, real-time one-shot neural head avatars on mobile), but no web deployment was found. — [arXiv MobilePortrait](https://arxiv.org/pdf/2407.05712)
- Timeline Studio publishes browser ONNX assets for local avatars; unclear whether this is a talking head. — [HF timeline-studio](https://huggingface.co/haixin/timeline-studio-onnx-models)

**Pre-rendered loop pattern**
- A LiveKit/Foundry module plays a silent idle loop and swaps to "talking" artwork on speaking indicators. Tips: short, seamless loops with matching dimensions. — [Foundry livekit-animated-avatars](https://foundryvtt.com/packages/livekit-animated-avatars)
- D-ID developers who pre-generated an idle MP4 and then switched to a live stream saw a visible framing jump, even with matching source images and `object-fit: contain`. — [D-ID forum](https://docs.d-id.com/discuss/6806ff392a9b08006a2e71f7)
- HeyGen users report that idle↔talking transitions "are not smooth… clearly visible that the video is switching". — [HeyGen forum](https://docs.heygen.com/discuss/6864f5cd4e2543006054066e)

**Orb vs face**
- UX analysis: no avatar keeps attention on the conversation. Photoreal avatars "can glitch on latency or show uneven lip-syncing, breaking immersion" and risk the uncanny valley. — [UX Collective, 8 voice AI UX patterns](https://uxdesign.cc/8-voice-aiux-patterns-81324c8feaa0)
- ChatGPT voice uses an animated orb, described by users as "clean and functional". Users request optional avatars, but OpenAI has not committed. — [OpenAI community](https://community.openai.com/t/feature-request-optional-animated-avatar-for-chatgpt-voice-mode/1391160)
- Razer's Project AVA chose stylised avatars to avoid the uncanny valley. — [Fast Company](https://www.fastcompany.com/91470610/razer-holographic-ai-project-ava)
- Press called Google's newer Gemini Live Avatars "creepy". These are unverified 2026 reports. — [TechRadar](https://techradar.com/pro/googles-creepy-new-gemini-live-avatars-want-to-try-and-make-online-support-bots-feel-more-human), [Engadget](https://engadget.com/2268587/google-video-avatars-gemini-3-8-live-agent)

### Inferences (design and performance advice)
**What makes it look cheap**
- A rectangle-ish mouth that just opens with volume.
- A static photo with no head or shoulder motion.
- Jerky viseme snapping.
- Cuts between videos.
- Mismatched lighting or framing.
- Mouth movement during silence or delayed relative to audio.

**What makes it look polished**
- Smoothed visemes (attack and release about 50–80 ms).
- Mouth layered over continuous idle motion: breathing, micro head sway, saccades, blinks (Duolingo's layering).
- A consistent art style.
- Clear state design: listening, thinking and speaking states with distinct animations.
- Audio delayed by the detector latency (HeadAudio recommends a `DelayNode`).

**Pre-rendered photo-real path (zero cost)**
1. Generate the clips once with a free tier or a local GPU tool (for example LivePortrait or a free trial of a video-avatar service): one long seamless idle loop plus 3–5 generic talking loops of about 3–6 s each. Use the same framing, no head translation, and a neutral start and end pose.
2. In the browser, stack two `<video>` elements and crossfade with opacity over 150–250 ms.
3. Drive the switch from the TTS audio's `AnalyserNode` RMS with hysteresis, and pick random talking clips.
4. Expect the lip-sync to be only generic, not phoneme-accurate. It still reads as "real person", and at a small display size on a phone it is convincing.
5. Use short H.264/WebM clips at 480p for mobile, about 1–3 MB total.

**Hybrid trick:** a pre-rendered photo-real idle video plus a small canvas/WebGL mouth-region overlay driven by visemes. This is hard to make seamless and is not recommended for a hackathon timeline.

**Low-end Android performance (model knowledge; benchmark it)**
- A three.js full-body GLB at 30 fps plus an AudioWorklet is feasible on mid-range phones but heavy on budget ones. Mitigations:
  - Crop to a head-and-shoulders camera.
  - Use a meshopt/Draco-compressed avatar under about 5–10 MB.
  - Cap at 30 fps.
  - Set device pixel ratio to 1–1.5.
  - Use a lazy `next/dynamic` import so three.js (about 150–200 kB gzipped core plus addons) is not in the main bundle.
- Rive (the WASM runtime is a few hundred kB) and an orb (CSS/canvas/WebGL shader, a few kB) are the lightest options. Live2D needs PixiJS plus Cubism Core, roughly similar in weight to the three.js route.
- Feature-detect device capability (`navigator.deviceMemory`, `hardwareConcurrency`) and serve the orb or Rive to weak devices and the 3D avatar to laptops.

**Recommendation for a hackathon showcase**
- **Best ratio of polish to risk:** a high-quality orb/aurora visualiser, plus an optional "Vigya" stylised character. Choose a Rive bust, or a TalkingHead 3D avatar that is well framed, lit and animated.
- A semi-real photo face that lip-syncs poorly is worse than either.
- If a human face is required: TalkingHead with a well-made Avaturn avatar (stylised-real) plus HeadAudio, or pre-rendered video loops with crossfades.

### Gaps
- No measured fps or bundle numbers for TalkingHead, Rive or Live2D on budget Android devices were found. The bundle sizes above come from model knowledge.
- No source describes a product that crossfades pre-rendered loops based on audio level. The pattern is inferred from the idle/talking switching examples above.
- MediaPipe face-mesh-based photo warping with in-browser lip-sync: no maintained library or demo was found in this research.
- No Rive or Live2D demo with Hindi lip-sync was found.

**Demo links to show**
- TalkingHead GitHub (videos plus test app): https://github.com/met4citizen/TalkingHead
- HeadAudio demos (tester.html, openai.html): https://github.com/met4citizen/HeadAudio
- wLipSync VRM example: https://github.com/mrxz/wLipSync
- wawa-lipsync demo, via the README: https://cdn.jsdelivr.net/npm/wawa-lipsync@0.0.2/README.md
- Duolingo Rive visemes: https://blog.duolingo.com/world-character-visemes
