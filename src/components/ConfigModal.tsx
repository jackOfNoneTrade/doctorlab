import { useEffect, useState } from 'react';
import { BookOpenCheck, Clock, Play, X } from 'lucide-react';
import type { Deck, QuizMode } from '../types/quiz';

interface ConfigModalProps {
  deck: Deck | null;
  onClose: () => void;
  onStart: (options: {
    deck: Deck;
    mode: QuizMode;
    shuffleQ: boolean;
    shuffleA: boolean;
  }) => void;
}

export function ConfigModal({ deck, onClose, onStart }: ConfigModalProps) {
  const [mode, setMode] = useState<QuizMode>('study');
  const [shuffleQ, setShuffleQ] = useState(true);
  const [shuffleA, setShuffleA] = useState(false);

  useEffect(() => {
    if (!deck) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deck, onClose]);

  if (!deck) return null;

  const handleStart = () => {
    onStart({ deck, mode, shuffleQ, shuffleA });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="config-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="config-modal-title"
              className="text-lg font-bold text-slate-900 leading-snug"
            >
              {deck.title}
            </h2>
            <p className="mt-1 text-sm text-slate-500 tabular-nums">
              {deck.subject} · {deck.questions.length} câu hỏi
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại cấu hình"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Mode Selector */}
        <div className="space-y-2.5">
          <div className="text-sm font-semibold text-slate-800">
            Chọn chế độ làm bài
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setMode('study')}
              aria-pressed={mode === 'study'}
              className={`p-4 rounded-xl border-2 text-left transition-colors ${
                mode === 'study'
                  ? 'border-blue-600 bg-blue-50/70 text-slate-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                <BookOpenCheck
                  className={`w-4 h-4 shrink-0 ${
                    mode === 'study' ? 'text-blue-600' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <span>Ôn tập</span>
              </div>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Kiểm tra đáp án và xem giải thích ngay từng câu.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode('exam')}
              aria-pressed={mode === 'exam'}
              className={`p-4 rounded-xl border-2 text-left transition-colors ${
                mode === 'exam'
                  ? 'border-blue-600 bg-blue-50/70 text-slate-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                <Clock
                  className={`w-4 h-4 shrink-0 ${
                    mode === 'exam' ? 'text-blue-600' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <span>Thi thử</span>
              </div>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Làm hết đề mới nộp bài và chấm thang điểm 10.
              </p>
            </button>
          </div>
        </div>

        {/* Shuffle Options */}
        <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
          <label
            htmlFor="toggle-shuffle-questions"
            className="flex items-center justify-between gap-4 py-3.5 cursor-pointer"
          >
            <div>
              <div className="text-sm font-semibold text-slate-900">
                Xáo trộn thứ tự câu hỏi
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Thay đổi thứ tự xuất hiện của các câu mỗi lần làm bài
              </div>
            </div>
            <input
              id="toggle-shuffle-questions"
              type="checkbox"
              checked={shuffleQ}
              onChange={(e) => setShuffleQ(e.target.checked)}
              className="w-5 h-5 rounded border-slate-300 text-blue-600 accent-blue-600 shrink-0 cursor-pointer"
            />
          </label>

          <label
            htmlFor="toggle-shuffle-options"
            className="flex items-center justify-between gap-4 py-3.5 cursor-pointer"
          >
            <div>
              <div className="text-sm font-semibold text-slate-900">
                Xáo trộn thứ tự đáp án A, B, C, D
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Nên tắt nếu bộ đề có nhiều đáp án kiểu &ldquo;Cả a, b, c&rdquo;
              </div>
            </div>
            <input
              id="toggle-shuffle-options"
              type="checkbox"
              checked={shuffleA}
              onChange={(e) => setShuffleA(e.target.checked)}
              className="w-5 h-5 rounded border-slate-300 text-blue-600 accent-blue-600 shrink-0 cursor-pointer"
            />
          </label>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleStart}
            className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
          >
            <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Bắt đầu ngay</span>
          </button>
        </div>
      </div>
    </div>
  );
}
