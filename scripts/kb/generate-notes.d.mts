export const DEFAULT_PRICE: { inUsdPerM: number; outUsdPerM: number; usdInr: number };
export interface Topic { subject: string; level: string; title: string; hint: string }
export function parseTopicLines(text: string): Topic[];
export function topicId(t: Topic): string;
export function costInr(usage: { prompt: number; completion: number }, price?: typeof DEFAULT_PRICE): number;
export function parseJsonLoose(reply: string): any;
export function validateNote(n: unknown): string[];
export function main(): Promise<void>;
