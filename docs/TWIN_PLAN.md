# Teacher twins: plan

Goal: each teacher's AI on Brightor works the way a full "digital twin" product works: built from a short
interview in the teacher's own words, answering from structured knowledge of how *they* teach, checked against
*their* rules, handing questions it can't answer to the real teacher, and improving every time the teacher
reviews or corrects it. Same capabilities as products like TwinCafe; our own design, words and code (we do not
copy their app, text or look, and we do not reverse engineer it: their terms forbid it, and we don't need to).

Free services only for now (Groq for the LLM and transcription, Neon for storage). Paid parts are listed last.

## How an answer is made (target)

1. **Understand** the question (language detection, query rewrite: already built).
2. **Pull the right knowledge**: search the teacher's knowledge cards first (corrections and the teacher's own
   replies rank highest), then expand along the topic (the same topic's method, common mistake and example
   cards come along), then the teacher's raw notes, then the shared syllabus notes.
3. **Reason** over it (the chat model, grounded in what was pulled; it cites the card or note).
4. **Check against the teacher's rules**: their boundary cards ("don't give answers to homework", "send career
   questions to me") are always in the prompt, with the safety rules already there.
5. **Answer as the teacher**: their style cards (phrases, language mix, how they open and close) are always in
   the prompt; the voice is theirs where available.
6. **Hand off** when nothing solid matched: "I'll check with your teacher" puts the question in the teacher's
   inbox; the teacher's reply goes back to the student and becomes a new card.
7. **Improve from review**: the teacher sees recent answers, approves or corrects them; each correction is a card.

## Phases

| # | What | Free? | Status |
|---|---|---|---|
| 1 | **Knowledge cards** (our "context graph"): table `teacher_knowledge`, kinds method / mistake / example / fact / opinion / boundary / style / qa, linked by topic; search with topic expansion; style and boundary cards always in the prompt | yes | built |
| 2 | **Interview setup** (~10 min): the AI asks the teacher ~10 questions, answered by voice (transcribed) or typing; each answer becomes cards the teacher checks and edits | yes | built |
| 3 | **Organise my notes**: turn existing notes into cards with the LLM | yes | built |
| 4 | **Review and correct**: recent answers on the dashboard, approve or correct (typed or spoken); corrections become top-ranked cards | yes | built |
| 5 | **Inbox / handoff**: "I'll check with your teacher" questions go to the teacher's inbox; the reply reaches the student in the app and becomes a card | yes | built |
| 6 | **Who can use it**: anyone with the link, or only a batch with a join code | yes | built |
| 7 | **Consent upgrade**: declare "this is me" or "I have written permission from this teacher"; 18+ only; no minor's face or voice; withdrawal hides the twin at once and deletes within 7 days | yes | built |
| 8 | **Practice mode**: viva / oral test / interview role-play with the teacher's AI | yes | built |
| 9 | **Embed**: a widget for the teacher's own website or coaching page | yes | built |
| 10 | Teacher's own cloned voice | paid (TTS with cloning) | later |
| 11 | Talking video from the teacher's photo | paid (avatar API) | later |
| 12 | Live takeover: the teacher joins a student's chat in real time | free but large | later |

## Knowledge that can be wrong (built)

A teacher's AI knows more than a chat bot that only repeats one person, so more of it can be wrong. What we do about it:

| # | What | How |
|---|---|---|
| 1 | **Unchecked cards** | Cards the AI wrote from notes or an interview start "not checked": they count 0.7x in search and are shown to the model as "summary of the teacher's notes, not yet checked", so they are never quoted as the teacher's words and, alone, do not count as "in your notes" (the question goes to the teacher instead). ✓ This is right, or any edit, confirms a card. Cards the teacher wrote (manual, reply, correction, approved) and notes kept word for word (no model) start checked. |
| 2 | **Contradiction alerts** | After cards are added, a background check (`lib/server/twin-review.ts`) shows the model each new card with up to 3 of the teacher's existing cards on the same topic. A clear contradiction flags the new card; the teacher sees both side by side: keep one, or both are right. A disputed card counts 0.5x and the model is told not to rely on it alone. |
| 3 | **Fact check** | The same call checks facts, formulas, units and laws against the standard textbook (NCERT, JEE/NEET level). Opinions, how the teacher talks and their rules are never fact-checked. A card flagged as wrong is not used until the teacher decides; its words are never changed for them. |
| 4 | **Expiry** | Cards about exam pattern, syllabus, cut-offs, marking, dates and the like are dated to the exam session (April to March, named by the exam year). In a later session they count 0.5x, the model is told they may be out of date, and the teacher is asked "Still true for 2028?". |
| 5 | **Everyone or only this student** | Replying or correcting in the inbox, the teacher chooses "Teach my AI for every student" (a Q&A card) or "Only for this student" (goes into that student's memory: `teacher_student_notes`). The student gets the reply either way. |
| 6 | **Weak cards** | Each answer records the cards it used. A teacher's correction, or a student's report, of that answer adds a miss to those cards: they count less (1 / (1 + 0.5 x misses)) and go up the review list. Confirming or editing a card resets it. |

The teacher's page shows one list, "Check what your AI knows", most urgent first: may be wrong, disagrees with another card, led to a wrong answer, still true this year?, not checked yet.

## Privacy and safety rules (apply to every phase)

- Students stay anonymous to teachers (per-teacher hash), as now.
- Questions and answers stored for review are clipped and deleted with the teacher or the student's account.
- Cards are the teacher's data: they can see, edit and delete every one; deleting the teacher deletes them.
- Every reply is labelled AI ("AI replica of X"); synthetic voice and video stay labelled.
- A twin is only ever of the person creating it, or made with that person's written permission.
