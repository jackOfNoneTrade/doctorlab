import { useEffect, useState } from 'react';
import {
  BookOpenCheck,
  Clock,
  Play,
  Scale,
  Timer,
  X,
} from 'lucide-react';
import type { Deck, QuizMode, ScoringPolicy } from '../types/quiz';

interface ConfigModalProps {
  deck: Deck | null;
  onClose: () => void;
  onStart: (options: {
    deck: Deck;
    mode: QuizMode;
    scoringPolicy: ScoringPolicy;
    shuffleQ: boolean;
    shuffleA: boolean;
    durationMinutes: number | null;
  }) => void;
}

export function ConfigModal({ deck, onClose, onStart }: ConfigModalProps) {
  const [mode, setMode] = useState<QuizMode>('study');
  const [scoringPolicy, setScoringPolicy] = useState<ScoringPolicy>('strict');
  const [shuffleQ, setShuffleQ] = useState(false);
  const [shuffleA, setShuffleA] = useState(false);
  const [durationChoice, setDurationChoice] = useState<number>(50);

  useEffect(() => {
    if (!deck) return;
    setDurationChoice(deck.durationMinutes ?? 50);
    // Keep MI4090 mock exam order (Phần I 1–17, Phần II 18–25) unshuffled by default
    setShuffleQ(!deck.examId);
    setShuffleA(false);
    setScoringPolicy('strict');
  }, [deck]);

  useEffect(() => {
    if (!deck) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deck, onClose]);

  if (!deck) return null;

  const part1Count = deck.questions.filter(
    (q) => q.part === 1 || (q.part === undefined && q.type === 'single'),
  ).length;
  const part2Count = deck.questions.length - part1Count;

  const handleStart = () => {
    onStart({
      deck,
      mode,
      scoringPolicy,
      shuffleQ,
      shuffleA,
      durationMinutes:
        mode === 'exam' && durationChoice > 0 ? durationChoice : null,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--surface-backdrop)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="config-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="vp-window w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Titlebar */}
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b-2 border-[var(--border-strong)] bg-[var(--statusbar-bg)] text-[var(--statusbar-fg)]">
          <h2
            id="config-modal-title"
            className="font-pixel-btn text-sm sm:text-base font-bold truncate"
          >
            Cấu hình phiên làm bài
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại cấu hình"
            className="w-7 h-7 flex items-center justify-center border border-[var(--statusbar-fg)]/40 hover:bg-[var(--accent-danger)] hover:text-white shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto vp-scrollbar space-y-5">
          {/* Deck Meta */}
          <div className="border-2 border-[var(--border-strong)] bg-[var(--surface-panel-alt)] p-3.5">
            <div className="font-heading text-base font-bold text-[var(--text-primary)] leading-snug">
              {deck.title}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-[var(--text-muted)] tabular-nums">
              <span>{deck.questions.length} câu</span>
              {part1Count > 0 && <span>· Phần I: {part1Count} câu (A–D)</span>}
              {part2Count > 0 && <span>· Phần II: {part2Count} câu (A–F)</span>}
            </div>
          </div>

          {/* Mode Selector */}
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
              1. Chọn chế độ làm bài
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMode('study')}
                aria-pressed={mode === 'study'}
                className={`p-3.5 border-2 text-left ${
                  mode === 'study'
                    ? 'border-[var(--accent-cta)] bg-[var(--surface-hover)] pixel-bevel-sm'
                    : 'border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-panel-alt)]'
                }`}
              >
                <div className="flex items-center gap-2 font-heading font-bold text-sm text-[var(--text-primary)]">
                  <BookOpenCheck
                    className="w-4 h-4 shrink-0 text-[var(--accent-primary)]"
                    aria-hidden="true"
                  />
                  <span>Ôn tập (Study)</span>
                </div>
                <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                  Chấm ngay từng câu, mở Gợi ý L1–L2, luyện viết giải thích ngắn và đối chiếu đáp án mẫu.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('exam')}
                aria-pressed={mode === 'exam'}
                className={`p-3.5 border-2 text-left ${
                  mode === 'exam'
                    ? 'border-[var(--accent-cta)] bg-[var(--surface-hover)] pixel-bevel-sm'
                    : 'border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-panel-alt)]'
                }`}
              >
                <div className="flex items-center gap-2 font-heading font-bold text-sm text-[var(--text-primary)]">
                  <Clock
                    className="w-4 h-4 shrink-0 text-[var(--accent-primary)]"
                    aria-hidden="true"
                  />
                  <span>Thi thử (Timed Exam)</span>
                </div>
                <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                  Ẩn gợi ý, đếm ngược thời gian phòng thi 202 D7, tự nộp khi hết giờ &amp; tính ĐCK điều hòa.
                </p>
              </button>
            </div>
          </div>

          {/* Timed Exam Duration Selector */}
          {mode === 'exam' && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
                <Timer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Thời gian đếm ngược</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: '30 phút', value: 30 },
                  { label: '50 phút (Chuẩn thi)', value: 50 },
                  { label: '60 phút', value: 60 },
                  { label: 'Không giới hạn', value: 0 },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDurationChoice(opt.value)}
                    aria-pressed={durationChoice === opt.value}
                    className={`vp-btn h-8 px-3 text-xs ${
                      durationChoice === opt.value
                        ? 'vp-btn-lime'
                        : 'vp-btn-secondary'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Part II Multi-Select Scoring Policy */}
          {part2Count > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
                <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                <span>2. Cơ chế chấm Phần II (Câu nhiều đáp án A–F)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setScoringPolicy('strict')}
                  aria-pressed={scoringPolicy === 'strict'}
                  className={`p-3 border-2 text-left ${
                    scoringPolicy === 'strict'
                      ? 'border-[var(--accent-cta)] bg-[var(--surface-hover)] pixel-bevel-sm'
                      : 'border-[var(--border-strong)] bg-[var(--surface-card)]'
                  }`}
                >
                  <div className="text-xs font-bold text-[var(--text-primary)]">
                    Chấm nghiêm ngặt (Chuẩn thi)
                  </div>
                  <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    Đúng trọn 100% tập ý mới có điểm; thiếu hoặc dư 1 ý = 0đ.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setScoringPolicy('partial')}
                  aria-pressed={scoringPolicy === 'partial'}
                  className={`p-3 border-2 text-left ${
                    scoringPolicy === 'partial'
                      ? 'border-[var(--accent-cta)] bg-[var(--surface-hover)] pixel-bevel-sm'
                      : 'border-[var(--border-strong)] bg-[var(--surface-card)]'
                  }`}
                >
                  <div className="text-xs font-bold text-[var(--text-primary)]">
                    Tính điểm bộ phận (Luyện tập)
                  </div>
                  <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    Điểm = max(0, (ý đúng − ý sai) / tổng ý đúng).
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* Shuffle Switches */}
          <div className="border-t-2 border-b-2 border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
            <label
              htmlFor="toggle-shuffle-questions"
              className="flex items-center justify-between gap-4 py-3 cursor-pointer"
            >
              <div>
                <div className="text-sm font-bold text-[var(--text-primary)]">
                  Xáo trộn thứ tự câu hỏi
                </div>
                <div className="text-xs text-[var(--text-muted)]">
                  Tắt để giữ chuẩn cấu trúc Phần I (1–17) rồi Phần II (18–25)
                </div>
              </div>
              <input
                id="toggle-shuffle-questions"
                type="checkbox"
                checked={shuffleQ}
                onChange={(e) => setShuffleQ(e.target.checked)}
                className="w-5 h-5 accent-[var(--accent-cta)] shrink-0 cursor-pointer"
              />
            </label>

            <label
              htmlFor="toggle-shuffle-options"
              className="flex items-center justify-between gap-4 py-3 cursor-pointer"
            >
              <div>
                <div className="text-sm font-bold text-[var(--text-primary)]">
                  Xáo trộn thứ tự đáp án (A, B, C, D...)
                </div>
                <div className="text-xs text-[var(--text-muted)]">
                  Nên tắt nếu đề có phương án tham chiếu &ldquo;Cả A và B&rdquo;
                </div>
              </div>
              <input
                id="toggle-shuffle-options"
                type="checkbox"
                checked={shuffleA}
                onChange={(e) => setShuffleA(e.target.checked)}
                className="w-5 h-5 accent-[var(--accent-cta)] shrink-0 cursor-pointer"
              />
            </label>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="vp-btn vp-btn-secondary h-10 px-4 text-sm"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleStart}
              className="vp-btn vp-btn-primary h-10 px-5 text-sm"
            >
              <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Bắt đầu ngay</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
