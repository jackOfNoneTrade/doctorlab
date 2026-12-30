import { useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  FileJson,
  Save,
  Trash2,
} from 'lucide-react';
import type { Deck } from '../types/quiz';
import { parseDeckJson } from '../utils/quizLogic';

interface ImportViewProps {
  onImportDeck: (deck: Deck) => void;
  onCopyPrompt: () => Promise<boolean>;
  onOpenPromptGuide: () => void;
}

const PLACEHOLDER_JSON = `{
  "title": "Tên bộ đề (VD: Quiz Online 2 - Tư tưởng Hồ Chí Minh)",
  "subject": "Tên môn học (VD: Tư tưởng Hồ Chí Minh)",
  "description": "Mô tả ngắn...",
  "questions": [
    {
      "question": "Nội dung câu hỏi...",
      "type": "single",
      "options": ["Phương án A", "Phương án B", "Phương án C", "Phương án D"],
      "correct": [1],
      "explanation": "Giải thích ngắn gọn lý do chọn đáp án này."
    }
  ]
}`;

export function ImportView({
  onImportDeck,
  onCopyPrompt,
  onOpenPromptGuide,
}: ImportViewProps) {
  const [jsonText, setJsonText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCopy = async () => {
    const ok = await onCopyPrompt();
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleFileLoad = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = typeof ev.target?.result === 'string' ? ev.target.result : '';
      setJsonText(content);
      setError(null);
    };
    reader.onerror = () => {
      setError('Không thể đọc nội dung file đã chọn.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const deck = parseDeckJson(jsonText);
      onImportDeck(deck);
      setJsonText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Định dạng JSON không hợp lệ.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="pb-5 border-b border-slate-200">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Nạp bộ đề mới từ JSON
        </h1>
        <p className="mt-1.5 text-sm sm:text-base text-slate-600">
          Gửi đề thi (PDF, ảnh chụp, văn bản) cùng Prompt mẫu để xuất JSON chuẩn, sau đó dán vào khung bên dưới. Ứng dụng tự động lọc bỏ thẻ markdown <code className="font-mono text-xs">```json</code> nếu có.
        </p>
      </div>

      {/* Prompt Helper Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Prompt chuẩn chuyển đổi đề thi
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Hỗ trợ tự động phân loại câu 1 đáp án và nhiều đáp án kèm lời giải thích.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenPromptGuide}
            className="h-10 px-3.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            Xem chi tiết
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Đã sao chép</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Sao chép Prompt</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Import Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label
            htmlFor="json-deck-input"
            className="text-sm font-bold text-slate-900"
          >
            Dán mã JSON bộ đề vào đây
          </label>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs sm:text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <FileJson className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Chọn file .json</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileLoad}
            className="hidden"
            aria-label="Tải file JSON bộ đề"
          />
        </div>

        <textarea
          id="json-deck-input"
          value={jsonText}
          onChange={(e) => {
            setJsonText(e.target.value);
            if (error) setError(null);
          }}
          rows={13}
          spellCheck={false}
          placeholder={PLACEHOLDER_JSON}
          className="w-full p-4 rounded-lg border border-slate-300 bg-slate-50 font-mono text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 transition-colors resize-y leading-relaxed"
        />

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3.5 rounded-lg border border-rose-200 bg-rose-50 text-sm text-rose-800"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              setJsonText('');
              setError(null);
            }}
            disabled={!jsonText && !error}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Xóa trắng</span>
          </button>

          <button
            type="submit"
            className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Lưu vào Kho đề</span>
          </button>
        </div>
      </form>
    </div>
  );
}
