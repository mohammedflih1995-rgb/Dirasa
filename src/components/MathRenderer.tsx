import React, { useMemo } from 'react';
import katex from 'katex';
import { sanitizeSafeUrl } from '../utils/urlSafety';

interface MathRendererProps {
  content: string;
  className?: string;
  isBubble?: boolean;
}

/**
 * Preprocesses formula string for KaTeX:
 * - Fixes common chemical and mathematical arrows: ->, -->, <=>, <->
 * - Cleans stray backslashes or duplicate escapes
 * - Sanitizes unescaped characters that cause KaTeX parser anomalies
 */
function sanitizeFormula(rawFormula: string): string {
  if (!rawFormula) return '';
  let f = rawFormula.trim();

  // Normalize chemical / reaction arrows
  f = f.replace(/<==>/g, '\\rightleftharpoons');
  f = f.replace(/<=>/g, '\\rightleftharpoons');
  f = f.replace(/<->/g, '\\leftrightarrow');
  f = f.replace(/-->/g, '\\longrightarrow');
  f = f.replace(/(^|[^\\])->/g, '$1\\rightarrow');

  // Fix doubled backslashes common in JSON outputs
  f = f.replace(/\\\\([a-zA-Z]+)/g, '\\$1');

  // Remove trailing lone backslash that would crash LaTeX parser
  f = f.replace(/\\+$/, '');

  return f;
}

/**
 * Cleans plain text from random broken characters, orphan backslashes, and malformed symbols
 */
function sanitizeTextContent(text: string): string {
  if (!text) return '';

  return (
    text
      // Normalize CRLF to LF
      .replace(/\r\n/g, '\n')
      // Remove unprintable control characters except \n and \t
      .replace(/[\u0000-\u0008\u000B-\u000C\u000E-\u001F\u007F-\u009F]/g, '')
      // Fix triple or quadruple dollar signs down to standard $$
      .replace(/\${3,}/g, '$$')
      // Remove trailing lone backslashes at end of sentences
      .replace(/\\\s*$/gm, '')
  );
}

export const MathRenderer: React.FC<MathRendererProps> = React.memo(({
  content,
  className = '',
  isBubble = false,
}) => {
  const renderedContent = useMemo(() => {
    if (!content) return null;

    const sanitized = sanitizeTextContent(content);

    // 1. Separate code blocks and display math blocks first
    // Tokenize by ```...``` code blocks and $$...$$ or \[...\] display math
    const blockRegex = /(```[\s\S]*?```|\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\])/g;
    const blockTokens = sanitized.split(blockRegex);

    return blockTokens.map((blockToken, bIdx) => {
      if (!blockToken) return null;

      // Case A: Code Block ``` ... ```
      if (blockToken.startsWith('```') && blockToken.endsWith('```')) {
        const lines = blockToken.slice(3, -3).trim().split('\n');
        const lang = lines[0]?.trim();
        const code = lines.slice(lang && !lang.includes(' ') ? 1 : 0).join('\n');
        return (
          <pre
            key={`cb-${bIdx}`}
            className="my-3 p-3.5 rounded-2xl bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto border border-slate-800 dir-ltr text-left"
            dir="ltr"
            style={{ direction: 'ltr', unicodeBidi: 'isolate' }}
          >
            <code>{code}</code>
          </pre>
        );
      }

      // Case B: Display Math $$ ... $$ or \[ ... \]
      if (
        (blockToken.startsWith('$$') && blockToken.endsWith('$$') && blockToken.length >= 4) ||
        (blockToken.startsWith('\\[') && blockToken.endsWith('\\]') && blockToken.length >= 4)
      ) {
        const rawFormula = blockToken.startsWith('$$')
          ? blockToken.slice(2, -2).trim()
          : blockToken.slice(2, -2).trim();

        const formula = sanitizeFormula(rawFormula);

        try {
          const html = katex.renderToString(formula, {
            displayMode: true,
            throwOnError: false,
            strict: false,
            trust: false,
          });

          return (
            <div
              key={`dm-${bIdx}`}
              dir="ltr"
              style={{ direction: 'ltr', unicodeBidi: 'isolate' }}
              className={`math-container-display my-3 py-3 px-4 rounded-2xl border overflow-x-auto text-center shadow-xs math-rendered ${
                isBubble
                  ? 'bg-black/30 border-white/30 text-white'
                  : 'bg-slate-100 dark:bg-stone-800/90 border-slate-200 dark:border-stone-700 text-slate-900 dark:text-stone-100'
              }`}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        } catch {
          return (
            <div
              key={`dm-${bIdx}`}
              dir="ltr"
              style={{ direction: 'ltr', unicodeBidi: 'isolate' }}
              className="math-container-display my-2 p-2.5 bg-slate-100 dark:bg-stone-800 rounded-xl font-mono text-xs text-center overflow-x-auto"
            >
              {formula}
            </div>
          );
        }
      }

      // Case C: Regular text content containing lines, lists, headings, and INLINE math
      return <div key={`txt-${bIdx}`}>{renderTextBlocks(blockToken, isBubble)}</div>;
    });
  }, [content, isBubble]);

  return (
    <div
      className={`space-y-1.5 leading-relaxed ${
        isBubble ? 'text-white' : 'text-slate-900 dark:text-stone-100'
      } ${className}`}
    >
      {renderedContent}
    </div>
  );
});

