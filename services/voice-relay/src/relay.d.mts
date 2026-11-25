import type { Server } from "node:http";

export interface RelayConfig {
  secret: string;
  provider: "sarvam" | "gnani";
  sarvamKey: string;
  gnaniKey: string;
  gnaniUpstreamBase: string;
  port: number;
  allowedOrigins: string[];
  maxConnections: number;
  maxPerIp: number;
  maxSessionMs: number;
  clientIdleMs: number;
  silenceMs: number;
  streamType: "fast" | "balanced";
  model: string;
  trustProxy: boolean;
  upstreamBase: string;
}
export interface UpstreamLike {
  send(data: string | Uint8Array): void;
  close(): void;
  onopen: (() => void) | null;
  onmessage: ((e: { data: unknown }) => void) | null;
  onclose: ((e?: { code?: number }) => void) | null;
  onerror: ((e?: unknown) => void) | null;
}
export const LANGUAGES: Set<string>;
export const STT_BASE: string;
export const SAMPLE_RATE: number;
export const GNANI_STT_BASE: string;
export const GNANI_FRAME_BYTES: number;
export function gnaniSttLanguage(lang: string): string;
export function gnaniSttFormat(lang: string): "codemix" | "transcribe";
export function gnaniHeaders(o: { key: string; lang: string; silenceMs?: number }): Record<string, string>;
export function translateGnani(text: string): string[];
export class Rechunker {
  constructor(size?: number);
  push(buf: Uint8Array): Uint8Array[];
}
export function sttMode(lang: string): "codemix" | "transcribe";
export function upstreamUrl(o: { base?: string; lang: string; model?: string; streamType?: string; silenceMs?: number }): string;
export function audioMessage(pcm: Uint8Array): string;
export function envConfig(env?: Record<string, string | undefined>): RelayConfig;
export function createRelay(
  cfg: RelayConfig,
  opts?: { connectUpstream?: (url: string, key: string, headers?: Record<string, string>) => UpstreamLike },
): { server: Server; stats: { accepted: number; rejected: number }; readonly live: number; close(): void };
