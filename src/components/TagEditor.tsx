import { useState } from 'react';
import { Plus, Tag, X } from 'lucide-react';
import { normalizeTags } from '../utils/quizLogic';

interface TagEditorProps {
  tags: string[];
  onChange: (next: string[]) => void;
  suggestions?: string[];
  placeholder?: string;
  label?: string;
  compact?: boolean;
}

export function TagEditor({
  tags,
  onChange,
  suggestions = [],
  placeholder = 'Nhập tag rồi bấm Enter hoặc dấu phẩy...',
  label,
  compact = false,
}: TagEditorProps) {
  const [draft, setDraft] = useState('');

  const addRaw = (raw: string) => {
    const pieces = raw
      .split(/[,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (pieces.length === 0) return;
    onChange(normalizeTags([...tags, ...pieces]));
    setDraft('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addRaw(draft);
    } else if (e.key === 'Backspace' && !draft && tags.length > 0) {
      onChange(tags.slice(0, -1));
    }
  };

  const handleRemove = (target: string) => {
    const lower = target.toLowerCase();
    onChange(tags.filter((t) => t.toLowerCase() !== lower));
  };

  const existingLower = new Set(tags.map((t) => t.toLowerCase()));
  const filteredSuggestions = suggestions
    .filter((s) => !existingLower.has(s.toLowerCase()))
    .slice(0, compact ? 6 : 10);

  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
      {label && (
        <div className="text-xs font-bold text-[var(--text-secondary)] flex items-center gap-1.5">
          <Tag className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>{label}</span>
        </div>
      )}

      {tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-mono font-semibold border border-[var(--border-strong)] bg-[var(--callout-note-bg)] text-[var(--text-primary)]"
            >
              <span>#{tag}</span>
              <button
                type="button"
                onClick={() => handleRemove(tag)}
                aria-label={`Xóa tag ${tag}`}
                className="hover:text-[var(--accent-danger)] p-0.5"
              >
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center gap-1.5">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={`vp-input flex-1 px-2.5 ${compact ? 'h-8 text-xs' : 'h-9 text-xs sm:text-sm'}`}
        />
        <button
          type="button"
          onClick={() => addRaw(draft)}
          disabled={!draft.trim()}
          className={`vp-btn vp-btn-secondary shrink-0 ${compact ? 'h-8 px-2.5 text-xs' : 'h-9 px-3 text-xs'}`}
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Thêm</span>
        </button>
      </div>

      {filteredSuggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="text-[11px] font-mono text-[var(--text-muted)]">
            Gợi ý:
          </span>
          {filteredSuggestions.map((sug) => (
            <button
              key={sug}
              type="button"
              onClick={() => onChange(normalizeTags([...tags, sug]))}
              className="px-1.5 py-0.5 text-[11px] font-mono border border-[var(--border-subtle)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              +{sug}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
