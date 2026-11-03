// The one switch between the free stack and Sarvam: AI_PROVIDER=free|sarvam (default free).
//  - free:   speech through Gnani when GNANI_API_KEY is set (else the browser), chat through the
//            REASONING_* provider (else the in-browser model). Sarvam is never called, even if its key is set.
//  - sarvam: the original behaviour (Sarvam chat, router, vision, STT, TTS).
export type AiProvider = "free" | "sarvam";

export function aiProvider(): AiProvider {
  return process.env.AI_PROVIDER?.trim().toLowerCase() === "sarvam" ? "sarvam" : "free";
}

export const isFreeMode = (): boolean => aiProvider() === "free";

export const gnaniConfigured = (): boolean => !!process.env.GNANI_API_KEY?.trim();
