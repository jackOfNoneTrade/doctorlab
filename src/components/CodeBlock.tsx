import { useMemo, useState } from 'react';
import { Check, Copy, FileCode2 } from 'lucide-react';
import { formatInlineMath } from '../utils/quizLogic';

interface CodeBlockProps {
  code: string;
  language?: string;
  sourceFile?: string;
  compact?: boolean;
}

type TokenKind =
  | 'plain'
  | 'comment'
  | 'string'
  | 'keyword'
  | 'number'
  | 'function'
  | 'type'
  | 'operator'
  | 'punctuation';

interface CodeToken {
  kind: TokenKind;
  value: string;
}

const CSHARP_KEYWORDS = new Set([
  'abstract',
  'as',
  'async',
  'await',
  'base',
  'bool',
  'break',
  'byte',
  'case',
  'catch',
  'char',
  'checked',
  'class',
  'const',
  'continue',
  'decimal',
  'default',
  'delegate',
  'do',
  'double',
  'else',
  'enum',
  'event',
  'explicit',
  'extern',
  'false',
  'finally',
  'fixed',
  'float',
  'for',
  'foreach',
  'get',
  'goto',
  'if',
  'implicit',
  'in',
  'init',
  'int',
  'interface',
  'internal',
  'is',
  'lock',
  'long',
  'nameof',
  'namespace',
  'new',
  'null',
  'object',
  'operator',
  'out',
  'override',
  'params',
  'partial',
  'private',
  'protected',
  'public',
  'readonly',
  'record',
  'ref',
  'required',
  'return',
  'sbyte',
  'sealed',
  'set',
  'short',
  'sizeof',
  'stackalloc',
  'static',
  'string',
  'struct',
  'switch',
  'this',
  'throw',
  'true',
  'try',
  'typeof',
  'uint',
  'ulong',
  'unchecked',
  'unsafe',
  'ushort',
  'using',
  'value',
  'var',
  'virtual',
  'void',
  'volatile',
  'when',
  'where',
  'while',
  'yield',
]);

const TOKEN_COLOR: Record<TokenKind, string> = {
  plain: 'var(--text-primary)',
  comment: 'var(--code-comment)',
  string: 'var(--code-string)',
  keyword: 'var(--code-keyword)',
  number: 'var(--code-number)',
  function: 'var(--code-function)',
  type: 'var(--code-property)',
  operator: 'var(--code-operator)',
  punctuation: 'var(--code-punctuation)',
};

const CSHARP_REGEX =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|\$@"[^"]*(?:""[^"]*)*"|@"[^"]*(?:""[^"]*)*"|\$"(?:\\.|[^"\\\n])*"|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\b0[xX][0-9a-fA-F_]+\b|\b\d[\d_]*(?:\.[\d_]+)?[fFdDmMlLuU]*\b|\b[A-Za-z_][A-Za-z0-9_]*\b|=>|\?\?=|\?\?|\?\.|==|!=|<=|>=|\+\+|--|&&|\|\||[+\-*/%&|^!~<>=?:]|[{}()[\];,.])/g;

function tokenizeCSharpLine(line: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  let lastIndex = 0;
  CSHARP_REGEX.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = CSHARP_REGEX.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ kind: 'plain', value: line.slice(lastIndex, match.index) });
    }
    const text = match[0];
    let kind: TokenKind = 'plain';

    if (text.startsWith('//') || text.startsWith('/*')) {
      kind = 'comment';
    } else if (
      text.startsWith('"') ||
      text.startsWith('$"') ||
      text.startsWith('@"') ||
      text.startsWith('$@"') ||
      text.startsWith("'")
    ) {
      kind = 'string';
    } else if (/^\d/.test(text)) {
      kind = 'number';
    } else if (/^[A-Za-z_]/.test(text)) {
      if (CSHARP_KEYWORDS.has(text)) {
        kind = 'keyword';
      } else {
        const rest = line.slice(CSHARP_REGEX.lastIndex);
        if (/^\s*\(/.test(rest)) {
          kind = 'function';
        } else if (/^[A-Z]/.test(text)) {
          kind = 'type';
        } else {
          kind = 'plain';
        }
      }
    } else if (/^[{}()[\];,.]$/.test(text)) {
      kind = 'punctuation';
    } else {
      kind = 'operator';
    }

    tokens.push({ kind, value: text });
    lastIndex = CSHARP_REGEX.lastIndex;
  }

  if (lastIndex < line.length) {
    tokens.push({ kind: 'plain', value: line.slice(lastIndex) });
  }

  return tokens;
}

