import { useEffect } from 'react';
import { Check, Moon, Palette, Sun, X } from 'lucide-react';
import {
  FONT_STYLE_OPTIONS,
  VANPHONG_PRESETS,
  type DayMode,
  type FontStyleId,
  type ThemePaletteId,
  type ThemeSettings,
} from '../utils/theme';

interface ThemePickerModalProps {
  open: boolean;
  settings: ThemeSettings;
  onChange: (next: ThemeSettings) => void;
  onClose: () => void;
}

export function ThemePickerModal({
  open,
  settings,
  onChange,
  onClose,
}: ThemePickerModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const setPalette = (palette: ThemePaletteId) =>
    onChange({ ...settings, palette });
  const setDayMode = (dayMode: DayMode) => onChange({ ...settings, dayMode });
  const setFontStyle = (fontStyle: FontStyleId) =>
    onChange({ ...settings, fontStyle });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--surface-backdrop)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="vp-theme-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="vp-window w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Retro Window Titlebar */}
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b-2 border-[var(--border-strong)] bg-[var(--statusbar-bg)] text-[var(--statusbar-fg)]">
          <div className="flex items-center gap-2">
            <Palette
              className="w-4 h-4 text-[var(--statusbar-accent)] shrink-0"
              aria-hidden="true"
            />
            <h2
              id="vp-theme-modal-title"
              className="font-pixel-btn text-sm sm:text-base font-bold tracking-wide"
            >
              Chủ đề VanPhong Obsidian &amp; Kiểu chữ
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng chọn giao diện"
            className="w-7 h-7 flex items-center justify-center border border-[var(--statusbar-fg)]/40 hover:bg-[var(--accent-danger)] hover:text-white"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto vp-scrollbar space-y-5">
          {/* Day / Night Mode Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-[var(--border-strong)] bg-[var(--surface-panel-alt)] p-3">
            <span className="font-pixel-btn text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
              Chế độ sáng / tối:
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDayMode('day')}
                aria-pressed={settings.dayMode === 'day'}
                className={`vp-btn h-8 px-3 text-xs ${
                  settings.dayMode === 'day'
                    ? 'vp-btn-primary'
                    : 'vp-btn-secondary'
                }`}
              >
                <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ban Ngày (Light)</span>
              </button>
              <button
                type="button"
                onClick={() => setDayMode('night')}
                aria-pressed={settings.dayMode === 'night'}
                className={`vp-btn h-8 px-3 text-xs ${
                  settings.dayMode === 'night'
                    ? 'vp-btn-primary'
                    : 'vp-btn-secondary'
                }`}
              >
                <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ban Đêm (Dark)</span>
              </button>
            </div>
          </div>

          {/* 6 VanPhong Presets */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-heading text-sm font-bold text-[var(--text-primary)]">
                Bộ 6 chủ đề VanPhong đồng bộ từ Obsidian (WCAG AA/AAA)
              </h3>
              <span className="text-xs text-[var(--text-muted)]">
                Áp dụng tức thì &amp; tự lưu LocalStorage
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {VANPHONG_PRESETS.map((preset) => {
                const selected = preset.id === settings.palette;
                const swatch =
                  settings.dayMode === 'night' ? preset.night : preset.day;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setPalette(preset.id)}
                    className={`flex flex-col gap-2 border-2 p-3 text-left ${
                      selected
                        ? 'border-[var(--accent-cta)] bg-[var(--surface-hover)] pixel-bevel-sm'
                        : 'border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-panel-alt)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 w-full">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-heading text-sm font-bold text-[var(--text-primary)]">
                            {preset.name}
                          </span>
                          {preset.badge && (
                            <span
                              className="vp-badge text-[10px]"
                              style={
                                selected
                                  ? {
                                      backgroundColor: 'var(--accent-lime)',
                                      color: 'var(--accent-lime-fg)',
                                    }
                                  : undefined
                              }
                            >
                              {preset.badge}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                          {preset.obsidianName}
                        </p>
                      </div>

                      {selected && (
                        <span className="w-6 h-6 shrink-0 flex items-center justify-center border-2 border-[var(--border-strong)] bg-[var(--accent-lime)] text-[var(--accent-lime-fg)]">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      )}
                    </div>

                    {/* Live Mini Swatch Preview */}
                    <div
                      className="flex items-center justify-between gap-2 border-2 p-2 w-full"
                      style={{
                        backgroundColor: swatch.bg,
                        borderColor: swatch.border,
                      }}
                    >
                      <div
                        className="flex-1 flex items-center gap-2 border px-2 py-1 min-w-0"
                        style={{
                          backgroundColor: swatch.panel,
                          borderColor: swatch.border,
                          color: swatch.ink,
                        }}
                      >
                        <span
                          className="inline-block w-3 h-3 shrink-0 border"
                          style={{
                            backgroundColor: swatch.cta,
                            borderColor: swatch.border,
                          }}
                        />
                        <span className="truncate text-xs font-bold">
                          Aa C# Tiếng Việt
                        </span>
                        <span
                          className="ml-auto px-1 text-[10px] font-bold shrink-0"
                          style={{
                            backgroundColor: swatch.lime,
                            color:
                              settings.dayMode === 'night'
                                ? swatch.bg
                                : swatch.ink,
                          }}
                        >
                          OK
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {[
                          swatch.bg,
                          swatch.panel,
                          swatch.cta,
                          swatch.lime,
                          swatch.statusbarBg,
                        ].map((hex, i) => (
                          <span
                            key={i}
                            aria-hidden="true"
                            className="w-3.5 h-3.5 border"
                            style={{
                              backgroundColor: hex,
                              borderColor: swatch.border,
                            }}
                          />
                        ))}
                      </div>
                    </div>

                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {preset.tagline}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3 Font Role Presets */}
          <section className="space-y-2.5 border-t-2 border-[var(--border-subtle)] pt-4">
            <h3 className="font-heading text-sm font-bold text-[var(--text-primary)]">
              Kiểu chữ (đồng bộ snippet vanphong-font-custom.css)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {FONT_STYLE_OPTIONS.map((opt) => {
                const active = opt.id === settings.fontStyle;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFontStyle(opt.id)}
                    className={`flex flex-col gap-1 border-2 p-2.5 text-left ${
                      active
                        ? 'border-[var(--accent-cta)] bg-[var(--surface-hover)] pixel-bevel-sm'
                        : 'border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-panel-alt)]'
                    }`}
                  >
                    <span className="text-xs font-bold text-[var(--text-primary)]">
                      {opt.label}
                    </span>
                    <span className="text-[11px] leading-snug text-[var(--text-secondary)]">
                      {opt.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
