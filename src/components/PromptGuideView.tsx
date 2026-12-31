import { ArrowRight, Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { GEMINI_PROMPT } from '../data/sampleDeck';

interface PromptGuideViewProps {
  onCopyPrompt: () => Promise<boolean>;
  onGoToImport: () => void;
}

export function PromptGuideView({
  onCopyPrompt,
  onGoToImport,
}: PromptGuideViewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await onCopyPrompt();
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="vp-panel p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-[var(--text-primary)]">
            Prompt chuẩn chuyển đề thi sang JSON
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Sao chép đoạn prompt bên dưới và gửi kèm PDF, ảnh chụp hoặc Word để xuất JSON chuẩn nạp vào kho đề offline.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToImport}
          className="vp-btn vp-btn-primary h-10 px-4 text-xs sm:text-sm shrink-0 self-start sm:self-auto"
        >
          <span>Đi tới màn hình nạp JSON</span>
          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
        </button>
      </div>

      <ol className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <li className="vp-card p-4">
          <div className="font-mono text-xs font-bold text-[var(--text-accent)]">
            BƯỚC 01
          </div>
          <h2 className="mt-1 font-heading text-sm font-bold text-[var(--text-primary)]">
            Sao chép Prompt mẫu
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            Dán prompt cùng file đề thi gốc để AI tự giải và phân loại câu đơn / nhiều đáp án.
          </p>
        </li>
        <li className="vp-card p-4">
          <div className="font-mono text-xs font-bold text-[var(--text-accent)]">
            BƯỚC 02
          </div>
          <h2 className="mt-1 font-heading text-sm font-bold text-[var(--text-primary)]">
            Lấy khối mã JSON
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            Sao chép toàn bộ khối kết quả JSON (ứng dụng tự lọc thẻ{' '}
            <code className="font-mono text-xs">```json</code>).
          </p>
        </li>
        <li className="vp-card p-4">
          <div className="font-mono text-xs font-bold text-[var(--text-accent)]">
            BƯỚC 03
          </div>
          <h2 className="mt-1 font-heading text-sm font-bold text-[var(--text-primary)]">
            Lưu vĩnh viễn vào Kho đề
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            Dán vào mục Nạp JSON để luyện thi thử có giờ, tính ĐCK điều hòa và ôn lại riêng các câu sai.
          </p>
        </li>
      </ol>

      <div className="vp-card overflow-hidden">
        <div className="px-4 py-3 border-b-2 border-[var(--border-strong)] flex items-center justify-between gap-3 bg-[var(--surface-panel-alt)]">
          <span className="font-mono text-xs sm:text-sm font-bold text-[var(--text-primary)]">
            Nội dung Prompt chuẩn (JSON Schema)
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="vp-btn vp-btn-primary h-8 px-3 text-xs shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Đã sao chép</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Sao chép Prompt</span>
              </>
            )}
          </button>
        </div>

        <pre className="p-4 text-xs sm:text-sm font-mono text-[var(--text-primary)] bg-[var(--surface-code)] overflow-x-auto whitespace-pre-wrap leading-relaxed vp-scrollbar">
          {GEMINI_PROMPT}
        </pre>
      </div>
    </div>
  );
}
