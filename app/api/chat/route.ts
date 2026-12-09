import { after } from "next/server";
import { buildMessages, groundingFor, sourceTitles } from "@/lib/prompts";
import { heldReply, PHOTO_QUESTION, questionAbout, shouldHold, storedAnswer } from "@/lib/hold";
import { IMAGE_CHARS, meter, SPOKEN_CHARS_PER_SEC } from "@/lib/server/cost-meter";
import { detectLanguage } from "@/lib/language-detect";
import { checkChatQuota, recordUsage, studentCode } from "@/lib/server/pilot";
import { getProviderConfig, LLMError, streamChat } from "@/lib/server/llm";
import { routerMode } from "@/lib/server/router";
import { retrieveEx } from "@/lib/server/retrieval";
import { isFreeMode } from "@/lib/server/provider";
import { preconnectSarvam } from "@/lib/server/sarvam";
import { batchAllowed, requestTeacherId, resolveTeacher, teacherNotesFor } from "@/lib/server/teachers";
import { teacherAccountId } from "@/lib/server/teacher-auth";
import { twinContext } from "@/lib/server/teacher-knowledge";
import { addThread, canKeepImage } from "@/lib/server/teacher-inbox";
import { NOTES_MARKER, SPEAK_MARKER } from "@/lib/types";
import { recordTeacherEvent, studentHash, topicFromTitle } from "@/lib/server/teacher-stats";
import { EMPTY_MEMORY, memoryBlock, studentMemory } from "@/lib/server/student-memory";
import { clientIp, jsonError, LIMITS, parseChatRequest, rateLimit, tooManyRequests } from "@/lib/server/http";
import { sharedRateLimit } from "@/lib/server/shared-limit";
import { accountsRequired, rawStudentId } from "@/lib/server/student-id";
import { accountState } from "@/lib/server/accounts";
import { sessionFrom } from "@/lib/session-token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: Request): Promise<Response> {
  console.info("[chat] request");
  const t0 = performance.now(); // per-stage timing, logged once the answer has streamed (see "[chat] timing")
  if (!getProviderConfig().serverLLM) return jsonError("no_server_llm", 503);
  // A voice call sends a turn every few seconds (and barge-ins abort and resend), so allow bursts. The tight limit is per
  // student; the address limit is wide, because a coaching room's wifi puts a whole batch of 40 behind one address.
  const ip = clientIp(req);
  const who = req.headers.get("x-vigya-student")?.slice(0, 64) || ip;
  if (!(await sharedRateLimit(`chat:ip:${ip}`, 240, 80))) return tooManyRequests();
  if (!(await sharedRateLimit(`chat:s:${who}`, 20, 10))) return tooManyRequests();

  // Pilot: a student's daily answer limit (the middleware has already checked the signed cookie).
  const pilotStudent = studentCode(req);
  if (pilotStudent) {
    const q = await checkChatQuota(pilotStudent);
    if (!q.ok) {
      return jsonError(q.reason === "daily_limit" ? "daily_limit" : "pilot_inactive", q.reason === "daily_limit" ? 429 : 403, {
        used: q.student?.usedToday ?? 0,
        cap: q.student?.dailyCap ?? 0,
      });
    }
  }

  // Accounts: the cookie said "ok", but a parent can withdraw consent since; check the database (cached 30 s).
  if (accountsRequired()) {
    const s = await sessionFrom(req);
    if (!s) return jsonError("login_required", 401);
    try {
      const st = await accountState(s.accountId);
      if (!st) return jsonError("login_required", 401);
      if (st.status !== "ok") return jsonError(st.status === "consent" ? "consent_required" : "profile_required", 403);
    } catch (e) {
      console.error("[chat] account check failed, allowing:", (e as Error).message); // the signed cookie said ok
    }
  }

  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > LIMITS.maxImageBytes * 1.5 + 200_000) return jsonError("body_too_large", 413);
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("invalid_json", 400);
  }
  const parsed = parseChatRequest(body);
  if (typeof parsed === "string") return jsonError(parsed, 400);
  // The reply follows the language the student just used (script of the message), not only the settings language.
  const lastMsg = parsed.messages[parsed.messages.length - 1]!;
  if (lastMsg.role === "user") parsed.language = detectLanguage(lastMsg.content, parsed.language);

  const lastUser = parsed.messages[parsed.messages.length - 1]!.content;
  // "Show me the full solution now" (the hints-first button) is about the question before it: look that question up in
  // the notes, and name it in the tutor's inbox, so a question the notes answer is not held just for its follow-up.
  const topicText = questionAbout(parsed.messages);
  const voice = parsed.mode === "voice";
  if (voice && !isFreeMode()) preconnectSarvam(1); // the first TTS request follows within ~0.5 s
  // Voice mode: fewer reference snippets keep the prompt short and the first token fast.
  // Voice skips the LLM keyword rewrite unless the alias map found nothing (latency); both fall back quietly.
  const teacher = await resolveTeacher(requestTeacherId(req, (body as { teacherId?: unknown }).teacherId));
  // A batch-only teacher (docs/TWIN_PLAN.md phase 6): only students who entered the teacher's join code.
  if (teacher.batchOnly && !(await batchAllowed(req, teacher.id, await teacherAccountId(req)))) return jsonError("batch_only", 403, { teacher: teacher.id });
  // The teacher's own notes come first, then the shared syllabus notes (one fewer of those when the teacher's notes matched).
  // The student, anonymous and per teacher (same hash as the dashboard), for memory and the dashboard event.
  const rawStudent = await rawStudentId(req);
  const student = studentHash(teacher.id, rawStudent);
  // Memory must never slow a reply: whatever is not back in 300 ms is skipped for this turn.
  const memory = Promise.race([studentMemory(teacher.id, student), new Promise<typeof EMPTY_MEMORY>((r) => setTimeout(() => r(EMPTY_MEMORY), 300))]);
  const twinOn = !teacher.builtin && !teacher.house;
  const [twin, notes, found, mem] = await Promise.all([
    twinOn ? twinContext(teacher.id, topicText, voice ? 1 : 2) : Promise.resolve({ snippets: [], style: "", rules: "" }),
    teacherNotesFor(teacher.id, topicText, voice ? 1 : 2),
    retrieveEx(topicText, { k: voice ? 2 : 4, rewrite: true, rewriteTimeoutMs: voice ? 1200 : 3000 }),
    memory,
  ]);
  const contextMs = Math.round(performance.now() - t0);
  // The teacher's cards first (their corrections, interview, replies), then their raw notes: at most 2 in voice, 3 in text.
  const own = [...twin.snippets, ...notes].slice(0, voice ? 2 : 3);
  const snippets = [...own, ...found.snippets.slice(0, Math.max(1, found.snippets.length - own.length))];
  const confidence = own.length && found.confidence.level !== "high" ? "medium" : found.confidence.level;
  // Grounding: cite the teacher's note when one matched; for a created teacher with nothing solid, say the real teacher
  // will check it (the question lands on their dashboard as flagged).
  // Only what the teacher stands behind counts as "in your notes": an unchecked AI summary of their notes is used, but
  // with nothing better the question still goes to the teacher.
  const citable = own.filter((s) => s.title.startsWith("Teacher's own note: ")).length;
  const grounding = groundingFor(citable, found.confidence.level, !teacher.builtin && !teacher.house);
  const usedCards = own.map((s) => s.id.match(/^teacher-card-(\d+)$/)?.[1]).filter((x): x is string => !!x);
  // Training wheels (docs/PILOT.md): the teacher checks this answer before the student sees it.
  // A photo the inbox cannot keep is not held: the tutor would approve an answer to a picture they cannot see.
  const held = twinOn && shouldHold(teacher.answerMode, grounding, lastUser, !!lastMsg.image) && (!lastMsg.image || canKeepImage(lastMsg.image));
  // What the tutor needs to judge the answer: the question (named as a photo when it came with no words), the photo of a
  // held question, and the turns just before it, so "is 45 right?" is not read on its own.
  const question = lastMsg.image ? (lastUser.trim() ? `${PHOTO_QUESTION} ${lastUser.trim()}` : PHOTO_QUESTION) : topicText;
  const before = parsed.messages.slice(0, -1).slice(-2);
  const context = before.map((m) => `${m.role === "user" ? "Student" : "AI"}: ${m.content.replace(SPEAK_MARKER, " ").replace(NOTES_MARKER, " ").trim().slice(0, 700)}`).join("\n");
  const sources = sourceTitles(snippets);
  const messages = buildMessages(parsed, snippets, {
    grounding,
    memory: memoryBlock(mem, teacher.name),
    twin: { style: twin.style, rules: twin.rules },
    hintsFirst: twinOn && !!teacher.hintsFirst,
    retrievalConfidence: confidence,
    teacher: { name: teacher.name, gender: teacher.gender, subjects: teacher.subjects, style: teacher.style, house: teacher.house, tracks: teacher.tracks },
  });

  let result: Awaited<ReturnType<typeof streamChat>>;
  try {
    // x-vigya-student is an opaque id for the per-student daily budget guard (lib/server/router.ts);
    // there are no accounts yet, so it is optional and the default guard allows everything.
    const studentId = req.headers.get("x-vigya-student")?.slice(0, 64) || undefined;
    // A held answer is written after the student has had their reply, so it must not stop when they disconnect.
    result = await streamChat(messages, { signal: held ? undefined : req.signal, mode: parsed.mode, studentId });
  } catch (e) {
    const err = e instanceof LLMError ? e : new LLMError(String(e));
    console.error("[chat]", err.message);
    return jsonError(err.status === 503 ? "no_server_llm" : err.status === 429 ? "llm_busy" : "llm_unavailable", err.status === 429 ? 429 : err.status === 503 ? 503 : 502);
  }

  if (pilotStudent) after(() => recordUsage(pilotStudent, "chat")); // counts answers that actually started
  // The teacher's dashboard and the student's memory: anonymous student, the question, its topic and whether notes
  // covered it. Recorded for every teacher (Vigya too, so her students also get memory).
  // No topic when nothing matched well: a weak syllabus hit would file the question under an unrelated chapter.
  const topic = grounding === "check" ? "" : topicFromTitle(own[0]?.title ?? (found.snippets.find((x) => x.kind === "concept") ?? found.snippets[0])?.title);
  {
    after(() =>
      recordTeacherEvent({
        teacherId: teacher.id,
        student,
        mode: voice ? "voice" : "text",
        language: parsed.language,
        question: topicText,
        topic,
        confidence: own.length ? "high" : grounding === "check" ? "none" : found.confidence.level,
        ownNote: own.length > 0,
      }),
    );
  }

  // A created teacher's twin: every answer goes to the teacher's review list once it has streamed; an answer that said
  // "I'll check with your teacher" goes to their inbox as a question to answer (lib/server/teacher-inbox.ts).
  let full = "";
  let finish: (ok: boolean) => void = () => undefined;
  const finished = new Promise<boolean>((r) => (finish = r));
  // Cost per active student (lib/server/cost-meter.ts): what went to the model and came back, per answer.
  const llmIn = messages.reduce((a, m) => a + m.content.length + (m.image ? IMAGE_CHARS : 0), 0);
  const meterAnswer = (outChars: number) =>
    meter(teacher.id, student, { answers: 1, llm_in_chars: llmIn, llm_out_chars: outChars, ...(voice ? { stt_seconds: Math.max(1, lastUser.length / SPOKEN_CHARS_PER_SEC) } : {}) });

  if (held) {
    // The answer is written now and waits in the teacher's inbox; the student is told it is with the teacher.
    after(async () => {
      let text = "";
      try {
        for await (const v of result.stream) if (text.length < 6000) text += v;
      } catch (e) {
        console.error("[chat] held answer", (e as Error).message);
      }
      const answer = storedAnswer(text, voice);
      await meterAnswer(text.length);
      await addThread(teacher.id, { kind: "held", student, question, answer, topic, language: parsed.language, cards: usedCards, image: lastMsg.image, context }).catch((e) =>
        console.error("[chat] inbox", (e as Error).message),
      );
      console.info("[chat] timing", JSON.stringify({ outcome: "held", mode: parsed.mode, language: parsed.language, grounding, contextMs, totalMs: Math.round(performance.now() - t0), chars: text.length }));
    });
    return new Response(heldReply(teacher.name, parsed.language, voice), {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Brightor-Teacher": teacher.id,
        "X-Brightor-Grounding": "held",
        "X-Brightor-Sources": "%5B%5D",
      },
    });
  }

  after(async () => {
    await finished;
    await meterAnswer(full.length);
  });
  if (twinOn && question.trim()) {
    after(async () => {
      if (!(await finished) || !full.trim()) return;
      const answer = storedAnswer(full, voice);
      await addThread(teacher.id, { kind: grounding === "check" ? "ask" : "answer", student, question, context, answer, topic, language: parsed.language, cards: usedCards }).catch((e) =>
        console.error("[chat] inbox", (e as Error).message),
      );
    });
  }

  const encoder = new TextEncoder();
  const iter = result.stream;
  const openMs = Math.round(performance.now() - t0);
  let firstMs = 0;
  let chars = 0;
  // One line per answer, for latency dashboards: where the time went before the student saw the first word.
  const logTiming = (outcome: string) =>
    console.info(
      "[chat] timing",
      JSON.stringify({ outcome, mode: parsed.mode, language: parsed.language, provider: result.provider.id, model: result.provider.model, grounding, image: !!lastMsg.image, contextMs, openMs, firstMs, totalMs: Math.round(performance.now() - t0), chars }),
    );
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { value, done } = await iter.next();
        if (done) {
          logTiming("done");
          finish(true);
          controller.close();
        } else {
          if (!firstMs && value) firstMs = Math.round(performance.now() - t0);
          chars += value.length;
          if (full.length < 6000) full += value;
          controller.enqueue(encoder.encode(value));
        }
      } catch (e) {
        console.error("[chat] stream error", (e as Error).message);
        finish(false);
        controller.close();
      }
    },
    async cancel() {
      logTiming("cancelled");
      finish(false);
      await iter.return(undefined);
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
      "X-Vigya-Provider": result.provider.id,
      "X-Vigya-Model": result.provider.model,
      "X-Vigya-Router": voice ? "voice" : routerMode(),
      "X-Brightor-Teacher": teacher.id,
      // Shown under the answer: "From Sharma Sir's notes: Projectile motion (p. 3)" or "Sent to Sharma Sir to check".
      "X-Brightor-Grounding": grounding,
      "X-Brightor-Sources": encodeURIComponent(JSON.stringify(grounding === "own" ? sources.own : grounding === "syllabus" ? sources.syllabus : [])),
    },
  });
}

