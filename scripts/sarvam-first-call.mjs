// First Sarvam call: Vigya speaks a line (text-to-speech), then we transcribe it back (speech-to-text).
// Run: node --env-file=.env scripts/sarvam-first-call.mjs
import { writeFileSync, createReadStream } from "node:fs";
import { SarvamAIClient } from "sarvamai";

const apiKey = process.env.SARVAM_API_KEY;
if (!apiKey) throw new Error("SARVAM_API_KEY is not set (add it to .env)");
const client = new SarvamAIClient({ apiSubscriptionKey: apiKey });

const text = "Namaste! Main Vigya hoon. Aaj hum Newton ke gati ke niyam padhenge.";

// 1) Text to speech: Bulbul v3, female voice "priya", Hindi.
const tts = await client.textToSpeech.convert({
  text,
  language_code: "hi-IN",
  model: "bulbul:v3",
  speaker: "priya",
  output_audio_codec: "mp3",
});
const file = "vigya-hello.mp3";
writeFileSync(file, Buffer.from(tts.audios[0], "base64"));
console.log(`TTS ok: saved ${file}`);

// 2) Speech to text: Saaras v3 in code-mix mode (Hinglish), on the audio we just made.
const stt = await client.speechToText.transcribe({
  file: createReadStream(file),
  model: "saaras:v3",
  mode: "codemix",
  language_code: "hi-IN",
});
console.log(`STT ok: "${stt.transcript}" (language: ${stt.language_code})`);