/**
 * Renders a Markdown table block (header + separator + body rows) with full inline math support
 */
function renderMarkdownTable(tableLines: string[], keyPrefix: string, isBubble: boolean) {
  const parseCells = (row: string) =>
    row
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((c) => c.trim());

  const headers = parseCells(tableLines[0] || '');
  const bodyRows = tableLines.slice(2).map(parseCells);

  return (
    <div
      key={keyPrefix}
      className={`my-3 overflow-x-auto rounded-2xl border shadow-xs ${
        isBubble
          ? 'border-white/25 bg-black/25'
          : 'border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-900/90'
      }`}
    >
      <table className="w-full text-right border-collapse text-xs sm:text-sm">
        <thead>
          <tr
            className={
              isBubble
                ? 'bg-white/15 text-white'
                : 'bg-gradient-to-l from-teal-600/15 via-indigo-600/10 to-sky-600/15 dark:from-teal-900/50 dark:via-indigo-900/40 dark:to-sky-900/40 text-slate-900 dark:text-white'
            }
          >
            {headers.map((cell, cIdx) => (
              <th
                key={cIdx}
                className="px-3 py-2.5 font-extrabold border-b border-slate-200/90 dark:border-stone-700 whitespace-nowrap"
              >
                {renderLineWithInlineMath(cell, isBubble)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {bodyRows.map((row, rIdx) => (
            <tr
              key={rIdx}
              className={
                isBubble
                  ? rIdx % 2 === 0
                    ? 'bg-transparent'
                    : 'bg-white/5'
                  : rIdx % 2 === 0
                  ? 'bg-white dark:bg-stone-900/60'
                  : 'bg-slate-50/80 dark:bg-stone-800/40'
              }
            >
              {headers.map((_, cIdx) => (
                <td
                  key={cIdx}
                  className="px-3 py-2 border-b border-slate-100 dark:border-stone-800 align-top leading-relaxed"
                >
                  {renderLineWithInlineMath(row[cIdx] || '', isBubble)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Splits plain text block into lines and groups them into headings, tables, list items, colored semantic callouts, or paragraphs
 */
function renderTextBlocks(rawText: string, isBubble: boolean) {
  const lines = rawText.split('\n');
  const elements: React.ReactNode[] = [];

  for (let lIdx = 0; lIdx < lines.length; lIdx++) {
    const trimmed = lines[lIdx].trim();
    if (!trimmed) {
      elements.push(<div key={`sp-${lIdx}`} className="h-1.5" />);
      continue;
    }

    // Markdown Table detection: | ... | followed by | --- |
    if (
      trimmed.startsWith('|') &&
      trimmed.endsWith('|') &&
      lIdx + 1 < lines.length &&
      /^\|[\s:|\-]+\|$/.test(lines[lIdx + 1].trim())
    ) {
      const tableLines: string[] = [lines[lIdx], lines[lIdx + 1]];
      let j = lIdx + 2;
      while (j < lines.length && lines[j].trim().startsWith('|') && lines[j].trim().endsWith('|')) {
        tableLines.push(lines[j]);
        j++;
      }
      elements.push(renderMarkdownTable(tableLines, `tbl-${lIdx}`, isBubble));
      lIdx = j - 1;
      continue;
    }

    // Horizontal Rule: --- or ***
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      elements.push(
        <hr
          key={`hr-${lIdx}`}
          className={`my-3 border-t ${
            isBubble ? 'border-white/20' : 'border-slate-200/80 dark:border-stone-800'
          }`}
        />
      );
      continue;
    }

    // Header 1: # Title
    if (trimmed.startsWith('# ')) {
      elements.push(
        <h2
          key={`h1-${lIdx}`}
          className={`text-base sm:text-lg font-black mt-4 mb-2 px-3 py-2 rounded-xl border-r-4 ${
            isBubble
              ? 'text-white bg-white/15 border-emerald-300'
              : 'text-slate-900 dark:text-white bg-gradient-to-l from-teal-500/15 via-emerald-500/10 to-transparent border-teal-500'
          }`}
        >
          {renderLineWithInlineMath(trimmed.replace(/^#\s+/, ''), isBubble)}
        </h2>
      );
      continue;
    }

    // Header 2: ## Title
    if (trimmed.startsWith('## ')) {
      const headingText = trimmed.replace(/^##\s+/, '');
      const isIdeaHeader = /فكرة|أفكار|حيلة|أسرار/.test(headingText);
      const isDefHeader = /تعريف|مفهوم|مفاهيم|مصطلح/.test(headingText);
      const isFullHeader = /شامل|كلشي|الخلاصة|زبدة|خريطة/.test(headingText);
      const headerStyle = isBubble
        ? 'text-white border-white/25'
        : isIdeaHeader
        ? 'text-purple-800 dark:text-purple-300 border-purple-200 dark:border-purple-800/70 bg-purple-50/70 dark:bg-purple-950/30 border-r-4 border-r-purple-500'
        : isDefHeader
        ? 'text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800/70 bg-sky-50/70 dark:bg-sky-950/30 border-r-4 border-r-sky-500'
        : isFullHeader
        ? 'text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 border-r-4 border-r-emerald-500'
        : 'text-indigo-900 dark:text-indigo-200 border-indigo-200/80 dark:border-indigo-800/70 bg-indigo-50/50 dark:bg-indigo-950/25 border-r-4 border-r-indigo-500';

      elements.push(
        <h3
          key={`h2-${lIdx}`}
          className={`text-sm sm:text-base font-black mt-4 mb-2 px-3 py-1.5 rounded-xl border ${headerStyle}`}
        >
          {renderLineWithInlineMath(headingText, isBubble)}
        </h3>
      );
      continue;
    }

    // Header 3: ### Title
    if (trimmed.startsWith('### ')) {
      const subText = trimmed.replace(/^###\s+/, '');
      const subColor = isBubble
        ? 'text-emerald-100'
        : /⚠️|فخ|تنبيه|أخطاء|احذر/.test(subText)
        ? 'text-amber-700 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/60'
        : /💡|منهجية|سر|نصيحة|خطة/.test(subText)
        ? 'text-teal-800 dark:text-teal-300 bg-teal-50/70 dark:bg-teal-950/30 border-teal-200 dark:border-teal-800/60'
        : /💎|فكرة|أفكار|تمرين|حيلة/.test(subText)
        ? 'text-fuchsia-800 dark:text-fuchsia-300 bg-fuchsia-50/70 dark:bg-fuchsia-950/30 border-fuchsia-200 dark:border-fuchsia-800/60'
        : /📘|تعريف|مفهوم|مصطلح/.test(subText)
        ? 'text-sky-800 dark:text-sky-300 bg-sky-50/70 dark:bg-sky-950/30 border-sky-200 dark:border-sky-800/60'
        : 'text-teal-800 dark:text-teal-300 bg-slate-100/80 dark:bg-stone-800/70 border-slate-200 dark:border-stone-700';

      elements.push(
        <h4
          key={`h3-${lIdx}`}
          className={`text-xs sm:text-sm font-extrabold mt-3 mb-1.5 px-2.5 py-1 rounded-lg border inline-flex items-center gap-1.5 ${subColor}`}
        >
          {renderLineWithInlineMath(subText, isBubble)}
        </h4>
      );
      continue;
    }

    // Callout 1: Definitions (📘 تعريف / التعريف:)
    if (
      trimmed.startsWith('📘') ||
      /^\*{0,2}(?:التعريف|تعريف(?:\s+[^:]{1,25})?)\s*:/.test(trimmed)
    ) {
      elements.push(
        <div
          key={`def-${lIdx}`}
          className={`my-2 p-3 rounded-2xl border-r-4 border text-xs sm:text-sm font-medium leading-relaxed ${
            isBubble
              ? 'bg-sky-950/60 border-sky-400/50 text-sky-100'
              : 'bg-sky-50/90 dark:bg-sky-950/35 border-sky-200 dark:border-sky-800 border-r-sky-500 text-sky-950 dark:text-sky-100'
          }`}
        >
          {renderLineWithInlineMath(trimmed, isBubble)}
        </div>
      );
      continue;
    }

    // Callout 2: Unit Ideas & Tricks (💎 فكرة / أفكار الوحدة / حيلة)
    if (
      trimmed.startsWith('💎') ||
      /^\*{0,2}(?:فكرة\s+\d*|أفكار\s+الوحدة|حيلة\s+الامتحان|سر\s+الفكرة)\s*:/.test(trimmed)
    ) {
      elements.push(
        <div
          key={`idea-${lIdx}`}
          className={`my-2 p-3 rounded-2xl border-r-4 border text-xs sm:text-sm font-medium leading-relaxed ${
            isBubble
              ? 'bg-purple-950/60 border-purple-400/50 text-purple-100'
              : 'bg-purple-50/90 dark:bg-purple-950/35 border-purple-200 dark:border-purple-800 border-r-purple-500 text-purple-950 dark:text-purple-100'
          }`}
        >
          {renderLineWithInlineMath(trimmed, isBubble)}
        </div>
      );
      continue;
    }

    // Callout 3: Comprehensive All-in-One Summary (🧠 ملخص شامل / الخلاصة / زبدة الوحدة)
    if (
      trimmed.startsWith('🧠') ||
      /^\*{0,2}(?:الخلاصة\s+الذهبية|ملخص\s+شامل|زبدة\s+الوحدة|قاعدة\s+ذهبية)\s*:/.test(trimmed)
    ) {
      elements.push(
        <div
          key={`sum-${lIdx}`}
          className={`my-2 p-3 rounded-2xl border-r-4 border text-xs sm:text-sm font-medium leading-relaxed ${
            isBubble
              ? 'bg-emerald-950/60 border-emerald-400/50 text-emerald-100'
              : 'bg-emerald-50/90 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800 border-r-emerald-500 text-emerald-950 dark:text-emerald-100'
          }`}
        >
          {renderLineWithInlineMath(trimmed, isBubble)}
        </div>
      );
      continue;
    }

    // Callout 4: Formula / Law (📐 قانون / القاعدة:)
    if (
      trimmed.startsWith('📐') ||
      /^\*{0,2}(?:القانون(?:\s+الأساسي)?|قانون(?:\s+[^:]{1,20})?|القاعدة)\s*:/.test(trimmed)
    ) {
      elements.push(
        <div
          key={`law-${lIdx}`}
          className={`my-2 p-3 rounded-2xl border-r-4 border text-xs sm:text-sm font-medium leading-relaxed ${
            isBubble
              ? 'bg-indigo-950/60 border-indigo-400/50 text-indigo-100'
              : 'bg-indigo-50/90 dark:bg-indigo-950/35 border-indigo-200 dark:border-indigo-800 border-r-indigo-500 text-indigo-950 dark:text-indigo-100'
          }`}
        >
          {renderLineWithInlineMath(trimmed, isBubble)}
        </div>
      );
      continue;
    }

    // Callout 5: Warning or Pitfall
    if (trimmed.includes('⚠️') || trimmed.includes('فخ شائع') || trimmed.includes('تنبيه هام')) {
      elements.push(
        <div
          key={`warn-${lIdx}`}
          className={`my-2.5 p-3 rounded-2xl border-r-4 border text-xs sm:text-sm font-medium ${
            isBubble
              ? 'bg-amber-950/60 border-amber-400/50 text-amber-100'
              : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200/80 dark:border-amber-900 border-r-amber-500 text-amber-950 dark:text-amber-200'
          }`}
        >
          {renderLineWithInlineMath(trimmed, isBubble)}
        </div>
      );
      continue;
    }

    // Callout 6: Tip or Exam Secret
    if (trimmed.includes('💡') || trimmed.includes('سر اقتناص') || trimmed.includes('سلم التنقيط')) {
      elements.push(
        <div
          key={`tip-${lIdx}`}
          className={`my-2.5 p-3 rounded-2xl border-r-4 border text-xs sm:text-sm font-medium ${
            isBubble
              ? 'bg-black/30 border-white/30 text-white'
              : 'bg-teal-50 dark:bg-teal-950/40 border-teal-200/80 dark:border-teal-900 border-r-teal-500 text-teal-950 dark:text-teal-200'
          }`}
        >
          {renderLineWithInlineMath(trimmed, isBubble)}
        </div>
      );
      continue;
    }

    // Callout 7: Solved Example
    if (trimmed.startsWith('✅') || /^\*{0,2}مثال\s*(?:تطبيقي|محلول)?\s*:/.test(trimmed)) {
      elements.push(
        <div
          key={`ex-${lIdx}`}
          className={`my-2 p-3 rounded-2xl border text-xs sm:text-sm font-medium ${
            isBubble
              ? 'bg-cyan-950/50 border-cyan-400/40 text-cyan-100'
              : 'bg-cyan-50/80 dark:bg-cyan-950/30 border-cyan-200 dark:border-cyan-800 text-cyan-950 dark:text-cyan-100'
          }`}
        >
          {renderLineWithInlineMath(trimmed, isBubble)}
        </div>
      );
      continue;
    }

    // Bullet points: - item or * item
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      elements.push(
        <div key={`li-${lIdx}`} className="flex items-start gap-2 my-1 text-xs sm:text-sm leading-relaxed">
          <span
            className={`w-1.5 h-1.5 rounded-full mt-2 shrink-0 ${
              isBubble ? 'bg-white' : 'bg-teal-500'
            }`}
          />
          <span className="flex-1">
            {renderLineWithInlineMath(trimmed.replace(/^[-*]\s+/, ''), isBubble)}
          </span>
        </div>
      );
      continue;
    }

    // Numbered list: 1. item
    const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
    if (numMatch) {
      elements.push(
        <div key={`ol-${lIdx}`} className="flex items-start gap-2 my-1 text-xs sm:text-sm leading-relaxed">
          <span
            className={`inline-flex items-center justify-center w-5 h-5 rounded-lg font-bold text-[11px] shrink-0 mt-0.5 ${
              isBubble
                ? 'bg-white/20 text-white'
                : 'bg-teal-100 dark:bg-teal-950/80 text-teal-800 dark:text-teal-300'
            }`}
          >
            {numMatch[1]}
          </span>
          <span className="flex-1">{renderLineWithInlineMath(numMatch[2], isBubble)}</span>
        </div>
      );
      continue;
    }

    // Standard Paragraph
    elements.push(
      <div key={`p-${lIdx}`} className="my-1.5 text-xs sm:text-sm leading-relaxed">
        {renderLineWithInlineMath(trimmed, isBubble)}
      </div>
    );
  }

  return elements;
}

/**
 * Parses a single line of text and renders inline math ($...$ or \(...\)) seamlessly INLINE
 * wrapped with strict LTR isolation to prevent bidirectional text (RTL) interference.
 */
function renderLineWithInlineMath(text: string, isBubble: boolean): React.ReactNode {
  // Regex to detect inline math: $ ... $ or \( ... \)
  // Does not match $$ (already tokenized as block math)
  const inlineMathRegex = /(\$(?:\\.|[^$\\\n])+\$|\\\((?:\\.|[^\\\n])+\\\))/g;
  const parts = text.split(inlineMathRegex);

  return parts.map((part, pIdx) => {
    if (!part) return null;

    // Check if this part is inline math: $...$ or \(...\)
    const isDollarMath = part.startsWith('$') && part.endsWith('$') && part.length >= 2;
    const isParenMath = part.startsWith('\\(') && part.endsWith('\\)') && part.length >= 4;

    if (isDollarMath || isParenMath) {
      const rawFormula = isDollarMath ? part.slice(1, -1).trim() : part.slice(2, -2).trim();
      const formula = sanitizeFormula(rawFormula);

      try {
        const html = katex.renderToString(formula, {
          displayMode: false,
          throwOnError: false,
          strict: false,
          trust: false,
        });

        return (
          <span
            key={`im-${pIdx}`}
            dir="ltr"
            style={{ direction: 'ltr', unicodeBidi: 'isolate' }}
            className="math-container-inline inline-flex items-baseline px-1 font-serif text-[1.05em] align-middle select-all math-rendered"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      } catch {
        return (
          <span
            key={`im-${pIdx}`}
            dir="ltr"
            style={{ direction: 'ltr', unicodeBidi: 'isolate' }}
            className={`font-mono text-xs px-1.5 py-0.5 rounded inline-block ${
              isBubble ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-stone-800'
            }`}
          >
            {formula}
          </span>
        );
      }
    }

    // Otherwise format bold (**...**), italic (*...*), and inline code (`...`)
    return <span key={`txt-${pIdx}`}>{renderInlineFormatting(part, isBubble)}</span>;
  });
}

/**
 * Formats links [text](url), images ![alt](url), bold (**...**), italic (*...*), and code (`...`)
 */
function renderInlineFormatting(segment: string, isBubble: boolean): React.ReactNode {
  // Regex to split by markdown images, markdown links, bold, italic, code
  const tokenRegex = /(!\[.*?\]\(.*?\)|\[.*?\]\(.*?\)|\*\*.*?\*\*|\*.*?\*|`.*?`)/g;
  const parts = segment.split(tokenRegex);

  return parts.map((part, idx) => {
    // 1. Markdown image: ![alt](url)
    if (part.startsWith('![') && part.includes('](') && part.endsWith(')')) {
      const altMatch = part.match(/^!\[(.*?)\]\((.*?)\)$/);
      if (altMatch) {
        const alt = altMatch[1] || 'صورة توضيحية للدرس';
        const safeSrc = sanitizeSafeUrl(altMatch[2], { allowDataImage: true });
        if (!safeSrc) {
          return <span key={idx} className="text-xs text-slate-400">[{alt}]</span>;
        }
        return (
          <span key={idx} className="block my-2.5 max-w-full overflow-hidden rounded-2xl border border-teal-500/20 shadow-md">
            <img
              src={safeSrc}
              alt={alt}
              className="max-h-72 w-full object-contain bg-slate-900/50 rounded-2xl"
              loading="lazy"
            />
            {alt && (
              <span className="block text-center text-[11px] text-slate-400 py-1 bg-black/20">
                {alt}
              </span>
            )}
          </span>
        );
      }
    }

    // 2. Markdown link: [text](url)
    if (part.startsWith('[') && part.includes('](') && part.endsWith(')')) {
      const linkMatch = part.match(/^\[(.*?)\]\((.*?)\)$/);
      if (linkMatch) {
        const text = linkMatch[1];
        const safeUrl = sanitizeSafeUrl(linkMatch[2]);
        if (!safeUrl) {
          return <span key={idx}>{text}</span>;
        }
        const isYouTube = safeUrl.includes('youtube.com') || safeUrl.includes('youtu.be');

        if (isYouTube) {
          // Extract video ID if it's a direct video link
          const videoIdMatch = safeUrl.match(/(?:watch\?v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/);
          const videoId = videoIdMatch ? videoIdMatch[1] : null;

          return (
            <span key={idx} className="block my-2 p-2.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 shadow-xs">
              <span className="flex items-center justify-between gap-2 mb-1.5">
                <span className="flex items-center gap-1.5 text-xs font-bold text-rose-700 dark:text-rose-300">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
                  <span>🎬 {text || 'فيديو تعليمي مقترح على YouTube'}</span>
                </span>
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-xl text-[10px] font-bold bg-rose-600 hover:bg-rose-700 text-white transition cursor-pointer flex items-center gap-1 shrink-0"
                >
                  <span>مشاهدة على YouTube</span>
                  <span>↗</span>
                </a>
              </span>
              {videoId ? (
                <div className="aspect-video w-full rounded-xl overflow-hidden shadow-inner my-1.5">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${videoId}`}
                    title={text}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <span className="block text-[11px] text-rose-800/80 dark:text-rose-200/80">
                  انقر على الزر أعلاه لفتح قائمة فيديوهات وشروحات هذا الدرس مباشرة من نخبة أساتذة الجزائر.
                </span>
              )}
            </span>
          );
        }

        return (
          <a
            key={idx}
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1 font-bold underline underline-offset-2 px-1 rounded transition ${
              isBubble
                ? 'text-teal-100 hover:text-white bg-white/10'
                : 'text-teal-600 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300 bg-teal-50 dark:bg-teal-950/40'
            }`}
          >
            <span>{text}</span>
            <span className="text-[10px]">↗</span>
          </a>
        );
      }
    }

    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong
          key={idx}
          className={`font-extrabold ${
            isBubble ? 'text-white' : 'text-slate-900 dark:text-white'
          }`}
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em
          key={idx}
          className={`italic ${
            isBubble ? 'text-emerald-100' : 'text-teal-800 dark:text-teal-200'
          }`}
        >
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          dir="ltr"
          style={{ direction: 'ltr', unicodeBidi: 'isolate' }}
          className={`px-1.5 py-0.5 rounded-md font-mono text-[11px] inline-block ${
            isBubble
              ? 'bg-black/25 text-emerald-200'
              : 'bg-slate-100 dark:bg-stone-800 text-teal-700 dark:text-teal-300'
          }`}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}