export function CodeBlock({
  code,
  language = 'C#',
  sourceFile,
  compact = false,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const lines = useMemo(() => {
    const normalized = code.replace(/\r\n/g, '\n').trimEnd();
    return normalized.split('\n').map((line) => tokenizeCSharpLine(line));
  }, [code]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  };

  return (
    <div
      className="border-2 border-[var(--border-strong)] bg-[var(--surface-code)] overflow-hidden"
      style={{ boxShadow: 'var(--shadow-pixel-sm)' }}
    >
      {/* Code Header Strip */}
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b border-[var(--border-subtle)] bg-[var(--surface-panel-alt)]">
        <div className="flex items-center gap-2 min-w-0">
          <FileCode2
            className="w-3.5 h-3.5 shrink-0 text-[var(--accent-primary)]"
            aria-hidden="true"
          />
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-accent)]">
            {language}
          </span>
          {sourceFile && (
            <span
              className="font-mono text-[11px] text-[var(--text-muted)] truncate"
              title={sourceFile}
            >
              · {sourceFile}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 px-2 py-0.5 border border-[var(--border-strong)] bg-[var(--surface-panel)] text-[11px] font-mono font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-hover)] shrink-0"
          aria-label="Sao chép đoạn code"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-[var(--accent-success)]" aria-hidden="true" />
              <span>Đã chép</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Syntax-Highlighted Lines */}
      <div
        className={`overflow-x-auto vp-scrollbar font-mono ${
          compact ? 'text-xs leading-relaxed py-2' : 'text-[13px] sm:text-sm leading-relaxed py-3'
        }`}
      >
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((tokens, lineIdx) => (
              <tr
                key={lineIdx}
                className="hover:bg-[var(--surface-hover)]/40"
              >
                <td
                  aria-hidden="true"
                  className="select-none text-right align-top pl-3 pr-3 text-[11px] text-[var(--text-faint)] border-r border-[var(--border-subtle)] w-10 tabular-nums"
                >
                  {lineIdx + 1}
                </td>
                <td className="pl-3.5 pr-4 whitespace-pre">
                  {tokens.length === 0 ? (
                    ' '
                  ) : (
                    tokens.map((tok, tIdx) => (
                      <span
                        key={tIdx}
                        style={{
                          color: TOKEN_COLOR[tok.kind],
                          fontWeight: tok.kind === 'keyword' ? 600 : undefined,
                          fontStyle: tok.kind === 'comment' ? 'italic' : undefined,
                        }}
                      >
                        {tok.value}
                      </span>
                    ))
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

type InlinePart =
  | { kind: 'text'; content: string }
  | { kind: 'code'; content: string }
  | { kind: 'math'; content: string }
  | { kind: 'bold'; content: string };

function tokenizeInline(input: string, allowBold: boolean): InlinePart[] {
  const regex = allowBold
    ? /(`[^`]+`|\*\*[^*]+\*\*|\$[^$\n]+\$)/g
    : /(`[^`]+`|\$[^$\n]+\$)/g;
  const result: InlinePart[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(input)) !== null) {
    if (m.index > last) {
      result.push({ kind: 'text', content: input.slice(last, m.index) });
    }
    const token = m[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      result.push({ kind: 'code', content: token.slice(1, -1) });
    } else if (allowBold && token.startsWith('**') && token.endsWith('**')) {
      result.push({ kind: 'bold', content: token.slice(2, -2) });
    } else if (token.startsWith('$') && token.endsWith('$')) {
      result.push({ kind: 'math', content: formatInlineMath(token.slice(1, -1)) });
    }
    last = regex.lastIndex;
  }
  if (last < input.length) {
    result.push({ kind: 'text', content: input.slice(last) });
  }
  return result;
}

/**
 * Renders prose text supporting inline `code` backticks, **bold** spans,
 * and lightweight `$...$` math spans (converted to clean Unicode inline code).
 */
export function FormattedText({ text }: { text: string }) {
  const parts = useMemo(() => tokenizeInline(text, true), [text]);

  const renderInlineParts = (items: InlinePart[], keyPrefix: string) =>
    items.map((p, idx) => {
      const key = `${keyPrefix}-${idx}`;
      if (p.kind === 'code' || p.kind === 'math') {
        return (
          <code
            key={key}
            className="font-mono text-[0.9em] px-1.5 py-0.5 mx-0.5 border border-[var(--border-subtle)] bg-[var(--surface-code)] text-[var(--text-accent)]"
          >
            {p.content}
          </code>
        );
      }
      if (p.kind === 'bold') {
        return (
          <strong key={key} className="font-bold text-[var(--text-primary)]">
            {renderInlineParts(tokenizeInline(p.content, false), key)}
          </strong>
        );
      }
      return <span key={key}>{p.content}</span>;
    });

  return <>{renderInlineParts(parts, 'ft')}</>;
}
