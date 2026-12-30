import { useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Flag,
  XCircle,
} from 'lucide-react';
import type { QuizSession } from '../types/quiz';
import { getOptionLabel, isQuestionCorrect } from '../utils/quizLogic';

interface QuizViewProps {
  session: QuizSession;
  onToggleOption: (optionIndex: number) => void;
  onCheckCurrent: () => void;
  onMove: (delta: number) => void;
  onJumpTo: (index: number) => void;
  onRequestFinish: () => void;
}

export function QuizView({
  session,
  onToggleOption,
  onCheckCurrent,
  onMove,
  onJumpTo,
  onRequestFinish,
}: QuizViewProps) {
  const currentQ = session.questions[session.currentIndex];
  const total = session.questions.length;
  const isFirst = session.currentIndex === 0;
  const isLast = session.currentIndex === total - 1;
  const answeredCount = session.questions.filter((q) => q.selected.length > 0).length;
  const progressPercent = Math.round(((session.currentIndex + 1) / total) * 100);
  const isStudyChecked = session.mode === 'study' && currentQ.checked;
  const currentIsCorrect = isStudyChecked ? isQuestionCorrect(currentQ) : false;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowLeft' && !isFirst) {
        onMove(-1);
      } else if (e.key === 'ArrowRight' && !isLast) {
        onMove(1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFirst, isLast, onMove]);

  return (
    <div className="space-y-5">
      {/* Session Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            {session.deckTitle}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-sm text-slate-600 tabular-nums">
            <span className="font-semibold text-blue-700">
              {session.mode === 'study'
                ? 'Chế độ Ôn tập (Xem đáp án ngay)'
                : 'Chế độ Thi thử (Chấm điểm khi nộp)'}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              Đã chọn {answeredCount}/{total} câu
            </span>
          </div>
        </div>
      </div>

      {/* Two-Zone Educational Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_288px] gap-6 items-start">
        {/* Left Zone: Active Question Stage */}
        <section
          aria-label="Nội dung câu hỏi"
          className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8"
        >
          {/* Question Counter & Question Type Metadata */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-semibold text-slate-600 tabular-nums">
              Câu {session.currentIndex + 1} / {total}
            </span>
            <span
              className={`font-semibold ${
                currentQ.isMultiple ? 'text-amber-700' : 'text-slate-500'
              }`}
            >
              {currentQ.isMultiple
                ? 'Chọn nhiều đáp án'
                : 'Chọn 1 đáp án đúng nhất'}
            </span>
          </div>

          {/* Slim Progress Track */}
          <div
            className="mt-3 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden"
            role="progressbar"
            aria-valuenow={session.currentIndex + 1}
            aria-valuemin={1}
            aria-valuemax={total}
            aria-label={`Tiến độ: câu ${session.currentIndex + 1} trên ${total}`}
          >
            <div
              className="h-full bg-blue-600 transition-all duration-200"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Question Prompt */}
          <h2 className="mt-6 text-lg sm:text-xl font-bold text-slate-900 leading-relaxed whitespace-pre-wrap text-balance">
            {currentQ.question}
          </h2>

          {/* Answer Options */}
          <div
            className="mt-6 space-y-3"
            role={currentQ.isMultiple ? 'group' : 'radiogroup'}
            aria-label="Danh sách đáp án"
          >
            {currentQ.options.map((opt, idx) => {
              const isSelected = currentQ.selected.includes(idx);
              const label = getOptionLabel(idx);

              let containerStyle =
                'border-slate-200 bg-white text-slate-900 hover:border-blue-300 hover:bg-slate-50/70 transition-colors';
              let markerStyle =
                'border-slate-300 bg-white text-slate-600 transition-colors';
              let statusLabel: string | null = null;
              let statusTextStyle = '';

              if (isStudyChecked) {
                if (opt.isCorrect && isSelected) {
                  containerStyle =
                    'border-emerald-600 bg-emerald-50 text-emerald-950';
                  markerStyle =
                    'border-emerald-600 bg-emerald-600 text-white';
                  statusLabel = 'Đúng';
                  statusTextStyle = 'text-emerald-700';
                } else if (!opt.isCorrect && isSelected) {
                  containerStyle =
                    'border-rose-600 bg-rose-50 text-rose-950';
                  markerStyle =
                    'border-rose-600 bg-rose-600 text-white';
                  statusLabel = 'Bạn chọn sai';
                  statusTextStyle = 'text-rose-700';
                } else if (opt.isCorrect && !isSelected) {
                  containerStyle =
                    'border-emerald-600 border-dashed bg-emerald-50/60 text-emerald-950';
                  markerStyle =
                    'border-emerald-600 bg-white text-emerald-700';
                  statusLabel = 'Đáp án đúng';
                  statusTextStyle = 'text-emerald-700';
                } else {
                  containerStyle =
                    'border-slate-200 bg-white text-slate-500';
                  markerStyle =
                    'border-slate-200 bg-slate-50 text-slate-400';
                }
              } else if (isSelected) {
                containerStyle =
                  'border-blue-600 bg-blue-50/70 text-slate-950 transition-colors';
                markerStyle =
                  'border-blue-600 bg-blue-600 text-white transition-colors';
              }

              return (
                <button
                  key={`${session.currentIndex}-${idx}`}
                  type="button"
                  role={currentQ.isMultiple ? 'checkbox' : 'radio'}
                  aria-checked={isSelected}
                  disabled={isStudyChecked}
                  onClick={() => onToggleOption(idx)}
                  className={`w-full text-left flex items-start gap-3.5 p-4 rounded-xl border-2 disabled:opacity-100 disabled:cursor-default ${containerStyle}`}
                >
                  <span
                    className={`w-7 h-7 min-w-7 flex items-center justify-center text-xs font-bold border-2 ${
                      currentQ.isMultiple ? 'rounded-md' : 'rounded-full'
                    } ${markerStyle}`}
                    aria-hidden="true"
                  >
                    {label}
                  </span>

                  <span className="flex-1 text-sm sm:text-base leading-relaxed pt-0.5">
                    {opt.text}
                  </span>

                  {statusLabel && (
                    <span
                      className={`text-xs font-semibold whitespace-nowrap pt-1 shrink-0 ${statusTextStyle}`}
                    >
                      {statusLabel}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Study Mode Explanation Panel (Hairline border, dual-coded icon + text) */}
          {isStudyChecked && (
            <div
              role="status"
              className={`mt-6 p-4 rounded-xl border ${
                currentIsCorrect
                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                  : 'border-rose-200 bg-rose-50/70 text-rose-950'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                {currentIsCorrect ? (
                  <>
                    <CheckCircle2
                      className="w-4 h-4 text-emerald-600 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="text-emerald-800">Chính xác!</span>
                  </>
                ) : (
                  <>
                    <XCircle
                      className="w-4 h-4 text-rose-600 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="text-rose-800">Chưa chính xác!</span>
                  </>
                )}
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                {currentQ.explanation ||
                  'Hãy đối chiếu các đáp án được đánh dấu đúng ở phía trên.'}
              </p>
            </div>
          )}

          {/* Navigation Footer */}
          <div className="mt-8 pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={isFirst}
              onClick={() => onMove(-1)}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-45 transition-colors whitespace-nowrap"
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
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-45 transition-colors whitespace-nowrap"
                >
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Kiểm tra đáp án</span>
                </button>
              )}

              {!isLast ? (
                <button
                  type="button"
                  onClick={() => onMove(1)}
                  className="inline-flex items-center gap-1.5 h-10 px-5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap"
                >
                  <span>Câu tiếp</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onRequestFinish}
                  className="inline-flex items-center gap-1.5 h-10 px-5 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors whitespace-nowrap"
                >
                  <Flag className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Nộp bài</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Right Zone: Question Map Sidebar */}
        <aside
          aria-label="Danh sách câu hỏi"
          className="bg-white border border-slate-200 rounded-xl p-5 lg:sticky lg:top-24 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">
              Danh sách câu hỏi
            </h2>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {answeredCount}/{total} đã chọn
            </span>
          </div>

          <div className="grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-5 gap-2">
            {session.questions.map((q, idx) => {
              const isCurrent = idx === session.currentIndex;
              const isAnswered = q.selected.length > 0;
              let dotStyle =
                'border-slate-200 bg-white text-slate-700 hover:border-slate-300';
              let stateText = 'chưa trả lời';

              if (session.mode === 'study' && q.checked) {
                if (isQuestionCorrect(q)) {
                  dotStyle = 'border-emerald-600 bg-emerald-600 text-white';
                  stateText = 'đúng';
                } else {
                  dotStyle = 'border-rose-600 bg-rose-600 text-white';
                  stateText = 'sai';
                }
              } else if (isAnswered) {
                dotStyle = 'border-blue-300 bg-blue-50 text-blue-700';
                stateText = 'đã chọn';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onJumpTo(idx)}
                  aria-label={`Câu ${idx + 1} (${stateText})`}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`h-9 rounded-lg border text-xs font-semibold tabular-nums flex items-center justify-center transition-colors ${dotStyle} ${
                    isCurrent ? 'ring-2 ring-blue-600 ring-offset-1' : ''
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onRequestFinish}
              className="w-full inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap"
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
