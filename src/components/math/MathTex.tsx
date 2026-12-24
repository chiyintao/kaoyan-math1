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

export interface RichMathTextProps {
  /** Mixed prose with optional `$...$` inline and `$$...$$` display LaTeX. */
  text: string;
  className?: string;
}

/**
 * Renders mixed Chinese prose + inline/block KaTeX formulas with zero raw `$` leaks.
 */
export const RichMathText = React.memo(function RichMathText({
  text,
  className = '',
}: RichMathTextProps): React.ReactElement {
  const segments = useMemo(() => parseRichMath(text), [text]);

  if (segments.length === 0) return <></>;

  return (
    <span className={`math-rich-text leading-relaxed ${className}`}>
      {segments.map((seg, idx) => {
        if (seg.type === 'display') {
          return (
            <MathTex
              key={idx}
              tex={seg.content}
              display
              className="my-2 ky-formula-box"
            />
          );
        }
        if (seg.type === 'inline') {
          return <MathTex key={idx} tex={seg.content} />;
        }
        return <React.Fragment key={idx}>{seg.content}</React.Fragment>;
      })}
    </span>
  );
});
