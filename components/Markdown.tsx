"use client";
import { memo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/contrib/mhchem"; // enables \ce{...} for chemistry

/**
 * While a reply is still streaming, an unclosed $$ or $ makes the rest of the text flicker
 * between maths and prose. Close it temporarily so partial output renders stably.
 */
export function closeOpenMath(s: string): string {
  const blocks = s.match(/(?<!\\)\$\$/g)?.length ?? 0;
  if (blocks % 2 === 1) return s + "\n$$";
  const singles = s.replace(/(?<!\\)\$\$/g, "").match(/(?<!\\)\$/g)?.length ?? 0;
  return singles % 2 === 1 ? s + "$" : s;
}

/**
 * remark-math only treats $$...$$ as display maths when the fences sit on their own lines.
 * Models often write a whole display equation on one line, so a line consisting only of
 * $$...$$ is expanded into fenced form. $$ inside running prose stays inline.
 */
export function normalizeDisplayMath(s: string): string {
  // Some models (gpt-oss, Llama) ignore the "$ only" instruction and write \[ ... \] and \( ... \).
  const dollars = s
    .replace(/\\\[([\s\S]+?)\\\]/g, (_m, body: string) => `\n$$\n${body.trim()}\n$$\n`)
    .replace(/\\\(([\s\S]+?)\\\)/g, (_m, body: string) => `$${body.trim()}$`);
  return dollars.replace(/^[ \t]*\$\$([^\n]+?)\$\$[ \t]*$/gm, (_m, body: string) => `$$\n${body.trim()}\n$$`);
}

function MarkdownImpl({ text, streaming = false }: { text: string; streaming?: boolean }) {
  const source = normalizeDisplayMath(streaming ? closeOpenMath(text) : text);
  return (
    <div className="prose-vigya">
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
        {source}
      </ReactMarkdown>
    </div>
  );
}

export default memo(MarkdownImpl);
