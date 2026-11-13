// The voice engine's output AnalyserNode, shared with the avatar without importing the (lazily loaded)
// engine. voice-session.ts registers it; Avatar.tsx reads the spectrum from it for mouth shape.
let analyser: AnalyserNode | null = null;

export function setVigyaAnalyser(a: AnalyserNode | null): void {
  analyser = a;
}
export function getVigyaAnalyser(): AnalyserNode | null {
  return analyser;
}
