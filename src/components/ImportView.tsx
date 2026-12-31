import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  FileJson2,
  FileUp,
  FolderPlus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Deck, Subject } from '../types/quiz';
import { normalizeTags, parseBackupJson } from '../utils/quizLogic';
import { TagEditor } from './TagEditor';

interface ImportViewProps {
  subjects: Subject[];
  initialSubjectId: string;
  existingTags: string[];
  onImportDecks: (decks: Deck[], targetSubjectId?: string) => void;
  onCreateSubject: () => void;
  onCopyPrompt: () => Promise<boolean>;
  onOpenPromptGuide: () => void;
}

interface QueuedJsonFile {
  id: string;
  filename: string;
  sizeBytes: number;
  status: 'valid' | 'error';
  decks: Deck[];
  questionCount: number;
  error?: string;
}

export function ImportView({
  subjects,
  initialSubjectId,
  existingTags,
  onImportDecks,
  onCreateSubject,
  onCopyPrompt,
  onOpenPromptGuide,
}: ImportViewProps) {
  const [mode, setMode] = useState<'files' | 'paste'>('files');
  const [targetSubjectId, setTargetSubjectId] = useState<string>(
    initialSubjectId || subjects[0]?.id || '',
  );
  const [extraTags, setExtraTags] = useState<string[]>([]);
  const [queuedFiles, setQueuedFiles] = useState<QueuedJsonFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const [jsonText, setJsonText] = useState('');
  const [pasteError, setPasteError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const effectiveSubjectId =
    subjects.some((s) => s.id === targetSubjectId)
      ? targetSubjectId
      : subjects[0]?.id ?? '';

  const applySubjectAndTags = (rawDecks: Deck[]): Deck[] => {
    const subj = subjects.find((s) => s.id === effectiveSubjectId);
    const cleanedExtra = normalizeTags(extraTags);
    return rawDecks.map((d) => ({
      ...d,
      id: `deck_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      builtIn: false,
      subjectId: subj ? subj.id : d.subjectId,
      subject: subj ? `${subj.code} — ${subj.name}` : d.subject,
      tags: normalizeTags([...(d.tags ?? []), ...cleanedExtra]),
    }));
  };

  const ingestFileList = async (files: FileList | File[]) => {
    const arr = Array.from(files);
    if (arr.length === 0) return;

    const results: QueuedJsonFile[] = await Promise.all(
      arr.map(async (file) => {
        const id = `${file.name}_${file.size}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        try {
          const text = await file.text();
          const parsedDecks = parseBackupJson(text);
          const questionCount = parsedDecks.reduce(
            (sum, d) => sum + d.questions.length,
            0,
          );
          return {
            id,
            filename: file.name,
            sizeBytes: file.size,
            status: 'valid' as const,
            decks: parsedDecks,
            questionCount,
          };
        } catch (err) {
          return {
            id,
            filename: file.name,
            sizeBytes: file.size,
            status: 'error' as const,
            decks: [],
            questionCount: 0,
            error:
              err instanceof Error
                ? err.message
                : 'File JSON không hợp lệ.',
          };
        }
      }),
    );

    setQueuedFiles((prev) => [...prev, ...results]);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void ingestFileList(e.target.files);
      e.target.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void ingestFileList(e.dataTransfer.files);
    }
  };

  const validFiles = queuedFiles.filter((f) => f.status === 'valid');
  const totalQueuedDecks = validFiles.reduce(
    (s, f) => s + f.decks.length,
    0,
  );
  const totalQueuedQuestions = validFiles.reduce(
    (s, f) => s + f.questionCount,
    0,
  );

  const handleConfirmImportFiles = () => {
    if (validFiles.length === 0) return;
    const allDecks = validFiles.flatMap((f) => f.decks);
    const enriched = applySubjectAndTags(allDecks);
    setQueuedFiles([]);
    onImportDecks(enriched, effectiveSubjectId || undefined);
  };

  const handleImportPaste = () => {
    try {
      const decks = parseBackupJson(jsonText);
      setPasteError(null);
      const enriched = applySubjectAndTags(decks);
      setJsonText('');
      onImportDecks(enriched, effectiveSubjectId || undefined);
    } catch (err) {
      setPasteError(
        err instanceof Error ? err.message : 'Định dạng JSON không hợp lệ.',
      );
    }
  };

  const handleCopy = async () => {
    const ok = await onCopyPrompt();
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Header */}
      <div className="vp-panel p-5">
        <h1 className="font-heading text-2xl font-extrabold text-[var(--text-primary)]">
          Nạp bộ đề từ JSON (Hỗ trợ nhiều file cùng lúc)
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          Kéo thả hoặc chọn hàng loạt file <code className="font-mono text-xs">.json</code> — hỗ trợ cả định dạng 1 bộ đề, mảng bộ đề lẫn gói{' '}
          <code className="font-mono text-xs px-1 py-0.5 bg-[var(--surface-code)] border border-[var(--border-subtle)]">
            {`{ "exams": [...] }`}
          </code>
          . Tự động lọc thẻ markdown <code className="font-mono text-xs">```json</code>.
        </p>
      </div>

      {/* Target Subject + Auto Tags Panel */}
      <div className="vp-card p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-end">
          <div className="space-y-1">
            <label
              htmlFor="import-target-subject"
              className="block text-xs font-bold text-[var(--text-secondary)]"
            >
              Chủ đề / Môn học đích (toàn bộ đề nạp vào sẽ gắn vào đây)
            </label>
            <select
              id="import-target-subject"
              value={effectiveSubjectId}
              onChange={(e) => setTargetSubjectId(e.target.value)}
              className="vp-input w-full h-10 px-3 text-sm font-semibold"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  [{s.code}] {s.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onCreateSubject}
            className="vp-btn vp-btn-secondary h-10 px-3.5 text-xs shrink-0"
          >
            <FolderPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Tạo chủ đề mới</span>
          </button>
        </div>

        <TagEditor
          label="Gắn thêm Tag tự động cho tất cả bộ đề sắp nạp (tùy chọn)"
          tags={extraTags}
          onChange={setExtraTags}
          suggestions={existingTags}
          placeholder="VD: Giữa kỳ, Chương 1, Đề năm trước..."
        />
      </div>

      {/* Mode Switcher Tabs */}
      <div className="flex items-center gap-2 border-b-2 border-[var(--border-strong)] pb-2">
        <button
          type="button"
          onClick={() => setMode('files')}
          className={`vp-btn h-9 px-4 text-xs sm:text-sm ${
            mode === 'files' ? 'vp-btn-primary' : 'vp-btn-secondary'
          }`}
        >
          <FileUp className="w-4 h-4" aria-hidden="true" />
          <span>Tải nhiều file .json ({queuedFiles.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('paste')}
          className={`vp-btn h-9 px-4 text-xs sm:text-sm ${
            mode === 'paste' ? 'vp-btn-primary' : 'vp-btn-secondary'
          }`}
        >
          <FileJson2 className="w-4 h-4" aria-hidden="true" />
          <span>Dán trực tiếp JSON</span>
        </button>
      </div>

      {/* MODE 1: Multi-File Drag & Drop + Queue */}
      {mode === 'files' && (
        <div className="vp-card p-5 space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className="border-2 border-dashed p-8 text-center cursor-pointer space-y-2.5 transition-colors"
            style={{
              borderColor: isDragging
                ? 'var(--accent-primary)'
                : 'var(--border-strong)',
              backgroundColor: isDragging
                ? 'var(--callout-note-bg)'
                : 'var(--surface-panel)',
            }}
          >
            <Upload
              className="w-8 h-8 mx-auto text-[var(--accent-primary)]"
              aria-hidden="true"
            />
            <p className="font-heading text-base font-extrabold text-[var(--text-primary)]">
              Kéo thả nhiều file .json vào đây hoặc bấm để chọn
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Có thể giữ Ctrl / Shift để chọn 5–20 file cùng lúc. Mỗi file có thể chứa 1 đề hoặc cả gói nhiều đề.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".json,application/json"
              onChange={handleFileInputChange}
              className="hidden"
              aria-label="Chọn nhiều file đề JSON"
            />
          </div>

          {/* File Queue */}
          {queuedFiles.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[var(--text-primary)] tabular-nums">
                  Hàng đợi: {queuedFiles.length} file ({validFiles.length} hợp lệ ·{' '}
                  {totalQueuedDecks} đề · {totalQueuedQuestions} câu)
                </span>
                <button
                  type="button"
                  onClick={() => setQueuedFiles([])}
                  className="vp-btn vp-btn-secondary h-7 px-2.5 text-[11px]"
                >
                  Xóa hết hàng đợi
                </button>
              </div>

              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {queuedFiles.map((item) => (
                  <div
                    key={item.id}
                    className="border-2 p-3 flex items-start justify-between gap-3 bg-[var(--surface-panel)]"
                    style={{
                      borderColor:
                        item.status === 'valid'
                          ? 'var(--callout-success-border)'
                          : 'var(--callout-danger-border)',
                    }}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        {item.status === 'valid' ? (
                          <CheckCircle2
                            className="w-4 h-4 shrink-0 text-[var(--callout-success-border)]"
                            aria-hidden="true"
                          />
                        ) : (
                          <AlertCircle
                            className="w-4 h-4 shrink-0 text-[var(--callout-danger-border)]"
                            aria-hidden="true"
                          />
                        )}
                        <span className="font-mono text-xs font-bold text-[var(--text-primary)] truncate">
                          {item.filename}
                        </span>
                        <span className="font-mono text-[10px] text-[var(--text-muted)] shrink-0">
                          ({Math.max(1, Math.round(item.sizeBytes / 1024))} KB)
                        </span>
                      </div>

                      {item.status === 'valid' ? (
                        <p className="text-xs text-[var(--text-secondary)]">
                          Tìm thấy <strong>{item.decks.length}</strong> bộ đề ·{' '}
                          <strong>{item.questionCount}</strong> câu hỏi
                          {item.decks.length <= 3 &&
                            ` (${item.decks.map((d) => d.title).join(', ')})`}
                        </p>
                      ) : (
                        <p className="text-xs text-[var(--accent-danger)] font-semibold">
                          {item.error}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setQueuedFiles((prev) =>
                          prev.filter((f) => f.id !== item.id),
                        )
                      }
                      aria-label={`Xóa file ${item.filename} khỏi hàng đợi`}
                      className="vp-btn vp-btn-secondary w-8 h-8 p-0 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="vp-btn vp-btn-secondary h-10 px-4 text-xs sm:text-sm"
                >
                  <FileUp className="w-4 h-4" aria-hidden="true" />
                  <span>Thêm file nữa</span>
                </button>
                <button
                  type="button"
                  disabled={validFiles.length === 0}
                  onClick={handleConfirmImportFiles}
                  className="vp-btn vp-btn-primary h-10 px-5 text-xs sm:text-sm"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>
                    Nạp {totalQueuedDecks} bộ đề ({totalQueuedQuestions} câu)
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE 2: Paste Raw JSON */}
      {mode === 'paste' && (
        <div className="vp-card p-5 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="json-paste-input"
              className="block text-xs font-bold text-[var(--text-secondary)]"
            >
              Dán mã JSON bộ đề vào đây
            </label>
            <textarea
              id="json-paste-input"
              rows={12}
              value={jsonText}
              onChange={(e) => {
                setJsonText(e.target.value);
                if (pasteError) setPasteError(null);
              }}
              placeholder='{\n  "title": "Đề ôn tập...",\n  "questions": [ ... ]\n}'
              className="vp-input w-full p-3 font-mono text-xs leading-relaxed resize-y"
            />
          </div>

          {pasteError && (
            <div className="vp-callout vp-callout-danger text-xs font-semibold">
              {pasteError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={!jsonText.trim()}
              onClick={() => {
                setJsonText('');
                setPasteError(null);
              }}
              className="vp-btn vp-btn-secondary h-10 px-4 text-xs"
            >
              Xóa trắng
            </button>
            <button
              type="button"
              disabled={!jsonText.trim()}
              onClick={handleImportPaste}
              className="vp-btn vp-btn-primary h-10 px-5 text-xs sm:text-sm"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>Kiểm tra &amp; Lưu bộ đề</span>
            </button>
          </div>
        </div>
      )}

      {/* Prompt Helper Strip */}
      <div className="vp-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-sm font-bold text-[var(--text-primary)]">
            Prompt chuẩn chuyển đổi tài liệu mọi môn sang JSON
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-[var(--text-secondary)]">
            Dùng prompt mẫu để tạo nhanh đề trắc nghiệm cho bất kỳ môn học nào rồi nạp hàng loạt vào PHDLAB.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenPromptGuide}
            className="vp-btn vp-btn-secondary h-9 px-3 text-xs"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Xem hướng dẫn</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="vp-btn vp-btn-lime h-9 px-3 text-xs"
          >
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{copied ? 'Đã chép!' : 'Chép Prompt'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
