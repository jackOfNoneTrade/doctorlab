import { BookOpen, LayoutDashboard, LogOut, Moon, Palette, Plus, Sun } from 'lucide-react';
import type { AppView } from '../types/quiz';
import type { ThemeSettings } from '../utils/theme';

interface HeaderProps {
  currentView: AppView;
  theme: ThemeSettings;
  onNavigate: (view: AppView) => void;
  onRequestExitQuiz: () => void;
  onToggleDayMode: () => void;
  onOpenThemePicker: () => void;
}

export function Header({
  currentView,
  theme,
  onNavigate,
  onRequestExitQuiz,
  onToggleDayMode,
  onOpenThemePicker,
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
    <header
      className="sticky top-0 z-40 border-b-2 border-[var(--border-strong)] bg-[var(--surface-panel)]"
      style={{ boxShadow: '0 2px 0 var(--shadow-color)' }}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-3">
        {/* Zone 1: Brand */}
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 group"
        >
          <span
            className="w-8 h-8 flex items-center justify-center border-2 border-[var(--border-strong)] bg-[var(--accent-cta)] text-[var(--accent-cta-fg)]"
            style={{ boxShadow: 'var(--shadow-pixel-sm)' }}
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="font-heading text-sm sm:text-base font-extrabold tracking-tight text-[var(--text-primary)] group-hover:text-[var(--text-accent)]">
              PHDLAB
            </span>
            <span className="hidden sm:inline font-mono text-[10px] text-[var(--text-muted)]">
              VanPhong Study Studio
            </span>
          </span>
        </button>

        {/* Zone 2: Navigation Tabs */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex items-center gap-1.5"
        >
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            aria-current={currentView === 'dashboard' ? 'page' : undefined}
            className={`px-3 py-1.5 text-xs sm:text-sm font-bold border-2 whitespace-nowrap inline-flex items-center gap-1.5 ${
              currentView === 'dashboard'
                ? 'border-[var(--border-strong)] bg-[var(--accent-lime)] text-[var(--accent-lime-fg)]'
                : 'border-transparent text-[var(--text-secondary)] hover:border-[var(--border-subtle)] hover:bg-[var(--surface-hover)]'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Dashboard</span>
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('library')}
            aria-current={currentView === 'library' ? 'page' : undefined}
            className={`px-3 py-1.5 text-xs sm:text-sm font-bold border-2 whitespace-nowrap ${
              currentView === 'library'
                ? 'border-[var(--border-strong)] bg-[var(--accent-lime)] text-[var(--accent-lime-fg)]'
                : 'border-transparent text-[var(--text-secondary)] hover:border-[var(--border-subtle)] hover:bg-[var(--surface-hover)]'
            }`}
          >
            Kho đề
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('prompt')}
            aria-current={currentView === 'prompt' ? 'page' : undefined}
            className={`px-3 py-1.5 text-xs sm:text-sm font-bold border-2 whitespace-nowrap ${
              currentView === 'prompt'
                ? 'border-[var(--border-strong)] bg-[var(--accent-lime)] text-[var(--accent-lime-fg)]'
                : 'border-transparent text-[var(--text-secondary)] hover:border-[var(--border-subtle)] hover:bg-[var(--surface-hover)]'
            }`}
          >
            Prompt JSON
          </button>
        </nav>

        {/* Zone 3: Theme Controls + Primary CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenThemePicker}
            title="Chọn 6 chủ đề VanPhong & Kiểu chữ"
            aria-label="Mở bảng chọn chủ đề VanPhong"
            className="vp-btn vp-btn-secondary h-9 px-2.5 text-xs"
          >
            <Palette className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden lg:inline">Giao diện</span>
          </button>

          <button
            type="button"
            onClick={onToggleDayMode}
            title={
              theme.dayMode === 'night'
                ? 'Chuyển sang chế độ Ban Ngày'
                : 'Chuyển sang chế độ Ban Đêm'
            }
            aria-label="Chuyển chế độ sáng tối"
            className="vp-btn vp-btn-secondary h-9 w-9 p-0"
          >
            {theme.dayMode === 'night' ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          {isInQuiz ? (
            <button
              key="header-exit-quiz"
              type="button"
              onClick={onRequestExitQuiz}
              className="vp-btn vp-btn-danger h-9 px-3 text-xs sm:text-sm"
            >
              <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Thoát bài</span>
            </button>
          ) : (
            <button
              key="header-import-deck"
              type="button"
              onClick={() => onNavigate('import')}
              className={`vp-btn h-9 px-3 sm:px-3.5 text-xs sm:text-sm ${
                currentView === 'import' ? 'vp-btn-lime' : 'vp-btn-primary'
              }`}
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Nạp JSON</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
