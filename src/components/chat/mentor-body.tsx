"use client";

import { useMemo } from "react";

import type { AgentCodeLanguage } from "@/components/agents/agent-code";
import { CodeBlock } from "@/components/agents/code-block";

function normalizeCodeLang(raw: string): AgentCodeLanguage {
  const lang = raw.trim().toLowerCase();
  if (lang === "js" || lang === "javascript" || lang === "ts" || lang === "typescript") {
    return "typescript";
  }
  if (lang === "tsx" || lang === "jsx") return "tsx";
  if (lang === "sh" || lang === "shell" || lang === "bash" || lang === "zsh") return "bash";
  if (lang === "json") return "json";
  if (lang === "diff") return "diff";
  return "text";
}

function renderInlineFormatting(text: string) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return <code key={idx}>{part.slice(1, -1)}</code>;
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
}

/** Renders a streamed tutor answer: text, lists, and fenced code blocks. */
export function MentorBody({
  content,
  streaming,
}: {
  content: string;
  streaming?: boolean;
}) {
  const blocks = useMemo(() => {
    const out: Array<
      | { kind: "text"; value: string }
      | { kind: "code"; lang: string; value: string; closed: boolean }
    > = [];
    const regex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)(?:```|$)/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(content)) !== null) {
      if (match.index > lastIndex) {
        out.push({ kind: "text", value: content.slice(lastIndex, match.index) });
      }
      const fullMatch = match[0];
      const closed = fullMatch.endsWith("```");
      out.push({
        kind: "code",
        lang: match[1] || "javascript",
        value: match[2].replace(/\n$/, ""),
        closed,
      });
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < content.length) {
      out.push({ kind: "text", value: content.slice(lastIndex) });
    }
    return out;
  }, [content]);

  return (
    <div className="space-y-3">
      {blocks.map((block, index) => {
        if (block.kind === "code") {
          return (
            <CodeBlock
              key={index}
              code={block.value}
              language={normalizeCodeLang(block.lang)}
              status={streaming && !block.closed ? "streaming" : "complete"}
              showLineNumbers={block.value.includes("\n")}
              maxHeight={260}
            />
          );
        }

        const paragraphs = block.value
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean);

        return (
          <div key={index} className="space-y-2.5">
            {paragraphs.map((para, pIdx) => {
              const lines = para.split("\n");
              const isList = lines.every((l) => /^([-*]|\d+\.)\s+/.test(l.trim()));
              if (isList) {
                return (
                  <ul key={pIdx}>
                    {lines.map((line, lIdx) => (
                      <li key={lIdx}>
                        {renderInlineFormatting(line.trim().replace(/^([-*]|\d+\.)\s+/, ""))}
                      </li>
                    ))}
                  </ul>
                );
              }
              return (
                <p key={pIdx} className="whitespace-pre-wrap">
                  {renderInlineFormatting(para)}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
