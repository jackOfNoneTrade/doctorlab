import { useEffect } from 'react';
import { X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  variant?: 'primary' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Hủy',
  variant = 'primary',
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--surface-backdrop)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="vp-window w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b-2 border-[var(--border-strong)] bg-[var(--statusbar-bg)] text-[var(--statusbar-fg)]">
          <h2
            id="confirm-modal-title"
            className="font-pixel-btn text-sm font-bold leading-snug"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Đóng hộp thoại"
            className="w-6 h-6 flex items-center justify-center border border-[var(--statusbar-fg)]/40 hover:bg-[var(--accent-danger)] hover:text-white shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {message}
          </p>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              className="vp-btn vp-btn-secondary h-9 px-4 text-xs sm:text-sm"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className={`vp-btn h-9 px-4 text-xs sm:text-sm ${
                variant === 'danger' ? 'vp-btn-danger' : 'vp-btn-primary'
              }`}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
