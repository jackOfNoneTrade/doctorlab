import { useState } from 'react';
import { AlertTriangle, Calculator } from 'lucide-react';
import {
  calculateHarmonicFinal,
  calculateRequiredDtn,
  getHustLetterGrade,
} from '../utils/quizLogic';
import { loadSavedDNhom, saveDNhom } from '../utils/storage';

interface HarmonicSimulatorProps {
  dtnScore: number;
  allowEditDtn?: boolean;
}

const TARGET_GRADES = [
  { label: 'A+ (9.5)', score: 9.5 },
  { label: 'A (8.5)', score: 8.5 },
  { label: 'B+ (8.0)', score: 8.0 },
  { label: 'B (7.0)', score: 7.0 },
  { label: 'C+ (6.5)', score: 6.5 },
];

export function HarmonicSimulator({
  dtnScore,
  allowEditDtn = false,
}: HarmonicSimulatorProps) {
  const [dtn, setDtn] = useState<number>(
    Math.max(0, Math.min(10, Math.round(dtnScore * 100) / 100)),
  );
  const [dnhom, setDnhom] = useState<number>(() => loadSavedDNhom());

  const activeDtn = allowEditDtn ? dtn : dtnScore;
  const finalScore = calculateHarmonicFinal(activeDtn, dnhom);
  const grade = getHustLetterGrade(finalScore, activeDtn);

  const handleDNhomChange = (val: number) => {
    const clamped = Math.max(0, Math.min(10, Math.round(val * 10) / 10));
    setDnhom(clamped);
    saveDNhom(clamped);
  };

  return (
    <section
      aria-label="Bộ tính điểm Trung bình điều hòa cuối kỳ MI4090"
      className="vp-card p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2">
          <Calculator
            className="w-4 h-4 text-[var(--accent-primary)] shrink-0"
            aria-hidden="true"
          />
          <h2 className="font-heading text-base font-bold text-[var(--text-primary)]">
            Mô phỏng Điểm Cuối Kỳ MI4090 (Trung bình điều hòa)
          </h2>
        </div>
        <span className="font-mono text-xs px-2 py-0.5 border border-[var(--border-strong)] bg-[var(--surface-panel-alt)] text-[var(--text-secondary)]">
          ĐCK = 2 × DTN × DNhom / (DTN + DNhom)
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
        {/* DTN Box */}
        <div className="border-2 border-[var(--border-strong)] bg-[var(--surface-panel)] p-3.5 flex flex-col justify-between gap-2">
          <div className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
            Điểm Trắc Nghiệm (DTN)
          </div>
          {allowEditDtn ? (
            <div className="space-y-2">
              <input
                type="number"
                min={0}
                max={10}
                step={0.1}
                value={dtn}
                onChange={(e) => setDtn(parseFloat(e.target.value) || 0)}
                className="vp-input w-full h-9 px-2.5 font-mono text-lg font-bold tabular-nums"
              />
              <input
                type="range"
                min={0}
                max={10}
                step={0.1}
                value={dtn}
                onChange={(e) => setDtn(parseFloat(e.target.value))}
                className="w-full accent-[var(--accent-cta)] cursor-pointer"
                aria-label="Thanh trượt điểm DTN"
              />
            </div>
          ) : (
            <div className="font-mono text-3xl font-extrabold text-[var(--text-accent)] tabular-nums">
              {activeDtn.toFixed(2)}
              <span className="text-sm font-semibold text-[var(--text-muted)]">
                {' '}
                / 10
              </span>
            </div>
          )}
          <div className="text-[11px] text-[var(--text-muted)]">
            Điểm bài thi cá nhân (điểm liệt &lt; 3.0)
          </div>
        </div>

        {/* DNhom Slider Box */}
        <div className="border-2 border-[var(--border-strong)] bg-[var(--surface-panel)] p-3.5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="dnhom-input"
              className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]"
            >
              Điểm Nhóm (DNhom)
            </label>
            <input
              id="dnhom-input"
              type="number"
              min={0}
              max={10}
              step={0.1}
              value={dnhom}
              onChange={(e) =>
                handleDNhomChange(parseFloat(e.target.value) || 0)
              }
              className="vp-input w-20 h-8 px-2 font-mono text-sm font-bold text-right tabular-nums"
            />
          </div>
          <input
            type="range"
            min={0}
            max={10}
            step={0.1}
            value={dnhom}
            onChange={(e) => handleDNhomChange(parseFloat(e.target.value))}
            className="w-full accent-[var(--accent-cta)] cursor-pointer my-1"
            aria-label="Thanh trượt điểm nhóm DNhom"
          />
          <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span>Mặc định: 9.0</span>
            <div className="flex items-center gap-1">
              {[8.0, 8.5, 9.0, 9.5, 10.0].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => handleDNhomChange(v)}
                  className={`px-1.5 py-0.5 border text-[10px] font-mono font-bold ${
                    Math.abs(dnhom - v) < 0.01
                      ? 'border-[var(--border-strong)] bg-[var(--accent-lime)] text-[var(--accent-lime-fg)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]'
                  }`}
                >
                  {v.toFixed(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Harmonic Result Box */}
        <div
          className="border-2 border-[var(--border-strong)] p-3.5 flex flex-col justify-between gap-2"
          style={{
            backgroundColor: grade.failedByDiemLiet
              ? 'var(--callout-danger-bg)'
              : 'var(--callout-success-bg)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]">
              Điểm Cuối Kỳ (ĐCK)
            </span>
            <span
              className="px-2 py-0.5 border-2 border-[var(--border-strong)] font-mono text-xs font-extrabold"
              style={{
                backgroundColor: grade.failedByDiemLiet
                  ? 'var(--accent-danger)'
                  : 'var(--accent-lime)',
                color: grade.failedByDiemLiet
                  ? 'var(--accent-danger-fg)'
                  : 'var(--accent-lime-fg)',
              }}
            >
              Hạng {grade.letter} · GPA {grade.gpa4.toFixed(1)}
            </span>
          </div>
          <div className="font-mono text-3xl font-extrabold text-[var(--text-primary)] tabular-nums">
            {finalScore.toFixed(2)}
            <span className="text-sm font-semibold text-[var(--text-muted)]">
              {' '}
              / 10
            </span>
          </div>
          <div className="text-[11px] text-[var(--text-secondary)] tabular-nums">
            Công thức: 2 × {activeDtn.toFixed(2)} × {dnhom.toFixed(1)} / (
            {(activeDtn + dnhom).toFixed(2)})
          </div>
        </div>
      </div>

      {grade.failedByDiemLiet && (
        <div className="vp-callout vp-callout-danger flex items-start gap-2 text-xs sm:text-sm">
          <AlertTriangle
            className="w-4 h-4 shrink-0 mt-0.5 text-[var(--callout-danger-border)]"
            aria-hidden="true"
          />
          <span>
            <strong>Cảnh báo điểm liệt:</strong> DTN hiện tại ({activeDtn.toFixed(2)})
            dưới ngưỡng 3.0 theo quy chế HUST nên điểm học phần bị xếp loại <strong>F</strong> dù trung bình điều hòa có thể cao hơn.
          </span>
        </div>
      )}

      {/* Target DTN Reverse Lookup */}
      <div className="pt-2 border-t border-[var(--border-subtle)]">
        <div className="text-xs font-bold text-[var(--text-muted)] mb-2">
          Với DNhom = {dnhom.toFixed(1)}, mức DTN tối thiểu cần đạt để chốt mục tiêu:
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {TARGET_GRADES.map((t) => {
            const req = calculateRequiredDtn(t.score, dnhom);
            const reached = req !== null && activeDtn >= req;
            return (
              <div
                key={t.label}
                className="border border-[var(--border-strong)] px-2.5 py-1.5 text-center"
                style={{
                  backgroundColor: reached
                    ? 'var(--callout-success-bg)'
                    : 'var(--surface-panel-alt)',
                }}
              >
                <div className="text-[11px] font-bold text-[var(--text-secondary)]">
                  {t.label}
                </div>
                <div className="font-mono text-xs font-extrabold text-[var(--text-primary)] tabular-nums mt-0.5">
                  {req === null ? 'Không thể' : `DTN ≥ ${req.toFixed(2)}`}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
