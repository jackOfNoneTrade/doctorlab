import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  Clock,
  Download,
  FileUp,
  FolderOpen,
  FolderPlus,
  Pencil,
  Play,
  RotateCcw,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type { Deck, MistakeRecord, Subject, SubjectAccent } from '../types/quiz';
import {
  buildMistakeBankDeck,
  buildTagDeck,
  collectTagsFromDecks,
  getStableQuestionId,
} from '../utils/quizLogic';

interface DashboardViewProps {
  subjects: Subject[];
  decks: Deck[];
  mistakeBank: Record<string, MistakeRecord>;
  onOpenSubject: (subjectId: string) => void;
  onOpenAllLibrary: () => void;
  onCreateSubject: () => void;
  onEditSubject: (subject: Subject) => void;
  onDeleteSubject: (subject: Subject) => void;
  onImportForSubject: (subjectId?: string) => void;
  onOpenDeckConfig: (deck: Deck) => void;
  onEditDeck: (deck: Deck) => void;
  onExportAll: () => void;
}

const ACCENT_HEX: Record<SubjectAccent, string> = {
  blue: '#245BB5',
  sage: '#3F6E58',
  amber: '#B7791F',
  violet: '#6B4E9B',
  rose: '#B4434A',
  slate: '#4A5568',
};

function formatRelativeTime(ts?: number): string {
  if (!ts) return 'Chưa mở';
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return 'Vừa xong';
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} giờ trước`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay} ngày trước`;
  return new Date(ts).toLocaleDateString('vi-VN');
}

