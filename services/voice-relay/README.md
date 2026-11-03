# voice-relay

A tiny stateless WebSocket relay that lets the Tayyari browser app use **Sarvam streaming speech-to-text**
(`saaras:v3-realtime`) without exposing `SARVAM_API_KEY`.

```
browser --wss://relay/stt?token=...&lang=hi-IN--> relay --wss + Api-Subscription-Key header--> Sarvam
```

## Why it exists

Verified against `sarvamai@1.1.15` and probes with a real key (Nov 2026):

- The streaming STT endpoint is `wss://api.sarvam.ai/speech-to-text-realtime/ws` and authenticates with an
  `Api-Subscription-Key` header. A `?api-subscription-key=` query parameter is rejected (401). The key is also
  accepted as a WebSocket subprotocol (`api-subscription-key.<KEY>`), but that would put the real key in the browser.
- Sarvam has no short-lived or ephemeral token API (nothing in the SDK or the docs we could reach).
- Vercel functions cannot hold WebSockets.

So the browser authenticates to this relay with a 60 s HMAC token minted by the Next route `POST /api/voice-token`
(signed with `VOICE_RELAY_SECRET`), and the relay authenticates to Sarvam. The relay keeps no state: it forwards
audio frames and Sarvam's JSON events and enforces connection limits.

## Protocol (browser side)

- Connect: `wss://<relay>/stt?token=<token>&lang=<hi-IN|en-IN|ta-IN|te-IN|mr-IN|bn-IN|kn-IN>` (optional `sil=<ms>`,
  100-2000, overrides the end-of-speech silence for that session).
- Send binary frames: PCM16 little-endian, mono, 16 kHz (any size, even byte count; the app sends 40 ms = 1280 bytes).
- Send text JSON `{"event": "speech_start" | "speech_end" | "flush" | "end" | "ping"}`. `ping` is answered by the
  relay itself with `{"event":"pong"}`. Anything else is dropped.
- Receive Sarvam's events unchanged: `session.begin`, `vad.speech_start`, `vad.speech_end`, `transcript.partial`,
  `transcript.final`, `error`, `session.end`.
- Relay close codes: `4001` upstream failure, `4002` session limit, `4003` idle.
- Sarvam bills **audio duration sent**, silence included (measured: 4 s of silence = `audio_duration_s: 4`), and closes
  a session after 60 s without audio. The Tayyari client therefore only streams while the student is speaking (plus
  a short tail); the relay pings Sarvam every 20 s so an idle call stays open at no cost.

## Environment variables

| Name | Required | Default | Meaning |
|---|---|---|---|
| `SARVAM_API_KEY` | yes | | Sarvam key. Lives only here and in the Next app. |
| `VOICE_RELAY_SECRET` | yes | | HMAC secret, **identical** to the Next app's `VOICE_RELAY_SECRET`. Use 32+ random bytes (`openssl rand -base64 48`). |
| `PORT` | no | 8080 | Listen port (Railway/Fly set it). |
| `ALLOWED_ORIGINS` | recommended | any | Comma-separated browser origins, e.g. `https://tayyari.example,https://www.tayyari.example`. |
| `STT_SILENCE_MS` | no | 300 | Sarvam VAD silence that ends an utterance. The client adds its own semantic wait on top. |
| `STT_STREAM_TYPE` | no | fast | `fast` (partials after ~0.7 s) or `balanced` (~1.1 s). Finals use the same finalizer. |
| `STT_MODEL` | no | saaras:v3-realtime | Or `saaras:v4`. |
| `MAX_CONNECTIONS` / `MAX_CONNECTIONS_PER_IP` | no | 300 / 6 | Hard limits. |
| `MAX_SESSION_MINUTES` | no | 20 | A call longer than this reconnects (the client does it automatically). |
| `CLIENT_IDLE_SECONDS` | no | 90 | Close if the browser sends nothing (the client pings every 15 s). |
| `TRUST_PROXY` | no | 1 | Read the client IP from `X-Forwarded-For` (set `0` if the relay is exposed directly). |

And on the **Next app** (Vercel): `VOICE_RELAY_SECRET` (same value), `VOICE_RELAY_URL` (e.g. `wss://tayyari-voice-relay.fly.dev`),
and the build-time flag `NEXT_PUBLIC_STREAMING_STT=1`. If any is missing the app silently keeps using REST `/api/stt`.

## Run locally

```bash
cd services/voice-relay && npm ci
SARVAM_API_KEY=... VOICE_RELAY_SECRET=dev-secret PORT=3710 node src/server.mjs
# Next app: VOICE_RELAY_SECRET=dev-secret VOICE_RELAY_URL=ws://localhost:3710 NEXT_PUBLIC_STREAMING_STT=1 npm run dev
```

## Deploy to Mumbai (do this yourself; nothing here deploys automatically)

The relay should sit next to Sarvam and your users, so use India: Vercel `bom1` -> relay in Mumbai.

**Fly.io (region `bom`)**

```bash
cd services/voice-relay
fly launch --no-deploy --copy-config --name <your-app> --region bom
fly secrets set SARVAM_API_KEY=... VOICE_RELAY_SECRET=... ALLOWED_ORIGINS=https://<your-domain>
fly deploy
# then in Vercel: VOICE_RELAY_URL=wss://<your-app>.fly.dev, VOICE_RELAY_SECRET=..., NEXT_PUBLIC_STREAMING_STT=1, redeploy
```

**Railway**: new service from this folder (it picks up the Dockerfile), set the variables above, generate a public
domain and use `wss://<domain>`. Railway's region list changes; pick the one closest to India, and if it has no Mumbai
or other South Asia region, prefer Fly `bom`, AWS `ap-south-1` or GCP `asia-south1` (each hop adds round-trip time to
every turn).

Any host that runs a Docker container and terminates TLS (wss) in front of it works. Health check: `GET /healthz`.

## Limits and notes

- One Sarvam connection per browser connection; the relay does not pool or share sessions.
- Tokens are not single-use (stateless by design); the 60 s lifetime bounds replay. Use `ALLOWED_ORIGINS` and the
  connection limits to bound abuse, and add an edge rate limit if you see scraping.
- Audio and transcripts are never logged; the relay logs only connection duration, audio seconds and close codes.
