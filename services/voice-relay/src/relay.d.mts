import type { Server } from "node:http";

export interface RelayConfig {
  secret: string;
  sarvamKey: string;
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
  send(data: string): void;
  close(): void;
  onopen: (() => void) | null;
  onmessage: ((e: { data: unknown }) => void) | null;
  onclose: ((e?: { code?: number }) => void) | null;
  onerror: ((e?: unknown) => void) | null;
}
export const LANGUAGES: Set<string>;
export const STT_BASE: string;
export const SAMPLE_RATE: number;
export function sttMode(lang: string): "codemix" | "transcribe";
export function upstreamUrl(o: { base?: string; lang: string; model?: string; streamType?: string; silenceMs?: number }): string;
export function audioMessage(pcm: Uint8Array): string;
export function envConfig(env?: Record<string, string | undefined>): RelayConfig;
export function createRelay(
  cfg: RelayConfig,
  opts?: { connectUpstream?: (url: string, key: string) => UpstreamLike },
): { server: Server; stats: { accepted: number; rejected: number }; readonly live: number; close(): void };
