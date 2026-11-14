# Tayyari

An AI tutor app: students talk or type to a Teacher who answers in their language.

## Language

**Teacher**:
A person (or the built-in Vigya) whose knowledge, voice and avatar answer students' questions. Every answer comes from exactly one Teacher.
_Avoid_: persona, tutor, agent

**Vigya**:
The first, built-in Teacher. Her knowledge is the shipped curriculum index, not uploaded notes.

**Knowledge**:
Everything a Teacher can answer from: for Vigya the curriculum index, for others the Notes they added.
_Avoid_: knowledge base, corpus

**Note**:
One saved chunk of a Teacher's text (a part of a PDF, a pasted page). Searched when a student asks a question.
_Avoid_: document, chunk (internal only)

**Portal**:
The signed-in page (/teach) where a Teacher edits their profile, adds Notes and tries their own avatar.

**Invite**:
A one-time link the owner sends a new Teacher; opening it signs them in on that browser.

**Status**:
Where a Teacher is: draft, submitted, live or suspended. Students can only talk to live Teachers; the owner approves.

**Avatar**:
The face a Teacher shows: the hosted video (Simli) when connected, otherwise the animated photo.
_Avoid_: character, bot

**Voice**:
One of Gnani's 13 Timbre v3.0 voices a Teacher speaks with. Each speaks every language, and its gender decides how the Teacher speaks about themselves.

**Recording**:
An audio or video lecture a Teacher uploads. It is cut into slices in the browser, turned into text, and saved as Notes; the audio itself is not kept.

**Student**:
Someone who talks to a Teacher, identified in the pilot by an access code.
