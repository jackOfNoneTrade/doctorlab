interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-12 right-5 z-50 max-w-sm px-4 py-2.5 border-2 font-medium text-sm"
      style={{
        backgroundColor: 'var(--statusbar-bg)',
        color: 'var(--statusbar-fg)',
        borderColor: 'var(--statusbar-accent)',
        boxShadow: 'var(--shadow-pixel)',
      }}
    >
      {message}
    </div>
  );
}
