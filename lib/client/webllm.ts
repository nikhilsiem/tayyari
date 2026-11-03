// Browser-only: on-device fallback LLM via @mlc-ai/web-llm (WebGPU). The library (~6 MB JS)
// and the model weights (~1-2.3 GB, cached by the browser after the first download) load lazily.
import type { ChatMessage } from "../types";
import { createThinkStripper } from "../prompts";

/** Prebuilt model IDs that exist in @mlc-ai/web-llm 0.2.87's prebuiltAppConfig. */
export const WEBLLM_MODELS = {
  small: "Qwen3-1.7B-q4f16_1-MLC", // phones and low-memory devices, ~1 GB
  large: "Qwen3-4B-q4f16_1-MLC", // laptops/desktops, ~2.3 GB
  smallF32: "Qwen3-1.7B-q4f32_1-MLC", // GPUs without shader-f16
  largeF32: "Qwen3-4B-q4f32_1-MLC",
} as const;

export interface WebLLMProgress {
  /** 0..1 */
  progress: number;
  text: string;
  timeElapsed: number;
}

type Engine = import("@mlc-ai/web-llm").MLCEngineInterface;

interface GPUAdapterLike {
  features: { has(f: string): boolean };
}
interface NavigatorGPU {
  gpu?: { requestAdapter(opts?: unknown): Promise<GPUAdapterLike | null> };
  deviceMemory?: number;
}

let adapterPromise: Promise<GPUAdapterLike | null> | null = null;
function getAdapter(): Promise<GPUAdapterLike | null> {
  if (!adapterPromise) {
    const gpu = typeof navigator !== "undefined" ? (navigator as Navigator & NavigatorGPU).gpu : undefined;
    adapterPromise = gpu ? gpu.requestAdapter({ powerPreference: "high-performance" }).catch(() => null) : Promise.resolve(null);
  }
  return adapterPromise;
}

/** True if this browser can run WebLLM (WebGPU with a usable adapter). */
export async function hasWebGPU(): Promise<boolean> {
  return !!(await getAdapter());
}

function isMobile(): boolean {
  if (typeof navigator === "undefined") return true;
  const uaData = (navigator as Navigator & { userAgentData?: { mobile?: boolean } }).userAgentData;
  if (uaData && typeof uaData.mobile === "boolean") return uaData.mobile;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

/** Pick Qwen3-4B on desktops with enough memory, else Qwen3-1.7B; f32 builds if no shader-f16. */
export async function pickModel(): Promise<string> {
  const adapter = await getAdapter();
  const f16 = !!adapter?.features.has("shader-f16");
  const mem = (navigator as Navigator & NavigatorGPU).deviceMemory;
  const large = !isMobile() && (mem === undefined || mem >= 8);
  if (large) return f16 ? WEBLLM_MODELS.large : WEBLLM_MODELS.largeF32;
  return f16 ? WEBLLM_MODELS.small : WEBLLM_MODELS.smallF32;
}

let enginePromise: Promise<Engine> | null = null;
let loadedModel: string | null = null;
const progressListeners = new Set<(p: WebLLMProgress) => void>();
let lastProgress: WebLLMProgress | null = null;

/** Subscribe to download/compile progress. Returns an unsubscribe function. */
export function onWebLLMProgress(cb: (p: WebLLMProgress) => void): () => void {
  progressListeners.add(cb);
  if (lastProgress) cb(lastProgress);
  return () => progressListeners.delete(cb);
}

export function isWebLLMReady(): boolean {
  return loadedModel !== null;
}

export function webllmModelId(): string | null {
  return loadedModel;
}

/**
 * Load (once) the on-device model. Safe to call repeatedly; concurrent calls share one load.
 * `onProgress` receives 0..1 progress for the download UI.
 */
export function loadWebLLM(opts: { onProgress?: (p: WebLLMProgress) => void; model?: string } = {}): Promise<Engine> {
  let unsub: (() => void) | undefined;
  if (opts.onProgress) unsub = onWebLLMProgress(opts.onProgress);
  if (!enginePromise) {
    enginePromise = (async () => {
      if (!(await hasWebGPU())) throw new Error("webgpu_unavailable");
      const model = opts.model ?? (await pickModel());
      const webllm = await import("@mlc-ai/web-llm");
      const engine = await webllm.CreateMLCEngine(model, {
        initProgressCallback: (r) => {
          lastProgress = { progress: r.progress, text: r.text, timeElapsed: r.timeElapsed };
          for (const cb of progressListeners) cb(lastProgress);
        },
      });
      loadedModel = model;
      return engine;
    })().catch((e) => {
      enginePromise = null;
      throw e;
    });
  }
  return enginePromise.finally(() => unsub?.());
}

/** Free GPU memory. */
export async function unloadWebLLM(): Promise<void> {
  const p = enginePromise;
  enginePromise = null;
  loadedModel = null;
  lastProgress = null;
  if (p) await (await p.catch(() => null))?.unload();
}

/**
 * Stream a chat completion on-device. `messages` should come from buildMessages(..., {stepsInEnglish: true}).
 * Images are not supported and are replaced with a note. Qwen3 thinking is disabled, and any
 * <think> block that still appears is stripped. Resolves with the full text.
 */
export async function chatWebLLM(
  messages: ChatMessage[],
  opts: { onToken?: (delta: string) => void; signal?: AbortSignal; onProgress?: (p: WebLLMProgress) => void; maxTokens?: number } = {},
): Promise<string> {
  const engine = await loadWebLLM({ onProgress: opts.onProgress });
  if (opts.signal?.aborted) throw new DOMException("Aborted", "AbortError");
  const system = messages.filter((m) => m.role === "system");
  // Small context window: keep the system prompt and the last few turns.
  const turns = messages.filter((m) => m.role !== "system").slice(-6);
  const msgs = [...system, ...turns].map((m) => ({
    role: m.role,
    content: m.image ? `${m.content}\n\n[A photo was attached, but photos can't be read offline. Ask the student to type the question.]` : m.content,
  })) as import("@mlc-ai/web-llm").ChatCompletionMessageParam[];

  const onAbort = () => engine.interruptGenerate();
  opts.signal?.addEventListener("abort", onAbort, { once: true });
  const stripper = createThinkStripper();
  let full = "";
  try {
    const chunks = await engine.chat.completions.create({
      messages: msgs,
      stream: true,
      temperature: 0.5,
      max_tokens: opts.maxTokens ?? 1200,
      extra_body: { enable_thinking: false },
    });
    for await (const chunk of chunks) {
      const delta = chunk.choices[0]?.delta?.content ?? "";
      const out = delta ? stripper.push(delta) : "";
      if (out) {
        full += out;
        opts.onToken?.(out);
      }
    }
    const rest = stripper.flush();
    if (rest) {
      full += rest;
      opts.onToken?.(rest);
    }
  } finally {
    opts.signal?.removeEventListener("abort", onAbort);
  }
  if (opts.signal?.aborted) throw new DOMException("Aborted", "AbortError");
  return full;
}
