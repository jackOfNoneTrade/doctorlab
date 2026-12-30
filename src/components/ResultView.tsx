import { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  RotateCcw,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import type { QuizResultSummary, QuizSession } from '../types/quiz';
import { getOptionLabel, isQuestionCorrect } from '../utils/quizLogic';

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
  const [filter, setFilter] = useState<'all' | 'wrong'>('all');

  const reviewItems = session.questions
    .map((q, idx) => ({
      q,
      idx,
      isCorrect: isQuestionCorrect(q),
    }))
    .filter((item) => filter === 'all' || !item.isCorrect);

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Score Summary Banner */}
      <section className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <p className="text-sm font-medium text-slate-500">
          {session.deckTitle}
        </p>

        <div className="mt-3 text-5xl sm:text-6xl font-extrabold tracking-tight text-blue-600 tabular-nums">
          {summary.score10Formatted}
          <span className="text-2xl sm:text-3xl font-bold text-slate-400">
            {' '}
            / 10
          </span>
        </div>

        <p className="mt-3 text-base sm:text-lg font-semibold text-slate-900 tabular-nums">
          Đúng {summary.correctCount} / {summary.total} câu ({summary.percentage}%)
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {summary.wrongCount > 0 && (
            <button
              type="button"
              onClick={onRetryWrong}
              className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Làm lại {summary.wrongCount} câu sai</span>
            </button>
          )}

          <button
            type="button"
            onClick={onRetryFull}
            className={`inline-flex items-center gap-2 h-10 px-5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
              summary.wrongCount > 0
                ? 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Làm lại toàn bộ đề</span>
          </button>

          <button
            type="button"
            onClick={onBackToLibrary}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Về kho đề</span>
          </button>
        </div>
      </section>

      {/* Detailed Review Header & Filter */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">Chi tiết bài làm</h2>

          <div
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200"
            role="group"
            aria-label="Lọc câu hỏi đã làm"
          >
            <button
              type="button"
              onClick={() => setFilter('all')}
              aria-pressed={filter === 'all'}
              className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap tabular-nums ${
                filter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tất cả ({summary.total})
            </button>
            <button
              type="button"
              onClick={() => setFilter('wrong')}
              aria-pressed={filter === 'wrong'}
              className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap tabular-nums ${
                filter === 'wrong'
                  ? 'bg-white text-rose-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Chỉ xem câu sai ({summary.wrongCount})
            </button>
          </div>
        </div>

        {/* Review Items */}
        {reviewItems.length === 0 ? (
          <div className="bg-white border border-emerald-200 rounded-xl p-8 text-center">
            <CheckCircle2
              className="w-8 h-8 text-emerald-600 mx-auto"
              aria-hidden="true"
            />
            <p className="mt-2.5 text-base font-bold text-emerald-800">
              Xuất sắc! Không có câu nào sai.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {reviewItems.map(({ q, idx, isCorrect }) => {
              const userAnswers =
                q.selected.length > 0
                  ? [...q.selected]
                      .sort((a, b) => a - b)
                      .map((i) => `${getOptionLabel(i)}. ${q.options[i].text}`)
                      .join(' ; ')
                  : '(Chưa trả lời)';

              const correctAnswers = q.options
                .map((opt, i) =>
                  opt.isCorrect ? `${getOptionLabel(i)}. ${opt.text}` : null,
                )
                .filter(Boolean)
                .join(' ; ');

              return (
                <article
                  key={idx}
                  className={`bg-white rounded-xl border p-5 space-y-2.5 ${
                    isCorrect ? 'border-slate-200' : 'border-rose-200 bg-rose-50/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                      Câu {idx + 1}: {q.question}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap shrink-0 pt-0.5 ${
                        isCorrect ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Đúng</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Sai</span>
                        </>
                      )}
                    </span>
                  </div>

                  <div className="text-sm space-y-1">
                    <div>
                      <span className="text-slate-500">Bạn chọn: </span>
                      <span
                        className={`font-semibold ${
                          isCorrect ? 'text-emerald-800' : 'text-rose-700'
                        }`}
                      >
                        {userAnswers}
                      </span>
                    </div>

                    {!isCorrect && (
                      <div>
                        <span className="text-slate-500">Đáp án đúng: </span>
                        <span className="font-semibold text-emerald-700">
                          {correctAnswers}
                        </span>
                      </div>
                    )}
                  </div>

                  {q.explanation && (
                    <div className="pt-2.5 border-t border-slate-100 text-xs sm:text-sm text-slate-600 leading-relaxed">
                      <span className="font-semibold text-slate-700">
                        Giải thích:{' '}
                      </span>
                      {q.explanation}
                    </div>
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
