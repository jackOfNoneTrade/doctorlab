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
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Prompt chuẩn chuyển đề thi sang JSON
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-slate-600">
            Sao chép đoạn prompt bên dưới và gửi kèm tài liệu đề thi (PDF, ảnh chụp, Word) để xuất JSON chuẩn nạp vào ứng dụng.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToImport}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <span>Đi tới màn hình nạp JSON</span>
          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
        </button>
      </div>

      {/* 3-step concise workflow */}
      <ol className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <li className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-semibold text-blue-600 tabular-nums">Bước 01</div>
          <h2 className="mt-1.5 text-sm font-bold text-slate-900">Sao chép Prompt mẫu</h2>
          <p className="mt-1 text-sm text-slate-600 leading-relaxed">
            Dán prompt cùng file PDF, ảnh chụp hoặc nội dung đề thi gốc để AI tự giải và phân loại câu đơn / nhiều đáp án.
          </p>
        </li>
        <li className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-semibold text-blue-600 tabular-nums">Bước 02</div>
          <h2 className="mt-1.5 text-sm font-bold text-slate-900">Lấy khối mã JSON</h2>
          <p className="mt-1 text-sm text-slate-600 leading-relaxed">
            Sao chép toàn bộ khối kết quả JSON (ứng dụng sẽ tự động lọc sạch thẻ <code className="font-mono text-xs">```json</code> nếu có).
          </p>
        </li>
        <li className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-semibold text-blue-600 tabular-nums">Bước 03</div>
          <h2 className="mt-1.5 text-sm font-bold text-slate-900">Lưu vĩnh viễn vào Kho đề</h2>
          <p className="mt-1 text-sm text-slate-600 leading-relaxed">
            Dán vào mục Nạp đề mới để xáo câu hỏi, luyện thi thử thang điểm 10 và ôn lại riêng các câu sai.
          </p>
        </li>
      </ol>

      {/* Prompt Code Viewer */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
          <span className="text-sm font-semibold text-slate-800">
            Nội dung Prompt chuẩn (JSON Schema)
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-slate-900 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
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

        <pre className="p-5 text-xs sm:text-sm font-mono text-slate-800 overflow-x-auto whitespace-pre-wrap leading-relaxed bg-white">
          {GEMINI_PROMPT}
        </pre>
      </div>
    </div>
  );
}
