import { useState } from 'react';
import {
  BookOpen,
  Bookmark,
  CheckCircle2,
  Clock,
  FileCode2,
  RefreshCw,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { QuizResultSummary, QuizSession } from '../types/quiz';
import {
  formatCountdown,
  getOptionLabel,
  scoreQuestion,
} from '../utils/quizLogic';
import { CodeBlock, FormattedText } from './CodeBlock';
import { HarmonicSimulator } from './HarmonicSimulator';

interface ResultViewProps {
  session: QuizSession;
  summary: QuizResultSummary;
  onRetryWrong: () => void;
  onRetryFull: () => void;
  onBackToLibrary: () => void;
}

export function ResultView({
  session,
  summary,
  onRetryWrong,
  onRetryFull,
  onBackToLibrary,
}: ResultViewProps) {
  const [filter, setFilter] = useState<'all' | 'wrong' | 'flagged'>('all');

  const flaggedTotal = session.questions.filter((q) => q.flagged).length;

  const reviewItems = session.questions
    .map((q, idx) => ({
      q,
      idx,
      detail: scoreQuestion(q, session.scoringPolicy),
    }))
    .filter((item) => {
      if (filter === 'wrong') return item.detail.status !== 'correct';
      if (filter === 'flagged') return item.q.flagged;
      return true;
    });

  const nonPerfectCount = summary.total - summary.correctCount;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Score Summary Banner */}
      <section className="vp-window p-6 sm:p-8 text-center space-y-4">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="vp-badge font-mono">
            {session.mode === 'exam' ? 'Thi thử (Exam)' : 'Ôn tập (Study)'}
          </span>
          <span className="vp-badge font-mono">
            Phần II:{' '}
            {session.scoringPolicy === 'strict'
              ? 'Nghiêm ngặt 100%'
              : 'Tính điểm bộ phận'}
          </span>
          <span className="vp-badge font-mono inline-flex items-center gap-1 tabular-nums">
            <Clock className="w-3 h-3" aria-hidden="true" />
            Thời gian: {formatCountdown(summary.elapsedSeconds)}
          </span>
        </div>

        <p className="font-heading text-sm sm:text-base font-bold text-[var(--text-secondary)]">
          {session.deckTitle}
        </p>

        <div className="font-mono text-5xl sm:text-6xl font-extrabold tracking-tight text-[var(--text-accent)] tabular-nums">
          {summary.score10Exact.toFixed(2)}
          <span className="text-2xl sm:text-3xl font-bold text-[var(--text-muted)]">
            {' '}
            / 10
          </span>
        </div>

        <p className="text-sm sm:text-base font-bold text-[var(--text-primary)] tabular-nums">
          Đúng trọn vẹn {summary.correctCount}/{summary.total} câu
          {summary.partialCount > 0 && ` · Đúng 1 phần: ${summary.partialCount}`}
          {' '}({summary.percentage}%)
        </p>

        {/* Part I & Part II Split Breakdown */}
        {(summary.byPart.part1.total > 0 || summary.byPart.part2.total > 0) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl mx-auto pt-1">
            {summary.byPart.part1.total > 0 && (
              <div className="border-2 border-[var(--border-strong)] bg-[var(--surface-card)] p-3 text-left">
                <div className="font-mono text-[11px] font-bold uppercase text-[var(--text-accent)]">
                  Phần I (A–D · 1 đáp án)
                </div>
                <div className="mt-1 font-mono text-lg font-extrabold text-[var(--text-primary)] tabular-nums">
                  {summary.byPart.part1.correct}/{summary.byPart.part1.total} câu
                </div>
              </div>
            )}
            {summary.byPart.part2.total > 0 && (
              <div className="border-2 border-[var(--border-strong)] bg-[var(--surface-card)] p-3 text-left">
                <div className="font-mono text-[11px] font-bold uppercase text-[var(--callout-warning-border)]">
                  Phần II (A–F · nhiều đáp án)
                </div>
                <div className="mt-1 font-mono text-lg font-extrabold text-[var(--text-primary)] tabular-nums">
                  {summary.byPart.part2.correct}/{summary.byPart.part2.total} trọn vẹn
                  {summary.byPart.part2.partial > 0 && (
                    <span className="text-xs font-semibold text-[var(--text-muted)]">
                      {' '}
                      (+{summary.byPart.part2.partial} bộ phận)
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="pt-3 flex flex-wrap items-center justify-center gap-2.5">
          {nonPerfectCount > 0 && (
            <button
              type="button"
              onClick={onRetryWrong}
              className="vp-btn vp-btn-danger h-10 px-4 text-xs sm:text-sm"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Làm lại {nonPerfectCount} câu sai / thiếu ý</span>
            </button>
          )}

          <button
            type="button"
            onClick={onRetryFull}
            className={`vp-btn h-10 px-4 text-xs sm:text-sm ${
              nonPerfectCount > 0 ? 'vp-btn-secondary' : 'vp-btn-primary'
            }`}
          >
            <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Làm lại toàn bộ đề</span>
          </button>

          <button
            type="button"
            onClick={onBackToLibrary}
            className="vp-btn vp-btn-secondary h-10 px-4 text-xs sm:text-sm"
          >
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Về kho đề</span>
          </button>
        </div>
      </section>

      {/* Optional Harmonic Mean Simulator (auto-shown for subjects with harmonic grading like MI4090) */}
      {session.enableHarmonicCalc && (
        <HarmonicSimulator dtnScore={summary.score10Exact} />
      )}

      {/* Category Breakdown */}
      {summary.byCategory.length > 1 && (
        <section className="vp-card p-5 space-y-3">
          <h2 className="font-heading text-base font-extrabold text-[var(--text-primary)]">
            Phân tích theo chủ đề (Xếp từ yếu nhất đến mạnh nhất)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {summary.byCategory.map((cat) => {
              const pct = Math.round((cat.earned / cat.total) * 100);
              return (
                <div
                  key={cat.category}
                  className="border border-[var(--border-strong)] bg-[var(--surface-panel)] p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-bold">
                    <span className="text-[var(--text-primary)] truncate">
                      {cat.category}
                    </span>
                    <span className="font-mono text-[var(--text-accent)] tabular-nums shrink-0">
                      {cat.correct}/{cat.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full border border-[var(--border-strong)] bg-[var(--surface-card)]">
                    <div
                      className="h-full"
                      style={{
                        width: `${pct}%`,
                        backgroundColor:
                          pct >= 80
                            ? 'var(--accent-success)'
                            : pct >= 50
                              ? 'var(--accent-amber)'
                              : 'var(--accent-danger)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Detailed Review Filter & List */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-extrabold text-[var(--text-primary)]">
            Chi tiết bài làm &amp; So sánh giải thích ngắn
          </h2>

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Lọc câu hỏi đã làm"
          >
            <button
              type="button"
              onClick={() => setFilter('all')}
              aria-pressed={filter === 'all'}
              className={`vp-btn h-8 px-3 text-xs ${
                filter === 'all' ? 'vp-btn-primary' : 'vp-btn-secondary'
              }`}
            >
              Tất cả ({summary.total})
            </button>
            <button
              type="button"
              onClick={() => setFilter('wrong')}
              aria-pressed={filter === 'wrong'}
              className={`vp-btn h-8 px-3 text-xs ${
                filter === 'wrong' ? 'vp-btn-danger' : 'vp-btn-secondary'
              }`}
            >
              Sai / Thiếu ý ({nonPerfectCount})
            </button>
            {flaggedTotal > 0 && (
              <button
                type="button"
                onClick={() => setFilter('flagged')}
                aria-pressed={filter === 'flagged'}
                className={`vp-btn h-8 px-3 text-xs ${
                  filter === 'flagged' ? 'vp-btn-lime' : 'vp-btn-secondary'
                }`}
              >
                <Bookmark className="w-3 h-3" aria-hidden="true" />
                <span>Đặt cờ ({flaggedTotal})</span>
              </button>
            )}
          </div>
        </div>

        {reviewItems.length === 0 ? (
          <div className="vp-callout vp-callout-success p-6 text-center space-y-2">
            <CheckCircle2
              className="w-7 h-7 mx-auto text-[var(--callout-success-border)]"
              aria-hidden="true"
            />
            <p className="font-heading text-base font-bold">
              {filter === 'wrong'
                ? 'Xuất sắc! Không có câu nào sai.'
                : 'Không có câu hỏi nào trong bộ lọc này.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviewItems.map(({ q, idx, detail }) => {
              const isCorrect = detail.status === 'correct';
              const userAnswers =
                q.selected.length > 0
                  ? [...q.selected]
                      .sort((a, b) => a - b)
                      .map((i) => `${getOptionLabel(i)}. ${q.options[i].text}`)
                      .join('  |  ')
                  : '(Chưa trả lời)';

              const correctAnswers = q.options
                .map((opt, i) =>
                  opt.isCorrect ? `${getOptionLabel(i)}. ${opt.text}` : null,
                )
                .filter(Boolean)
                .join('  |  ');

              return (
                <article
                  key={idx}
                  className="vp-card p-5 space-y-3"
                  style={{
                    borderLeftWidth: '5px',
                    borderLeftColor: isCorrect
                      ? 'var(--callout-success-border)'
                      : detail.status === 'partial'
                        ? 'var(--callout-warning-border)'
                        : 'var(--callout-danger-border)',
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                        <span className="vp-badge">
                          Câu {idx + 1} · Phần {q.part}
                        </span>
                        {q.category && (
                          <span className="vp-badge">{q.category}</span>
                        )}
                        {q.flagged && (
                          <span className="vp-badge bg-[var(--mark-bg)] text-[var(--mark-fg)]">
                            Đã đặt cờ
                          </span>
                        )}
                      </div>
                      <h3 className="font-heading text-sm sm:text-base font-bold text-[var(--text-primary)] leading-snug">
                        <FormattedText text={q.question} />
                      </h3>
                    </div>

                    <span
                      className="inline-flex items-center gap-1 font-mono text-xs font-bold whitespace-nowrap shrink-0"
                      style={{
                        color: isCorrect
                          ? 'var(--callout-success-border)'
                          : detail.status === 'partial'
                            ? 'var(--callout-warning-border)'
                            : 'var(--callout-danger-border)',
                      }}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          <span>Đúng</span>
                        </>
                      ) : detail.status === 'partial' ? (
                        <span>+{Math.round(detail.score * 100)}%</span>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4" aria-hidden="true" />
                          <span>Sai</span>
                        </>
                      )}
                    </span>
                  </div>

                  {q.code && (
                    <details className="border border-[var(--border-subtle)] bg-[var(--surface-panel)]">
                      <summary className="cursor-pointer px-3 py-1.5 font-mono text-xs font-bold text-[var(--text-accent)]">
                        Xem đoạn code C# của câu {idx + 1}
                      </summary>
                      <div className="p-2">
                        <CodeBlock
                          code={q.code}
                          sourceFile={q.sourceFile}
                          compact
                        />
                      </div>
                    </details>
                  )}

                  <div className="text-xs sm:text-sm space-y-1.5">
                    <div>
                      <span className="font-semibold text-[var(--text-muted)]">
                        Bạn chọn:{' '}
                      </span>
                      <span
                        className="font-bold"
                        style={{
                          color: isCorrect
                            ? 'var(--callout-success-border)'
                            : 'var(--callout-danger-border)',
                        }}
                      >
                        <FormattedText text={userAnswers} />
                      </span>
                    </div>

                    {!isCorrect && (
                      <div>
                        <span className="font-semibold text-[var(--text-muted)]">
                          Đáp án đúng:{' '}
                        </span>
                        <span
                          className="font-bold"
                          style={{ color: 'var(--callout-success-border)' }}
                        >
                          <FormattedText text={correctAnswers} />
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Short Explanation Comparison */}
                  {(q.shortExplanation || q.userShortExplanation.trim()) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
                      <div className="border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-2.5">
                        <div className="font-mono text-[10px] font-bold uppercase text-[var(--text-muted)] mb-1">
                          Nháp giải thích ngắn của bạn
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] whitespace-pre-wrap">
                          {q.userShortExplanation.trim() || '(Chưa nhập)'}
                        </p>
                      </div>
                      {q.shortExplanation && (
                        <div className="vp-callout vp-callout-example p-2.5">
                          <div className="font-mono text-[10px] font-bold uppercase text-[var(--callout-example-border)] mb-1">
                            Giải thích ngắn mẫu (1–2 câu)
                          </div>
                          <p className="text-xs text-[var(--text-primary)] whitespace-pre-wrap leading-relaxed">
                            <FormattedText text={q.shortExplanation} />
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Detailed Explanation + Source File */}
                  {(q.detailedExplanation || q.explanation) && (
                    <details className="border border-[var(--border-subtle)] bg-[var(--surface-panel-alt)]">
                      <summary className="cursor-pointer px-3 py-1.5 font-mono text-xs font-bold text-[var(--text-accent)] flex items-center justify-between gap-2">
                        <span>Giải thích chi tiết</span>
                        {q.sourceFile && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] truncate">
                            <FileCode2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                            {q.sourceFile}
                          </span>
                        )}
                      </summary>
                      <div className="px-3 pb-3 pt-1 text-xs sm:text-sm text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed border-t border-[var(--border-subtle)]">
                        <FormattedText
                          text={q.detailedExplanation || q.explanation}
                        />
                      </div>
                    </details>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
