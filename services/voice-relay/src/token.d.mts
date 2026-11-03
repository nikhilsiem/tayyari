export const TOKEN_VERSION: string;
export const CLOCK_SKEW_S: number;
export function mintVoiceToken(secret: string, ttlS?: number, nowS?: number): { token: string; expiresAt: number };
export function verifyVoiceToken(
  secret: string,
  token: unknown,
  nowS?: number,
): { ok: true; payload: { iat: number; exp: number; n: string } } | { ok: false; reason: string };
