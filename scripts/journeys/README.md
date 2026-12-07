# Journey scripts

Two end-to-end runs against a live Brightor app (local or deployed). They use the same APIs as the web app and time
what a student actually waits for.

```bash
node scripts/journeys/teacher.mjs --base <url> [--material <file> ...] [--ask "<question>" ...] [--delete]
node scripts/journeys/student.mjs --base <url> [--mode voice|text] [--plan plan.json] [--photo question.jpg]
node scripts/journeys/photo-eval.mjs --base <url> [--runs 3]
```

**photo-eval.mjs**: 8 photo doubts with known answers (printed, handwriting-style, Hindi, tilted, faint, a table),
drawn with Playwright and scored. Use it to compare vision models. On 7 Dec production (Groq `qwen/qwen3.8-27b`) scored
8/8 with a 1.6 s median to the first text.

**teacher.mjs**: onboarding (profile, photo, voice, style, consent), then study material in any form, then students'
questions answered from it, then the teacher's dashboard.
- Material formats: PDF, Word (.docx), Markdown or text, web pages (.html), and class recordings or voice notes
  (audio or video; transcribed by the app).
- Photos of handwritten notes and scanned PDFs are not read yet. The script says so and skips them.
- Without `--photo` it uses a fictional AI-generated face, named "Test teacher". A real photo needs `--consent`.

**student.mjs**: one student, six tutors, four subjects, five languages. Each tutor gets a question and a follow-up
that only makes sense with the earlier answer.

Each answer prints:
- time to the first text, the first full sentence (when a voice call can start speaking) and the full answer;
- where it came from: the tutor's own notes, Brightor's syllabus notes, or "flagged for the teacher";
- the start of the reply.

When the AI provider answers "too many requests", the script waits and retries, and counts it. The app would fall back
to a much slower on-device model instead.

Without AI keys (`/api/config` shows `serverLLM: false`), the onboarding, upload and dashboard steps still run, but
answers fail with `no_server_llm`.