export function DashboardView({
  subjects,
  decks,
  mistakeBank,
  onOpenSubject,
  onOpenAllLibrary,
  onCreateSubject,
  onEditSubject,
  onDeleteSubject,
  onImportForSubject,
  onOpenDeckConfig,
  onEditDeck,
  onExportAll,
}: DashboardViewProps) {
  const [search, setSearch] = useState('');
  const [selectedSubjectTag, setSelectedSubjectTag] = useState('');

  const activeMistakeIds = useMemo(
    () =>
      new Set(
        Object.values(mistakeBank)
          .filter((m) => !m.mastered)
          .map((m) => m.questionId),
      ),
    [mistakeBank],
  );

  const globalMistakeDeck = useMemo(
    () => buildMistakeBankDeck(decks, mistakeBank, false),
    [decks, mistakeBank],
  );

  const totalQuestions = useMemo(
    () => decks.reduce((sum, d) => sum + d.questions.length, 0),
    [decks],
  );

  const subjectCards = useMemo(() => {
    const sorted = [...subjects].sort(
      (a, b) => (b.lastAccessedAt || b.createdAt) - (a.lastAccessedAt || a.createdAt),
    );
    return sorted.map((subject) => {
      const subDecks = decks.filter((d) => d.subjectId === subject.id);
      const qCount = subDecks.reduce((s, d) => s + d.questions.length, 0);
      const completedCount = subDecks.filter((d) => d.bestScore !== null).length;
      const scored = subDecks.filter((d) => d.bestScore !== null);
      const avgScore =
        scored.length > 0
          ? scored.reduce((s, d) => s + (d.bestScore ?? 0), 0) / scored.length
          : null;

      let mistakeCount = 0;
      const seenQ = new Set<string>();
      for (const d of subDecks) {
        d.questions.forEach((q, idx) => {
          const qid = getStableQuestionId(d.id, q, idx);
          if (activeMistakeIds.has(qid) && !seenQ.has(qid)) {
            seenQ.add(qid);
            mistakeCount++;
          }
        });
      }

      return {
        subject,
        deckCount: subDecks.length,
        qCount,
        completedCount,
        avgScore,
        mistakeCount,
      };
    });
  }, [activeMistakeIds, decks, subjects]);

  const allSubjectTags = useMemo(() => {
    const set = new Map<string, string>();
    for (const s of subjects) {
      for (const t of s.tags ?? []) {
        const key = t.toLowerCase();
        if (!set.has(key)) set.set(key, t);
      }
    }
    return [...set.values()];
  }, [subjects]);

  const filteredSubjectCards = useMemo(() => {
    const kw = search.trim().toLowerCase();
    const tagLower = selectedSubjectTag.trim().toLowerCase();
    return subjectCards.filter(({ subject }) => {
      if (
        tagLower &&
        !(subject.tags ?? []).some((t) => t.toLowerCase() === tagLower)
      ) {
        return false;
      }
      if (!kw) return true;
      return (
        subject.name.toLowerCase().includes(kw) ||
        subject.code.toLowerCase().includes(kw) ||
        subject.description.toLowerCase().includes(kw) ||
        (subject.tags ?? []).some((t) => t.toLowerCase().includes(kw))
      );
    });
  }, [search, selectedSubjectTag, subjectCards]);

  const recentDecks = useMemo(() => {
    return [...decks]
      .sort(
        (a, b) =>
          (b.lastStudiedAt ?? 0) - (a.lastStudiedAt ?? 0) ||
          b.createdAt - a.createdAt,
      )
      .slice(0, 6);
  }, [decks]);

  const topTags = useMemo(
    () => collectTagsFromDecks(decks).slice(0, 14),
    [decks],
  );

  const subjectById = useMemo(() => {
    const m = new Map<string, Subject>();
    subjects.forEach((s) => m.set(s.id, s));
    return m;
  }, [subjects]);

  return (
    <div className="space-y-6">
      {/* Workspace Hero */}
      <section className="vp-panel p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="vp-badge bg-[var(--accent-lime)] text-[var(--accent-lime-fg)] font-mono">
                PHDLAB · WORKSPACE
              </span>
              <span className="vp-badge font-mono">
                Ôn tập &amp; Luyện thi đa môn · Offline 100%
              </span>
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
              Bảng điều khiển học tập
            </h1>
            <p className="text-sm text-[var(--text-secondary)] max-w-2xl">
              Quản lý toàn bộ môn học, nạp nhiều file JSON đề thi cùng lúc, gắn tag linh hoạt và luyện thi tập trung theo chuẩn VanPhong.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
            <div className="border-2 border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 py-2 text-center tabular-nums">
              <div className="font-mono text-lg font-extrabold text-[var(--text-accent)]">
                {subjects.length}
              </div>
              <div className="text-[11px] font-semibold text-[var(--text-muted)]">
                Chủ đề
              </div>
            </div>
            <div className="border-2 border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 py-2 text-center tabular-nums">
              <div className="font-mono text-lg font-extrabold text-[var(--text-primary)]">
                {decks.length}
              </div>
              <div className="text-[11px] font-semibold text-[var(--text-muted)]">
                Bộ đề
              </div>
            </div>
            <div className="border-2 border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 py-2 text-center tabular-nums">
              <div className="font-mono text-lg font-extrabold text-[var(--accent-success)]">
                {totalQuestions}
              </div>
              <div className="text-[11px] font-semibold text-[var(--text-muted)]">
                Câu hỏi
              </div>
            </div>
            <div className="border-2 border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 py-2 text-center tabular-nums">
              <div className="font-mono text-lg font-extrabold text-[var(--accent-danger)]">
                {globalMistakeDeck.questions.length}
              </div>
              <div className="text-[11px] font-semibold text-[var(--text-muted)]">
                Sổ câu sai
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions Strip */}
        <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onCreateSubject}
            className="vp-btn vp-btn-primary h-9 px-3.5 text-xs sm:text-sm"
          >
            <FolderPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Tạo chủ đề mới</span>
          </button>

          <button
            type="button"
            onClick={() => onImportForSubject(undefined)}
            className="vp-btn vp-btn-lime h-9 px-3.5 text-xs sm:text-sm"
          >
            <FileUp className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Nạp nhiều file JSON</span>
          </button>

          <button
            type="button"
            onClick={onOpenAllLibrary}
            className="vp-btn vp-btn-secondary h-9 px-3.5 text-xs sm:text-sm"
          >
            <FolderOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Xem toàn bộ kho đề</span>
          </button>

          {globalMistakeDeck.questions.length > 0 && (
            <button
              type="button"
              onClick={() => onOpenDeckConfig(globalMistakeDeck)}
              className="vp-btn vp-btn-danger h-9 px-3.5 text-xs sm:text-sm"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Ôn {globalMistakeDeck.questions.length} câu sai</span>
            </button>
          )}

          <button
            type="button"
            onClick={onExportAll}
            disabled={decks.length === 0}
            className="vp-btn vp-btn-secondary h-9 px-3 text-xs ml-auto"
          >
            <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Sao lưu JSON</span>
          </button>
        </div>
      </section>

      {/* Section 1: Recent Subjects */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-extrabold text-[var(--text-primary)]">
              Chủ đề / Môn học gần đây
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Sắp xếp theo lần truy cập gần nhất. Chọn một chủ đề để vào kho đề riêng của môn đó.
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm chủ đề, mã môn, tag..."
              className="vp-input w-full h-9 pl-9 pr-8 text-xs sm:text-sm"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Xóa tìm kiếm chủ đề"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)]"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Subject Tag Quick Filter */}
        {allSubjectTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-mono text-[var(--text-muted)] mr-1">
              Lọc tag:
            </span>
            <button
              type="button"
              onClick={() => setSelectedSubjectTag('')}
              className={`px-2 py-0.5 text-xs font-mono border ${
                !selectedSubjectTag
                  ? 'border-[var(--border-strong)] bg-[var(--accent-primary)] text-[var(--accent-cta-fg)] font-bold'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-panel)] text-[var(--text-secondary)]'
              }`}
            >
              Tất cả
            </button>
            {allSubjectTags.map((t) => {
              const active = selectedSubjectTag.toLowerCase() === t.toLowerCase();
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSelectedSubjectTag(active ? '' : t)}
                  className={`px-2 py-0.5 text-xs font-mono border ${
                    active
                      ? 'border-[var(--border-strong)] bg-[var(--accent-primary)] text-[var(--accent-cta-fg)] font-bold'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  #{t}
                </button>
              );
            })}
          </div>
        )}

        {filteredSubjectCards.length === 0 ? (
          <div className="vp-panel p-8 text-center space-y-3">
            <p className="font-heading text-base font-bold text-[var(--text-primary)]">
              Chưa tìm thấy chủ đề phù hợp
            </p>
            <button
              type="button"
              onClick={onCreateSubject}
              className="vp-btn vp-btn-primary h-9 px-4 text-xs"
            >
              <FolderPlus className="w-4 h-4" aria-hidden="true" />
              <span>Tạo chủ đề mới</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSubjectCards.map(
              ({
                subject,
                deckCount,
                qCount,
                completedCount,
                avgScore,
                mistakeCount,
              }) => {
                const accentHex = ACCENT_HEX[subject.accent] ?? ACCENT_HEX.blue;
                return (
                  <article
                    key={subject.id}
                    className="vp-card p-5 flex flex-col justify-between gap-4"
                    style={{ borderTopWidth: '5px', borderTopColor: accentHex }}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className="px-2 py-0.5 font-mono text-[11px] font-extrabold text-white border border-[var(--border-strong)]"
                            style={{ backgroundColor: accentHex }}
                          >
                            {subject.code}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--text-muted)]">
                            <Clock className="w-3 h-3" aria-hidden="true" />
                            {formatRelativeTime(subject.lastAccessedAt)}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onEditSubject(subject)}
                            title="Sửa chủ đề & tag"
                            aria-label={`Sửa chủ đề ${subject.name}`}
                            className="vp-btn vp-btn-secondary w-7 h-7 p-0"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSubject(subject)}
                            title="Xóa chủ đề"
                            aria-label={`Xóa chủ đề ${subject.name}`}
                            className="vp-btn vp-btn-secondary w-7 h-7 p-0 hover:bg-[var(--callout-danger-bg)]"
                          >
                            <Trash2
                              className="w-3.5 h-3.5 text-[var(--accent-danger)]"
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      </div>

                      <div>
                        <h3 className="font-heading text-base font-extrabold text-[var(--text-primary)] leading-snug">
                          {subject.name}
                        </h3>
                        {subject.examNote && (
                          <p className="mt-1 font-mono text-[11px] font-semibold text-[var(--text-accent)]">
                            {subject.examNote}
                          </p>
                        )}
                        {subject.description && (
                          <p className="mt-1 text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                            {subject.description}
                          </p>
                        )}
                      </div>

                      {(subject.tags ?? []).length > 0 && (
                        <div className="flex flex-wrap items-center gap-1">
                          {subject.tags.map((tag) => (
                            <span
                              key={tag}
                              className="px-1.5 py-0.5 text-[10px] font-mono border border-[var(--border-subtle)] bg-[var(--surface-panel)] text-[var(--text-muted)]"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="space-y-3">
                      <div className="pt-3 border-t border-[var(--border-subtle)] grid grid-cols-3 gap-2 text-center font-mono tabular-nums">
                        <div className="bg-[var(--surface-panel)] border border-[var(--border-subtle)] py-1.5 px-1">
                          <div className="text-xs font-extrabold text-[var(--text-primary)]">
                            {deckCount}
                          </div>
                          <div className="text-[10px] text-[var(--text-muted)]">
                            Bộ đề
                          </div>
                        </div>
                        <div className="bg-[var(--surface-panel)] border border-[var(--border-subtle)] py-1.5 px-1">
                          <div className="text-xs font-extrabold text-[var(--text-accent)]">
                            {qCount}
                          </div>
                          <div className="text-[10px] text-[var(--text-muted)]">
                            Câu hỏi
                          </div>
                        </div>
                        <div className="bg-[var(--surface-panel)] border border-[var(--border-subtle)] py-1.5 px-1">
                          <div
                            className="text-xs font-extrabold"
                            style={{
                              color:
                                mistakeCount > 0
                                  ? 'var(--accent-danger)'
                                  : avgScore !== null
                                    ? 'var(--accent-success)'
                                    : 'var(--text-muted)',
                            }}
                          >
                            {mistakeCount > 0
                              ? `${mistakeCount} sai`
                              : avgScore !== null
                                ? `${avgScore.toFixed(1)}đ`
                                : `${completedCount}/${deckCount}`}
                          </div>
                          <div className="text-[10px] text-[var(--text-muted)]">
                            {mistakeCount > 0
                              ? 'Sổ sai'
                              : avgScore !== null
                                ? 'TB điểm'
                                : 'Đã thi'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenSubject(subject.id)}
                          className="vp-btn vp-btn-primary flex-1 h-9 px-3 text-xs sm:text-sm"
                        >
                          <span>Mở chủ đề</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onImportForSubject(subject.id)}
                          title="Nạp file JSON thẳng vào chủ đề này"
                          className="vp-btn vp-btn-secondary h-9 px-2.5 text-xs shrink-0"
                        >
                          <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Nạp JSON</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              },
            )}
          </div>
        )}
      </section>

      {/* Section 2: Recently Studied / Added Decks */}
      {recentDecks.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-lg font-extrabold text-[var(--text-primary)]">
              Tiếp tục ôn tập nhanh
            </h2>
            <button
              type="button"
              onClick={onOpenAllLibrary}
              className="vp-btn vp-btn-secondary h-8 px-3 text-xs"
            >
              Xem tất cả ({decks.length})
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {recentDecks.map((deck) => {
              const subj = deck.subjectId
                ? subjectById.get(deck.subjectId)
                : undefined;
              return (
                <div
                  key={deck.id}
                  className="vp-card p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="vp-badge text-[var(--text-accent)]">
                        {subj ? subj.code : deck.subject}
                      </span>
                      <span className="text-[var(--text-muted)] tabular-nums">
                        {deck.bestScore !== null
                          ? `Cao nhất: ${deck.bestScore.toFixed(1)}/10`
                          : `${deck.questions.length} câu`}
                      </span>
                    </div>
                    <h3 className="font-heading text-sm font-extrabold text-[var(--text-primary)] line-clamp-2">
                      {deck.title}
                    </h3>
                    {(deck.tags ?? []).length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {(deck.tags ?? []).slice(0, 4).map((t) => (
                          <span
                            key={t}
                            className="px-1.5 py-0.5 text-[10px] font-mono bg-[var(--surface-panel)] border border-[var(--border-subtle)] text-[var(--text-muted)]"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenDeckConfig(deck)}
                      className="vp-btn vp-btn-primary flex-1 h-8 px-3 text-xs"
                    >
                      <Play className="w-3 h-3" aria-hidden="true" />
                      <span>Vào làm</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditDeck(deck)}
                      title="Sửa tên đề & tag"
                      className="vp-btn vp-btn-secondary h-8 px-2.5 text-xs shrink-0"
                    >
                      <Tag className="w-3 h-3" aria-hidden="true" />
                      <span>Sửa</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Section 3: Global Tag Quick-Drill */}
      {topTags.length > 0 && (
        <section className="vp-panel p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookMarked className="w-4 h-4 text-[var(--accent-primary)]" aria-hidden="true" />
              <h2 className="font-heading text-base font-extrabold text-[var(--text-primary)]">
                Luyện nhanh theo Tag toàn kho
              </h2>
            </div>
            <span className="text-xs font-mono text-[var(--text-muted)]">
              Bấm vào bất kỳ Tag nào để tạo phiên ôn tập tức thì
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {topTags.map((item) => (
              <button
                key={item.tag}
                type="button"
                onClick={() => onOpenDeckConfig(buildTagDeck(decks, item.tag))}
                className="vp-btn vp-btn-secondary h-8 px-2.5 text-xs font-mono"
              >
                <span>#{item.tag}</span>
                <span className="opacity-70 tabular-nums">
                  ({item.questionCount})
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
