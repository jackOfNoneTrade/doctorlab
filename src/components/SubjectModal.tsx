import { useEffect, useState } from 'react';
import { FolderPlus, Save, X } from 'lucide-react';
import type { Subject, SubjectAccent } from '../types/quiz';
import { normalizeTags, slugify } from '../utils/quizLogic';
import { TagEditor } from './TagEditor';

interface SubjectModalProps {
  open: boolean;
  subject: Subject | null; // null = create new
  existingTags: string[];
  onClose: () => void;
  onSave: (subject: Subject, isNew: boolean) => void;
}

const ACCENT_OPTIONS: Array<{
  id: SubjectAccent;
  label: string;
  swatch: string;
}> = [
  { id: 'blue', label: 'Xanh Office', swatch: '#245BB5' },
  { id: 'sage', label: 'Xanh Sage', swatch: '#3F6E58' },
  { id: 'amber', label: 'Vàng Hổ phách', swatch: '#B7791F' },
  { id: 'violet', label: 'Tím Amethyst', swatch: '#6B4E9B' },
  { id: 'rose', label: 'Đỏ Gạch', swatch: '#B4434A' },
  { id: 'slate', label: 'Xám Đá', swatch: '#4A5568' },
];

export function SubjectModal({
  open,
  subject,
  existingTags,
  onClose,
  onSave,
}: SubjectModalProps) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [examNote, setExamNote] = useState('');
  const [accent, setAccent] = useState<SubjectAccent>('blue');
  const [tags, setTags] = useState<string[]>([]);
  const [enableHarmonicCalc, setEnableHarmonicCalc] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (subject) {
      setCode(subject.code);
      setName(subject.name);
      setDescription(subject.description);
      setExamNote(subject.examNote ?? '');
      setAccent(subject.accent);
      setTags(subject.tags ?? []);
      setEnableHarmonicCalc(Boolean(subject.enableHarmonicCalc));
    } else {
      setCode('');
      setName('');
      setDescription('');
      setExamNote('');
      setAccent('sage');
      setTags([]);
      setEnableHarmonicCalc(false);
    }
    setError(null);
  }, [open, subject]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Vui lòng nhập tên chủ đề / môn học.');
      return;
    }
    const cleanCode =
      code.trim().toUpperCase() || slugify(cleanName).slice(0, 8).toUpperCase();
    const now = Date.now();
    const next: Subject = {
      id: subject ? subject.id : `subj_${slugify(cleanName)}_${now.toString(36)}`,
      code: cleanCode,
      name: cleanName,
      description: description.trim(),
      accent,
      tags: normalizeTags(tags),
      examNote: examNote.trim() || undefined,
      enableHarmonicCalc,
      createdAt: subject ? subject.createdAt : now,
      lastAccessedAt: now,
    };
    onSave(next, !subject);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="subject-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="vp-window w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b-2 border-[var(--border-strong)] bg-[var(--surface-panel)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FolderPlus className="w-4 h-4 text-[var(--accent-primary)]" aria-hidden="true" />
            <h2
              id="subject-modal-title"
              className="font-heading text-base font-extrabold text-[var(--text-primary)]"
            >
              {subject ? 'Chỉnh sửa chủ đề / môn học' : 'Tạo chủ đề / môn học mới'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="vp-btn vp-btn-secondary w-8 h-8 p-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-5 space-y-4 overflow-y-auto bg-[var(--surface-card)]"
        >
          {error && (
            <div className="vp-callout vp-callout-danger text-xs font-semibold">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-3">
            <div className="space-y-1">
              <label
                htmlFor="subj-code"
                className="block text-xs font-bold text-[var(--text-secondary)]"
              >
                Mã môn / Nhãn
              </label>
              <input
                id="subj-code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="VD: MI3080"
                className="vp-input w-full h-9 px-2.5 text-sm font-mono uppercase"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="subj-name"
                className="block text-xs font-bold text-[var(--text-secondary)]"
              >
                Tên chủ đề / Môn học *
              </label>
              <input
                id="subj-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Giải tích phức, Hệ điều hành, IELTS Reading..."
                autoFocus
                className="vp-input w-full h-9 px-2.5 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="subj-desc"
              className="block text-xs font-bold text-[var(--text-secondary)]"
            >
              Mô tả ngắn
            </label>
            <textarea
              id="subj-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ghi chú phạm vi ôn tập, giáo trình chính..."
              className="vp-input w-full p-2.5 text-xs sm:text-sm resize-y"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="subj-exam"
              className="block text-xs font-bold text-[var(--text-secondary)]"
            >
              Ghi chú lịch thi (tùy chọn)
            </label>
            <input
              id="subj-exam"
              type="text"
              value={examNote}
              onChange={(e) => setExamNote(e.target.value)}
              placeholder="VD: Thi CK 15/01 · D9-301 · Không tài liệu"
              className="vp-input w-full h-9 px-2.5 text-xs sm:text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-bold text-[var(--text-secondary)]">
              Màu nhấn thẻ chủ đề
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {ACCENT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAccent(opt.id)}
                  className={`flex flex-col items-center gap-1 p-2 border-2 text-[10px] font-mono font-bold ${
                    accent === opt.id
                      ? 'border-[var(--border-strong)] bg-[var(--callout-note-bg)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-panel)]'
                  }`}
                >
                  <span
                    className="w-5 h-5 border border-[var(--border-strong)]"
                    style={{ backgroundColor: opt.swatch }}
                  />
                  <span className="truncate w-full text-center">
                    {opt.label.split(' ').pop()}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <TagEditor
            label="Tags chủ đề"
            tags={tags}
            onChange={setTags}
            suggestions={existingTags}
            placeholder="VD: HUST, Cuối kỳ, Lý thuyết..."
          />

          <label className="flex items-start gap-2.5 p-3 border border-[var(--border-subtle)] bg-[var(--surface-panel)] cursor-pointer">
            <input
              type="checkbox"
              checked={enableHarmonicCalc}
              onChange={(e) => setEnableHarmonicCalc(e.target.checked)}
              className="mt-0.5"
            />
            <span className="text-xs text-[var(--text-secondary)] leading-relaxed">
              <strong className="text-[var(--text-primary)]">
                Bật mô phỏng điểm trung bình điều hòa (ĐCK = 2·DTN·DNhom/(DTN+DNhom))
              </strong>
              <br />
              Chỉ bật cho các môn có công thức tính điểm cuối kỳ dạng này (như MI4090).
            </span>
          </label>

          <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="vp-btn vp-btn-secondary h-9 px-4 text-xs"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="vp-btn vp-btn-primary h-9 px-4 text-xs"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{subject ? 'Lưu thay đổi' : 'Tạo chủ đề'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
