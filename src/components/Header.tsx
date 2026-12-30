import { BookOpen, LogOut, Plus } from 'lucide-react';
import type { AppView } from '../types/quiz';

interface HeaderProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  onRequestExitQuiz: () => void;
}

export function Header({
  currentView,
  onNavigate,
  onRequestExitQuiz,
}: HeaderProps) {
  const isInQuiz = currentView === 'quiz';

  const handleNavClick = (target: AppView) => {
    if (isInQuiz) {
      onRequestExitQuiz();
      return;
    }
    onNavigate(target);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('library')}
          className="inline-flex items-center gap-2 text-base sm:text-lg font-bold tracking-tight text-slate-900 hover:text-blue-600 transition-colors whitespace-nowrap shrink-0"
        >
          <BookOpen className="w-5 h-5 text-blue-600 shrink-0" aria-hidden="true" />
          <span>Kho Ôn Tập Đề Thi</span>
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden sm:flex items-center gap-6"
        >
          <button
            type="button"
            onClick={() => handleNavClick('library')}
            aria-current={currentView === 'library' ? 'page' : undefined}
            className={`py-1.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              currentView === 'library'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            Kho đề của tôi
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('prompt')}
            aria-current={currentView === 'prompt' ? 'page' : undefined}
            className={`py-1.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              currentView === 'prompt'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            Prompt mẫu
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          {isInQuiz ? (
            <button
              key="header-exit-quiz"
              type="button"
              onClick={onRequestExitQuiz}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Thoát bài làm</span>
            </button>
          ) : (
            <button
              key="header-import-deck"
              type="button"
              onClick={() => onNavigate('import')}
              className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                currentView === 'import'
                  ? 'bg-slate-900 text-white hover:bg-slate-800'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Nạp đề mới</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
