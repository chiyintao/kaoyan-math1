import React, { useMemo } from 'react';
import katex from 'katex';

export interface MathTexProps {
  /** Raw LaTeX expression (without surrounding $ delimiters). */
  tex: string;
  /** Render as centered display equation (`true`) or inline equation (`false`). */
  display?: boolean;
  className?: string;
}

function renderLatexSafe(tex: string, displayMode: boolean): string {
  let cleaned = tex.trim();
  if (!cleaned) return '';
  // Defensively strip accidental outer $$...$$ or $...$ delimiters
  if (cleaned.startsWith('$$') && cleaned.endsWith('$$') && cleaned.length > 4) {
    cleaned = cleaned.slice(2, -2).trim();
  } else if (
    cleaned.startsWith('$') &&
    cleaned.endsWith('$') &&
    cleaned.length > 2 &&
    !cleaned.slice(1, -1).includes('$')
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  try {
    return katex.renderToString(cleaned, {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
    });
  } catch {
    return '';
  }
}

/**
 * Memoized KaTeX formula renderer with safe fallback (never crashes UI on malformed TeX).
 */
export const MathTex = React.memo(function MathTex({
  tex,
  display = false,
  className = '',
}: MathTexProps): React.ReactElement {
  const html = useMemo(() => renderLatexSafe(tex, display), [tex, display]);

  if (!html) {
    return (
      <code className={`font-mono-tech text-[0.9em] text-ink-secondary ${className}`}>
        {tex}
      </code>
    );
  }

  if (display) {
    return (
      <div
        className={`max-w-full overflow-x-auto overflow-y-hidden ${className}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
});

interface MathSegment {
  type: 'text' | 'inline' | 'display';
  content: string;
}

/**
 * Splits mixed Chinese/English prose containing `$$...$$` display math and `$...$` inline math
 * while preserving escaped `\$` currency signs and preventing raw `$` leaks.
 */
function parseRichMath(input: string): MathSegment[] {
  if (!input) return [];
  const segments: MathSegment[] = [];
  const len = input.length;
  let i = 0;
  let textStart = 0;

  const flushText = (end: number): void => {
    if (end > textStart) {
      const slice = input.slice(textStart, end).replace(/\\\$/g, '$');
      if (slice) segments.push({ type: 'text', content: slice });
    }
  };

  while (i < len) {
    if (input[i] === '\\' && input[i + 1] === '$') {
      i += 2;
      continue;
    }

    if (input[i] === '$') {
      // Display block: $$...$$
      if (input[i + 1] === '$') {
        const closeIdx = input.indexOf('$$', i + 2);
        if (closeIdx !== -1) {
          flushText(i);
          segments.push({
            type: 'display',
            content: input.slice(i + 2, closeIdx),
          });
          i = closeIdx + 2;
          textStart = i;
          continue;
        }
      } else {
        // Inline math: $...$
        let j = i + 1;
        let foundClose = -1;
        while (j < len) {
          if (input[j] === '\\' && j + 1 < len) {
            j += 2;
            continue;
          }
          if (input[j] === '$') {
            foundClose = j;
            break;
          }
          j += 1;
        }
        if (foundClose !== -1 && foundClose > i + 1) {
          const inner = input.slice(i + 1, foundClose);
          // Avoid treating lone whitespace-bounded dollar signs as math
          if (!/^\s+$/.test(inner)) {
            flushText(i);
            segments.push({ type: 'inline', content: inner });
            i = foundClose + 1;
            textStart = i;
            continue;
          }
        }
      }
    }

    i += 1;
  }

  flushText(len);
  return segments;
}

type RichToken =
  | { type: 'text'; content: string }
  | { type: 'inline'; content: string }
  | { type: 'display'; content: string }
  | { type: 'bold-marker' };

/**
 * Splits `text` segments around balanced `**...**` Markdown bold markers outside math blocks,
 * allowing bold spans that wrap both Chinese prose and inline `$...$` formulas.
 */
function groupBoldSegments(
  segments: MathSegment[],
): Array<
  | { type: 'text'; content: string }
  | { type: 'inline'; content: string }
  | { type: 'display'; content: string }
  | { type: 'bold'; children: Array<{ type: 'text' | 'inline'; content: string }> }
> {
  const tokens: RichToken[] = [];
  for (const seg of segments) {
    if (seg.type !== 'text') {
      tokens.push(seg);
      continue;
    }
    const parts = seg.content.split('**');
    for (let i = 0; i < parts.length; i += 1) {
      if (parts[i]) tokens.push({ type: 'text', content: parts[i] });
      if (i < parts.length - 1) tokens.push({ type: 'bold-marker' });
    }
  }

  // Track balanced bold-marker pairs within each prose run (broken only by display blocks)
  const paired = new Set<number>();
  let openIdx: number | null = null;
  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (tok.type === 'display') {
      openIdx = null;
      continue;
    }
    if (tok.type === 'bold-marker') {
      if (openIdx === null) {
        openIdx = i;
      } else {
        paired.add(openIdx);
        paired.add(i);
        openIdx = null;
      }
    }
  }

  const out: Array<
    | { type: 'text'; content: string }
    | { type: 'inline'; content: string }
    | { type: 'display'; content: string }
    | { type: 'bold'; children: Array<{ type: 'text' | 'inline'; content: string }> }
  > = [];
  let activeBold: Array<{ type: 'text' | 'inline'; content: string }> | null = null;

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (tok.type === 'bold-marker') {
      if (!paired.has(i)) {
        const literal = { type: 'text' as const, content: '**' };
        if (activeBold) activeBold.push(literal);
        else out.push(literal);
      } else if (activeBold === null) {
        activeBold = [];
      } else {
        out.push({ type: 'bold', children: activeBold });
        activeBold = null;
      }
      continue;
    }
    if (tok.type === 'display') {
      if (activeBold) {
        out.push({ type: 'bold', children: activeBold });
        activeBold = null;
      }
      out.push(tok);
      continue;
    }
    if (activeBold) activeBold.push(tok);
    else out.push(tok);
  }
  if (activeBold) {
    out.push({ type: 'bold', children: activeBold });
  }
  return out;
}

export interface RichMathTextProps {
  /** Mixed prose with optional `**bold**`, `$...$` inline, and `$$...$$` display LaTeX. */
  text: string;
  className?: string;
}

/**
 * Renders mixed Chinese prose + Markdown `**bold**` + inline/block KaTeX formulas with zero raw `$` or `**` leaks.
 */
export const RichMathText = React.memo(function RichMathText({
  text,
  className = '',
}: RichMathTextProps): React.ReactElement {
  const nodes = useMemo(() => groupBoldSegments(parseRichMath(text)), [text]);

  if (nodes.length === 0) return <></>;

  return (
    <span className={`math-rich-text leading-relaxed ${className}`}>
      {nodes.map((node, idx) => {
        if (node.type === 'display') {
          return (
            <MathTex
              key={idx}
              tex={node.content}
              display
              className="my-2 ky-formula-box"
            />
          );
        }
        if (node.type === 'inline') {
          return <MathTex key={idx} tex={node.content} />;
        }
        if (node.type === 'bold') {
          return (
            <strong key={idx} className="font-semibold text-ink">
              {node.children.map((ch, cIdx) =>
                ch.type === 'inline' ? (
                  <MathTex key={cIdx} tex={ch.content} />
                ) : (
                  <React.Fragment key={cIdx}>{ch.content}</React.Fragment>
                ),
              )}
            </strong>
          );
        }
        return <React.Fragment key={idx}>{node.content}</React.Fragment>;
      })}
    </span>
  );
});
