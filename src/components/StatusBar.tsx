import { Moon, Palette, Sun } from 'lucide-react';
import { getPresetMeta, type ThemeSettings } from '../utils/theme';

interface StatusBarProps {
  theme: ThemeSettings;
  subjectCount: number;
  activeSubjectLabel: string | null;
  mistakeCount: number;
  totalQuestions: number;
  onToggleDayMode: () => void;
  onOpenThemePicker: () => void;
}

export function StatusBar({
  theme,
  subjectCount,
  activeSubjectLabel,
  mistakeCount,
  totalQuestions,
  onToggleDayMode,
  onOpenThemePicker,
}: StatusBarProps) {
  const preset = getPresetMeta(theme.palette);

  return (
    <footer
      aria-label="Thanh trạng thái VanPhong"
      className="sticky bottom-0 z-30 border-t-2 text-xs font-mono"
      style={{
        backgroundColor: 'var(--statusbar-bg)',
        color: 'var(--statusbar-fg)',
        borderColor: 'var(--statusbar-border)',
      }}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-9 flex items-center justify-between gap-3 overflow-x-auto">
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <span
            className="font-bold"
            style={{ color: 'var(--statusbar-accent)' }}
          >
            PHDLAB
          </span>
          <span className="opacity-45">|</span>
          <span>{activeSubjectLabel ?? `${subjectCount} chủ đề`}</span>
          <span className="hidden md:inline opacity-45">|</span>
          <span className="hidden md:inline tabular-nums">
            Kho: {totalQuestions} câu
          </span>
          {mistakeCount > 0 && (
            <>
              <span className="hidden sm:inline opacity-45">|</span>
              <span
                className="hidden sm:inline font-bold tabular-nums"
                style={{ color: 'var(--statusbar-accent)' }}
              >
                Sổ sai: {mistakeCount}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
          <button
            type="button"
            onClick={onOpenThemePicker}
            className="inline-flex items-center gap-1.5 px-2 py-0.5 border border-current/25 hover:bg-white/10"
            title="Đổi bảng màu VanPhong & Kiểu chữ"
          >
            <Palette className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{preset.name}</span>
          </button>

          <button
            type="button"
            onClick={onToggleDayMode}
            className="inline-flex items-center gap-1 px-2 py-0.5 border border-current/25 hover:bg-white/10"
            title="Chuyển nhanh chế độ Ngày / Đêm"
          >
            {theme.dayMode === 'night' ? (
              <>
                <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Night</span>
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Day</span>
              </>
            )}
          </button>
        </div>
      </div>
    </footer>
  );
}
