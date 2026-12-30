import { useRef } from 'react';
import {
  Download,
  FileUp,
  Play,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { Deck } from '../types/quiz';
import { filterDecks } from '../utils/quizLogic';

interface LibraryViewProps {
  decks: Deck[];
  searchKeyword: string;
  onSearchChange: (value: string) => void;
  onOpenConfig: (deckId: string) => void;
  onExportSingle: (deckId: string) => void;
  onExportAll: () => void;
  onImportBackup: (file: File) => void;
  onRequestDelete: (deck: Deck) => void;
  onNavigateImport: () => void;
  onNavigatePrompt: () => void;
}

export function LibraryView({
  decks,
  searchKeyword,
  onSearchChange,
  onOpenConfig,
  onExportSingle,
  onExportAll,
  onImportBackup,
  onRequestDelete,
  onNavigateImport,
  onNavigatePrompt,
}: LibraryViewProps) {
  const backupInputRef = useRef<HTMLInputElement>(null);
  const filteredDecks = filterDecks(decks, searchKeyword);
  const totalQuestions = decks.reduce((sum, d) => sum + d.questions.length, 0);
  const completedDecks = decks.filter((d) => d.bestScore !== null).length;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportBackup(file);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Title & Quiet Summary Strip */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Kho đề ôn tập trắc nghiệm
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-slate-600">
            Lưu trữ offline trên trình duyệt · Hỗ trợ câu 1 đáp án &amp; nhiều đáp án · Xáo đề linh hoạt
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-slate-600 tabular-nums">
          <span>
            <strong className="font-semibold text-slate-900">{decks.length}</strong> bộ đề
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>
            <strong className="font-semibold text-slate-900">{totalQuestions}</strong> câu hỏi
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>
            Đã thi <strong className="font-semibold text-slate-900">{completedDecks}/{decks.length}</strong>
          </span>
        </div>
      </div>

      {/* Toolbar: Search + Backup/Restore */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <label htmlFor="deck-search" className="sr-only">
            Tìm kiếm tên đề, môn học
          </label>
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="deck-search"
            type="text"
            value={searchKeyword}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm kiếm tên đề, môn học..."
            className="w-full h-11 pl-10 pr-9 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 transition-colors"
          />
          {searchKeyword && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onNavigatePrompt}
            className="sm:hidden inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            Prompt mẫu
          </button>

          <button
            type="button"
            onClick={onExportAll}
            disabled={decks.length === 0}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Sao lưu kho đề</span>
          </button>

          <button
            type="button"
            onClick={() => backupInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <FileUp className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Khôi phục từ file</span>
          </button>
          <input
            ref={backupInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Chọn file sao lưu JSON"
          />
        </div>
      </div>

      {/* Deck Grid or Empty State */}
      {filteredDecks.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-base font-semibold text-slate-900">
            {searchKeyword
              ? `Không tìm thấy bộ đề nào khớp với "${searchKeyword}"`
              : 'Kho đề hiện đang trống'}
          </p>
          <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
            {searchKeyword
              ? 'Hãy thử từ khóa khác hoặc xóa bộ lọc tìm kiếm.'
              : 'Dùng Prompt mẫu để chuyển đề thi sang JSON rồi nạp trực tiếp vào kho.'}
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            {searchKeyword ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50"
              >
                Xóa bộ lọc
              </button>
            ) : (
              <button
                type="button"
                onClick={onNavigateImport}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Nạp đề từ JSON</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredDecks.map((deck) => {
            const multiCount = deck.questions.filter(
              (q) => q.type === 'multiple' || q.correct.length > 1,
            ).length;

            return (
              <article
                key={deck.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5 transition-colors hover:border-slate-300"
              >
                <div>
                  {/* Quiet unboxed metadata line */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-slate-500">
                    <span className="text-blue-700 font-semibold">{deck.subject}</span>
                    {multiCount > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-700">
                          {multiCount} câu nhiều đáp án
                        </span>
                      </>
                    )}
                  </div>

                  <h2 className="mt-2 text-lg font-bold text-slate-900 leading-snug text-balance">
                    {deck.title}
                  </h2>

                  <p className="mt-2 text-sm text-slate-600 line-clamp-3 leading-relaxed">
                    {deck.description || 'Chưa có mô tả cho bộ đề này.'}
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs sm:text-sm text-slate-600 tabular-nums">
                    <span>{deck.questions.length} câu hỏi</span>
                    <span>
                      {deck.bestScore !== null ? (
                        <>
                          Cao nhất:{' '}
                          <strong className="font-semibold text-emerald-700">
                            {deck.bestScore.toFixed(1)}/10
                          </strong>
                        </>
                      ) : (
                        <span className="text-slate-400">Chưa làm bài</span>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenConfig(deck.id)}
                      className="flex-1 inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap"
                    >
                      <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Ôn tập / Thi</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onExportSingle(deck.id)}
                      aria-label={`Xuất file JSON cho bộ đề ${deck.title}`}
                      title="Xuất file JSON"
                      className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors shrink-0"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onRequestDelete(deck)}
                      aria-label={`Xóa bộ đề ${deck.title}`}
                      title="Xóa bộ đề"
                      className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 bg-white text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
