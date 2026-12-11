"use client";

import { useMemo, useRef } from "react";

type Token = { type: "plain" | "comment" | "string" | "keyword" | "number"; value: string };

const JS_KEYWORDS = new Set([
  "const",
  "let",
  "var",
  "function",
  "return",
  "if",
  "else",
  "for",
  "while",
  "of",
  "in",
  "new",
  "true",
  "false",
  "null",
  "undefined",
  "class",
  "export",
  "import",
  "from",
  "async",
  "await",
]);

function tokenizeLine(line: string): Token[] {
  const tokens: Token[] = [];
  const regex = /(\/\/.*$|"(?:\\.|[^"])*"|'(?:\\.|[^'])*'|`(?:\\.|[^`])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][\w$]*\b)/g;
  let lastIndex = 0;

  for (const match of line.matchAll(regex)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      tokens.push({ type: "plain", value: line.slice(lastIndex, idx) });
    }
    const val = match[0];
    if (val.startsWith("//")) {
      tokens.push({ type: "comment", value: val });
    } else if (val.startsWith('"') || val.startsWith("'") || val.startsWith("`")) {
      tokens.push({ type: "string", value: val });
    } else if (/^\d/.test(val)) {
      tokens.push({ type: "number", value: val });
    } else if (JS_KEYWORDS.has(val)) {
      tokens.push({ type: "keyword", value: val });
    } else {
      tokens.push({ type: "plain", value: val });
    }
    lastIndex = idx + val.length;
  }

  if (lastIndex < line.length) {
    tokens.push({ type: "plain", value: line.slice(lastIndex) });
  }
  return tokens;
}

export function CodeEditor({
  value,
  onChange,
  filename = "two-sum.js",
  language = "JavaScript",
  ariaLabel = "Code editor",
}: {
  value: string;
  onChange: (next: string) => void;
  filename?: string;
  language?: string;
  ariaLabel?: string;
}) {
  const preRef = useRef<HTMLPreElement>(null);
  const lines = useMemo(() => value.split("\n"), [value]);
  const tokenizedLines = useMemo(() => lines.map(tokenizeLine), [lines]);

  function handleScroll(e: React.UIEvent<HTMLTextAreaElement>) {
    if (preRef.current) {
      preRef.current.scrollTop = e.currentTarget.scrollTop;
      preRef.current.scrollLeft = e.currentTarget.scrollLeft;
    }
  }

  return (
    <div className="code-shell">
      <div className="code-toolbar">
        <span>{filename}</span>
        <span>{language}</span>
      </div>
      <div className="code-body">
        <div className="code-gutter" aria-hidden="true">
          {lines.map((_, idx) => (
            <span key={idx}>{idx + 1}</span>
          ))}
        </div>
        <div className="code-stage">
          <pre ref={preRef} className="code-highlight" aria-hidden="true">
            {tokenizedLines.map((lineTokens, lineIdx) => (
              <div key={lineIdx} className="code-line">
                {lineTokens.length === 0 ? " " : lineTokens.map((tok, tokIdx) => (
                  <span key={tokIdx} className={`tok-${tok.type}`}>
                    {tok.value}
                  </span>
                ))}
              </div>
            ))}
          </pre>
          <textarea
            className="code-input"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onScroll={handleScroll}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            aria-label={ariaLabel}
          />
        </div>
      </div>
    </div>
  );
}
