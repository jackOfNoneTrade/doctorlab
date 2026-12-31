import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileCode2,
  Flag,
  HelpCircle,
  MessageSquareText,
  XCircle,
} from 'lucide-react';
import type { QuizSession } from '../types/quiz';
import {
  formatCountdown,
  getOptionLabel,
  scoreQuestion,
} from '../utils/quizLogic';
import { CodeBlock, FormattedText } from './CodeBlock';

interface QuizViewProps {
  session: QuizSession;
  onToggleOption: (optionIndex: number) => void;
  onCheckCurrent: () => void;
  onToggleHint: () => void;
  onToggleFlag: () => void;
  onUpdateShortExplanation: (value: string) => void;
  onMove: (delta: number) => void;
  onJumpTo: (index: number) => void;
  onRequestFinish: () => void;
  onAutoSubmitTimeout: () => void;
}

export function QuizView({
  session,
  onToggleOption,
  onCheckCurrent,
  onToggleHint,
  onToggleFlag,
  onUpdateShortExplanation,
  onMove,
  onJumpTo,
  onRequestFinish,
  onAutoSubmitTimeout,
}: QuizViewProps) {
  const currentQ = session.questions[session.currentIndex];
  const total = session.questions.length;
  const isFirst = session.currentIndex === 0;
  const isLast = session.currentIndex === total - 1;
  const answeredCount = session.questions.filter(
    (q) => q.selected.length > 0,
  ).length;
  const flaggedCount = session.questions.filter((q) => q.flagged).length;
  const progressPercent = Math.round(((session.currentIndex + 1) / total) * 100);
  const isStudyChecked = session.mode === 'study' && currentQ.checked;
  const currentScoreDetail = isStudyChecked
    ? scoreQuestion(currentQ, session.scoringPolicy)
    : null;

  // Live Exam Countdown Timer
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(
    session.timeLimitSeconds,
  );
  const [onlyFlaggedInMap, setOnlyFlaggedInMap] = useState(false);
  const autoSubmittedRef = useRef(false);

  useEffect(() => {
    setRemainingSeconds(session.timeLimitSeconds);
    autoSubmittedRef.current = false;
  }, [session.startedAt, session.timeLimitSeconds]);

  useEffect(() => {
    if (session.mode !== 'exam' || session.timeLimitSeconds === null) return;
    const interval = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - session.startedAt) / 1000);
      const left = Math.max(0, session.timeLimitSeconds! - elapsed);
      setRemainingSeconds(left);
      if (left <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        window.clearInterval(interval);
        onAutoSubmitTimeout();
      }
    }, 500);
    return () => window.clearInterval(interval);
  }, [
    onAutoSubmitTimeout,
    session.mode,
    session.startedAt,
    session.timeLimitSeconds,
  ]);

  // Keyboard shortcuts: 1-6 / A-F select, Enter check/next, H hint, F flag, Left/Right nav
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.querySelector('[role="dialog"]')) return;

      if (e.key === 'ArrowLeft' && !isFirst) {
        e.preventDefault();
        onMove(-1);
        return;
      }
      if (e.key === 'ArrowRight' && !isLast) {
        e.preventDefault();
        onMove(1);
        return;
      }

      const upper = e.key.toUpperCase();

      // Check Flag [F] & Hint [H] FIRST so [F] is never swallowed by A–F option range!
      if (upper === 'F') {
        e.preventDefault();
        onToggleFlag();
        return;
      }
      if (upper === 'H' && session.mode === 'study' && currentQ.hint) {
        e.preventDefault();
        onToggleHint();
        return;
      }

      // Option selection via 1..6 (works for both Part I A–D and Part II A–F)
      if (/^[1-6]$/.test(upper)) {
        const idx = Number(upper) - 1;
        if (idx < currentQ.options.length) {
          e.preventDefault();
          onToggleOption(idx);
        }
        return;
      }
      // Option selection via A..D on 4-option questions (zero conflict with F)
      if (/^[A-D]$/.test(upper) && currentQ.options.length <= 4) {
        const idx = upper.charCodeAt(0) - 65;
        if (idx < currentQ.options.length) {
          e.preventDefault();
          onToggleOption(idx);
        }
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        if (session.mode === 'study' && !currentQ.checked) {
          if (currentQ.selected.length > 0) onCheckCurrent();
        } else if (!isLast) {
          onMove(1);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    currentQ.checked,
    currentQ.hint,
    currentQ.options.length,
    currentQ.selected.length,
    isFirst,
    isLast,
    onCheckCurrent,
    onMove,
    onToggleFlag,
    onToggleHint,
    onToggleOption,
    session.mode,
  ]);

  const isLowTime = remainingSeconds !== null && remainingSeconds <= 5 * 60;

  // Partition question indices into Part I and Part II for the Question Map
  const part1Indices: number[] = [];
  const part2Indices: number[] = [];
  session.questions.forEach((q, idx) => {
    if (q.part === 2) part2Indices.push(idx);
    else part1Indices.push(idx);
  });
  const hasBothParts = part1Indices.length > 0 && part2Indices.length > 0;

  const renderMapButton = (idx: number) => {
    const q = session.questions[idx];
    const isCurrent = idx === session.currentIndex;
    const isAnswered = q.selected.length > 0;

    let bg = 'var(--surface-card)';
    let fg = 'var(--text-primary)';
    let border = 'var(--border-subtle)';
    let stateText = 'chưa trả lời';

    if (session.mode === 'study' && q.checked) {
      const detail = scoreQuestion(q, session.scoringPolicy);
      if (detail.status === 'correct') {
        bg = 'var(--accent-success)';
        fg = 'var(--accent-success-fg)';
        border = 'var(--border-strong)';
        stateText = 'đúng';
      } else if (detail.status === 'partial') {
        bg = 'var(--accent-amber)';
        fg = 'var(--accent-amber-fg)';
        border = 'var(--border-strong)';
        stateText = 'đúng một phần';
      } else {
        bg = 'var(--accent-danger)';
        fg = 'var(--accent-danger-fg)';
        border = 'var(--border-strong)';
        stateText = 'sai';
      }
    } else if (isAnswered) {
      bg = 'var(--callout-note-bg)';
      fg = 'var(--text-accent)';
      border = 'var(--callout-note-border)';
      stateText = 'đã chọn';
    }

    return (
      <button
        key={idx}
        type="button"
        onClick={() => onJumpTo(idx)}
        aria-label={`Câu ${idx + 1} (${stateText}${q.flagged ? ', đã đặt cờ' : ''})`}
        aria-current={isCurrent ? 'step' : undefined}
        className="relative h-9 border-2 font-mono text-xs font-bold tabular-nums flex items-center justify-center"
        style={{
          backgroundColor: bg,
          color: fg,
          borderColor: isCurrent
            ? 'var(--border-strong)'
            : q.flagged
              ? 'var(--accent-amber)'
              : border,
          outline: isCurrent ? '2px solid var(--accent-primary)' : undefined,
          outlineOffset: isCurrent ? '1px' : undefined,
        }}
      >
        {idx + 1}
        {q.flagged && (
          <span
            aria-hidden="true"
            title="Đã đặt cờ"
            className="absolute -top-1 -right-1 w-3.5 h-3.5 flex items-center justify-center border border-[var(--border-strong)]"
            style={{
              backgroundColor: 'var(--accent-amber)',
              color: 'var(--accent-amber-fg)',
            }}
          >
            <Flag className="w-2 h-2" fill="currentColor" />
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="space-y-4">
      {/* Session Header Strip */}
      <div className="vp-panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-heading text-lg sm:text-xl font-extrabold text-[var(--text-primary)] truncate">
            {session.deckTitle}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[var(--text-muted)] tabular-nums">
            <span className="font-bold text-[var(--text-accent)]">
              {session.mode === 'study'
                ? 'Chế độ Ôn tập'
                : 'Chế độ Thi thử'}
            </span>
            <span>·</span>
            <span>
              Phần II:{' '}
              {session.scoringPolicy === 'strict'
                ? 'Nghiêm ngặt 100%'
                : 'Điểm bộ phận'}
            </span>
            <span>·</span>
            <span>
              Đã chọn {answeredCount}/{total}
            </span>
            {flaggedCount > 0 && (
              <>
                <span>·</span>
                <span className="text-[var(--callout-warning-border)] font-bold">
                  Đặt cờ: {flaggedCount}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Countdown Clock */}
        {remainingSeconds !== null && (
          <div
            role="timer"
            aria-live="off"
            className={`flex items-center gap-2 px-3.5 py-2 border-2 font-mono text-base font-extrabold tabular-nums ${
              isLowTime ? 'vp-timer-urgent' : ''
            }`}
            style={{
              backgroundColor: isLowTime
                ? 'var(--callout-danger-bg)'
                : 'var(--statusbar-bg)',
              color: isLowTime
                ? 'var(--accent-danger)'
                : 'var(--statusbar-accent)',
              borderColor: isLowTime
                ? 'var(--accent-danger)'
                : 'var(--border-strong)',
            }}
          >
            <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{formatCountdown(remainingSeconds)}</span>
            {isLowTime && (
              <span className="text-[11px] uppercase">Sắp hết giờ</span>
            )}
          </div>
        )}
      </div>

      {/* Main 2-Zone Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_292px] gap-5 items-start">
        {/* Left Zone: Active Question */}
        <section
          aria-label="Nội dung câu hỏi"
          className="vp-card p-5 sm:p-7 space-y-5"
        >
          {/* Top Metadata Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="vp-badge font-mono bg-[var(--statusbar-bg)] text-[var(--statusbar-fg)]">
                Câu {session.currentIndex + 1} / {total}
                {currentQ.id && !currentQ.id.includes('::')
                  ? ` · ${currentQ.id}`
                  : ''}
              </span>

              <span
                className="vp-badge font-mono"
                style={
                  currentQ.isMultiple
                    ? {
                        backgroundColor: 'var(--callout-warning-bg)',
                        borderColor: 'var(--callout-warning-border)',
                        color: 'var(--text-primary)',
                      }
                    : {
                        backgroundColor: 'var(--callout-note-bg)',
                        borderColor: 'var(--callout-note-border)',
                        color: 'var(--text-primary)',
                      }
                }
              >
                {currentQ.isMultiple
                  ? 'Phần II · Chọn nhiều đáp án (A–F)'
                  : 'Phần I · Chọn 1 đáp án (A–D)'}
              </span>

              {currentQ.category && (
                <span className="vp-badge">{currentQ.category}</span>
              )}

              {currentQ.flagged && (
                <span
                  className="vp-badge font-mono font-bold inline-flex items-center gap-1"
                  style={{
                    backgroundColor: 'var(--accent-amber)',
                    color: 'var(--accent-amber-fg)',
                    borderColor: 'var(--border-strong)',
                  }}
                >
                  <Flag className="w-3 h-3" fill="currentColor" aria-hidden="true" />
                  <span>ĐÃ ĐẶT CỜ</span>
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleFlag}
              aria-pressed={currentQ.flagged}
              title="Đánh dấu phân vân [F]"
              className={`vp-btn h-8 px-2.5 text-xs ${
                currentQ.flagged ? '' : 'vp-btn-secondary'
              }`}
              style={
                currentQ.flagged
                  ? {
                      backgroundColor: 'var(--accent-amber)',
                      color: 'var(--accent-amber-fg)',
                      borderColor: 'var(--border-strong)',
                    }
                  : undefined
              }
            >
              <Flag
                className="w-3.5 h-3.5"
                fill={currentQ.flagged ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
              <span>{currentQ.flagged ? 'Bỏ cờ [F]' : 'Đặt cờ [F]'}</span>
            </button>
          </div>

          {/* Slim Retro Progress Bar */}
          <div
            className="h-2.5 w-full border border-[var(--border-strong)] bg-[var(--surface-panel-alt)] overflow-hidden"
            role="progressbar"
            aria-valuenow={session.currentIndex + 1}
            aria-valuemin={1}
            aria-valuemax={total}
          >
            <div
              className="h-full bg-[var(--accent-cta)]"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Optional Short Title + Stem */}
          <div className="space-y-3">
            {currentQ.title && (
              <div className="text-xs font-mono font-bold uppercase tracking-wide text-[var(--text-accent)]">
                {currentQ.title}
              </div>
            )}
            <h2 className="font-heading text-base sm:text-lg font-bold text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">
              <FormattedText text={currentQ.question} />
            </h2>
          </div>

          {/* Dedicated C# Syntax Highlighted Code Block */}
          {currentQ.code && (
            <CodeBlock
              code={currentQ.code}
              language="C#"
              sourceFile={currentQ.sourceFile}
            />
          )}

          {/* Anti-Spoiler L1-L2 Hint (Study Mode only) */}
          {session.mode === 'study' && currentQ.hint && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={onToggleHint}
                className="vp-btn vp-btn-secondary h-8 px-3 text-xs"
              >
                {currentQ.hintRevealed ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Ẩn Gợi ý L1–L2 [H]</span>
                  </>
                ) : (
                  <>
                    <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Mở Gợi ý L1–L2 (không lộ đáp án) [H]</span>
                  </>
                )}
              </button>

              {currentQ.hintRevealed && (
                <div className="vp-callout vp-callout-tip text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
                  <div className="font-mono text-[11px] font-bold uppercase text-[var(--callout-tip-border)] mb-1">
                    Gợi ý tư duy (L1–L2)
                  </div>
                  <FormattedText text={currentQ.hint} />
                </div>
              )}
            </div>
          )}

          {/* Answer Options */}
          <div
            className="space-y-2.5"
            role={currentQ.isMultiple ? 'group' : 'radiogroup'}
            aria-label="Danh sách đáp án"
          >
            {currentQ.options.map((opt, idx) => {
              const isSelected = currentQ.selected.includes(idx);
              const label = getOptionLabel(idx);

              let bg = 'var(--surface-panel)';
              let borderColor = 'var(--border-subtle)';
              let borderStyle: 'solid' | 'dashed' = 'solid';
              let markerBg = 'var(--surface-card)';
              let markerFg = 'var(--text-secondary)';
              let statusLabel: string | null = null;
              let statusColor = 'var(--text-muted)';

              if (isStudyChecked) {
                if (opt.isCorrect && isSelected) {
                  bg = 'var(--callout-success-bg)';
                  borderColor = 'var(--callout-success-border)';
                  markerBg = 'var(--accent-success)';
                  markerFg = 'var(--accent-success-fg)';
                  statusLabel = 'Đúng';
                  statusColor = 'var(--callout-success-border)';
                } else if (!opt.isCorrect && isSelected) {
                  bg = 'var(--callout-danger-bg)';
                  borderColor = 'var(--callout-danger-border)';
                  markerBg = 'var(--accent-danger)';
                  markerFg = 'var(--accent-danger-fg)';
                  statusLabel = 'Chọn sai';
                  statusColor = 'var(--callout-danger-border)';
                } else if (opt.isCorrect && !isSelected) {
                  bg = 'var(--callout-success-bg)';
                  borderColor = 'var(--callout-success-border)';
                  borderStyle = 'dashed';
                  markerBg = 'var(--surface-card)';
                  markerFg = 'var(--callout-success-border)';
                  statusLabel = 'Thiếu ý đúng';
                  statusColor = 'var(--callout-success-border)';
                } else {
                  bg = 'var(--surface-card)';
                  borderColor = 'var(--border-subtle)';
                }
              } else if (isSelected) {
                bg = 'var(--callout-note-bg)';
                borderColor = 'var(--accent-cta)';
                markerBg = 'var(--accent-cta)';
                markerFg = 'var(--accent-cta-fg)';
              }

              return (
                <button
                  key={`${session.currentIndex}-${idx}`}
                  type="button"
                  role={currentQ.isMultiple ? 'checkbox' : 'radio'}
                  aria-checked={isSelected}
                  disabled={isStudyChecked}
                  onClick={() => onToggleOption(idx)}
                  className="w-full text-left flex items-start gap-3 p-3.5 border-2 disabled:cursor-default hover:bg-[var(--surface-hover)]"
                  style={{
                    backgroundColor: bg,
                    borderColor,
                    borderStyle,
                  }}
                >
                  <span
                    className="w-7 h-7 min-w-7 flex items-center justify-center font-mono text-xs font-extrabold border-2 shrink-0"
                    style={{
                      backgroundColor: markerBg,
                      color: markerFg,
                      borderColor: 'var(--border-strong)',
                    }}
                    aria-hidden="true"
                  >
                    {label}
                  </span>

                  <span className="flex-1 text-sm sm:text-[15px] leading-relaxed text-[var(--text-primary)] pt-0.5">
                    <FormattedText text={opt.text} />
                  </span>

                  {statusLabel && (
                    <span
                      className="font-mono text-[11px] font-bold uppercase whitespace-nowrap pt-1 shrink-0"
                      style={{ color: statusColor }}
                    >
                      {statusLabel}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Short Explanation Draft Input (1-2 sentences for 31/12 MI4090 exam) */}
          <div className="border-2 border-[var(--border-subtle)] bg-[var(--surface-panel-alt)] p-3.5 space-y-2">
            <label
              htmlFor={`short-exp-${session.currentIndex}`}
              className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--text-secondary)]"
            >
              <span className="inline-flex items-center gap-1.5">
                <MessageSquareText className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                Nháp giải thích ngắn (1–2 câu — tùy chọn)
              </span>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                Đối chiếu đáp án mẫu sau khi chấm
              </span>
            </label>
            <textarea
              id={`short-exp-${session.currentIndex}`}
              rows={2}
              value={currentQ.userShortExplanation}
              onChange={(e) => onUpdateShortExplanation(e.target.value)}
              placeholder="VD: GridCoord là struct (value type) nên truyền tham trị không đổi bản gốc..."
              className="vp-input w-full p-2.5 text-xs sm:text-sm leading-relaxed resize-y"
            />
          </div>

          {/* Study Mode Checked Feedback + Model Short Explanation Comparison + Detailed Explanation */}
          {isStudyChecked && currentScoreDetail && (
            <div className="space-y-3">
              <div
                role="status"
                className={`vp-callout ${
                  currentScoreDetail.status === 'correct'
                    ? 'vp-callout-success'
                    : currentScoreDetail.status === 'partial'
                      ? 'vp-callout-warning'
                      : 'vp-callout-danger'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-heading font-bold text-sm">
                  <span className="inline-flex items-center gap-2">
                    {currentScoreDetail.status === 'correct' ? (
                      <>
                        <CheckCircle2
                          className="w-4 h-4 text-[var(--callout-success-border)]"
                          aria-hidden="true"
                        />
                        <span>Chính xác hoàn toàn!</span>
                      </>
                    ) : currentScoreDetail.status === 'partial' ? (
                      <>
                        <Eye
                          className="w-4 h-4 text-[var(--callout-warning-border)]"
                          aria-hidden="true"
                        />
                        <span>
                          Đúng một phần ({Math.round(currentScoreDetail.score * 100)}% điểm)
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle
                          className="w-4 h-4 text-[var(--callout-danger-border)]"
                          aria-hidden="true"
                        />
                        <span>Chưa chính xác!</span>
                      </>
                    )}
                  </span>
                </div>

                {/* Model Short Explanation vs User Draft Comparison */}
                {currentQ.shortExplanation && (
                  <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3">
                      <div className="font-mono text-[11px] font-bold uppercase text-[var(--text-muted)] mb-1">
                        Phần bạn nháp
                      </div>
                      <p className="text-xs sm:text-sm text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed">
                        {currentQ.userShortExplanation.trim() ||
                          '(Bạn chưa nhập giải thích ngắn cho câu này)'}
                      </p>
                    </div>

                    <div className="vp-callout vp-callout-example p-3">
                      <div className="font-mono text-[11px] font-bold uppercase text-[var(--callout-example-border)] mb-1">
                        Giải thích ngắn mẫu (1–2 câu chuẩn chấm điểm)
                      </div>
                      <p className="text-xs sm:text-sm text-[var(--text-primary)] whitespace-pre-wrap leading-relaxed">
                        <FormattedText text={currentQ.shortExplanation} />
                      </p>
                    </div>
                  </div>
                )}

                {/* Collapsible Detailed Explanation + EscapeRoom sourceFile */}
                <details
                  className="mt-3 border border-[var(--border-subtle)] bg-[var(--surface-panel)]"
                  open={!currentQ.shortExplanation}
                >
                  <summary className="cursor-pointer select-none px-3 py-2 text-xs font-mono font-bold text-[var(--text-accent)] flex items-center justify-between gap-2">
                    <span>Giải thích chi tiết</span>
                    {currentQ.sourceFile && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] truncate max-w-[55%]">
                        <FileCode2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                        {currentQ.sourceFile}
                      </span>
                    )}
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-xs sm:text-sm text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed border-t border-[var(--border-subtle)]">
                    <FormattedText
                      text={
                        currentQ.detailedExplanation ||
                        currentQ.explanation ||
                        'Hãy đối chiếu các đáp án được đánh dấu đúng ở phía trên.'
                      }
                    />
                  </div>
                </details>
              </div>
            </div>
          )}

          {/* Navigation Footer */}
          <div className="pt-4 border-t-2 border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={isFirst}
              onClick={() => onMove(-1)}
              className="vp-btn vp-btn-secondary h-10 px-4 text-xs sm:text-sm"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Câu trước</span>
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              {session.mode === 'study' && !currentQ.checked && (
                <button
                  type="button"
                  disabled={currentQ.selected.length === 0}
                  onClick={onCheckCurrent}
                  className="vp-btn vp-btn-lime h-10 px-4 text-xs sm:text-sm"
                >
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Kiểm tra [Enter]</span>
                </button>
              )}

              {!isLast ? (
                <button
                  type="button"
                  onClick={() => onMove(1)}
                  className="vp-btn vp-btn-primary h-10 px-5 text-xs sm:text-sm"
                >
                  <span>Câu tiếp</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onRequestFinish}
                  className="vp-btn vp-btn-lime h-10 px-5 text-xs sm:text-sm"
                >
                  <Flag className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Nộp bài &amp; Chấm điểm</span>
                </button>
              )}
            </div>
          </div>

          {/* Shortcut Legend */}
          <div className="text-[11px] font-mono text-[var(--text-faint)] flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>Phím tắt:</span>
            <span>[1–6{currentQ.options.length <= 4 ? ' / A–D' : ''}] Chọn ý</span>
            <span>[F] Đặt / bỏ cờ</span>
            <span>[Enter] Kiểm tra / Tiếp</span>
            <span>[← / →] Chuyển câu</span>
            {session.mode === 'study' && <span>[H] Gợi ý</span>}
          </div>
        </section>

        {/* Right Zone: Question Map Sidebar */}
        <aside
          aria-label="Lưới điều hướng câu hỏi"
          className="vp-card p-4 lg:sticky lg:top-20 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
            <h2 className="font-heading text-sm font-extrabold text-[var(--text-primary)]">
              Lưới câu hỏi
            </h2>
            <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
              {answeredCount}/{total}
            </span>
          </div>

          {flaggedCount > 0 && (
            <button
              type="button"
              onClick={() => setOnlyFlaggedInMap((v) => !v)}
              className={`vp-btn w-full h-8 text-xs ${
                onlyFlaggedInMap ? 'vp-btn-lime' : 'vp-btn-secondary'
              }`}
            >
              <Flag className="w-3.5 h-3.5" fill="currentColor" aria-hidden="true" />
              <span>
                {onlyFlaggedInMap
                  ? `Đang lọc câu đặt cờ (${flaggedCount})`
                  : `Chỉ xem câu đặt cờ (${flaggedCount})`}
              </span>
            </button>
          )}

          {onlyFlaggedInMap && flaggedCount > 0 ? (
            <div className="grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-5 gap-1.5">
              {session.questions
                .map((_, idx) => idx)
                .filter((idx) => session.questions[idx].flagged)
                .map(renderMapButton)}
            </div>
          ) : hasBothParts ? (
            <div className="space-y-3.5">
              <div className="space-y-1.5">
                <div className="font-mono text-[11px] font-bold uppercase text-[var(--text-accent)]">
                  Phần I — Chọn 1 (A–D) · {part1Indices.length} câu
                </div>
                <div className="grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-5 gap-1.5">
                  {part1Indices.map(renderMapButton)}
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
                <div className="font-mono text-[11px] font-bold uppercase text-[var(--callout-warning-border)]">
                  Phần II — Chọn nhiều (A–F) · {part2Indices.length} câu
                </div>
                <div className="grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-5 gap-1.5">
                  {part2Indices.map(renderMapButton)}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-5 gap-1.5">
              {session.questions.map((_, idx) => renderMapButton(idx))}
            </div>
          )}

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
            <span className="inline-flex items-center gap-1">
              <span
                className="w-2.5 h-2.5 border"
                style={{
                  backgroundColor: 'var(--callout-note-bg)',
                  borderColor: 'var(--callout-note-border)',
                }}
              />
              Đã chọn
            </span>
            <span className="inline-flex items-center gap-1">
              <span
                className="w-2.5 h-2.5"
                style={{ backgroundColor: 'var(--accent-amber)' }}
              />
              Đặt cờ
            </span>
          </div>

          <div className="pt-2 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onRequestFinish}
              className="vp-btn vp-btn-primary w-full h-10 text-xs sm:text-sm"
            >
              <Flag className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Kết thúc &amp; Xem điểm</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
