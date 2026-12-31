import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  Clock,
  Code2,
  Download,
  FileUp,
  Layers,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type { Deck, MistakeRecord, Subject } from '../types/quiz';
import {
  buildDesignUmlDeck,
  buildMistakeBankDeck,
  buildPart2Deck,
  buildTagDeck,
  buildTheoryAllDeck,
  buildTheoryMultiDeck,
  buildTheorySingleDeck,
  buildTopicDeck,
  collectTagsFromDecks,
  collectTopicsFromDecks,
  filterDecks,
  isTheoryDeck,
} from '../utils/quizLogic';
import { HarmonicSimulator } from './HarmonicSimulator';

type LibraryTab =
  | 'all'
  | 'theory'
  | 'topics'
  | 'tags'
  | 'part2'
  | 'design'
  | 'mistakes';

interface LibraryViewProps {
  subjects: Subject[];
  selectedSubjectId: string | null; // null = All Subjects
  decks: Deck[];
  mistakeBank: Record<string, MistakeRecord>;
  searchKeyword: string;
  onSelectSubject: (subjectId: string | null) => void;
  onBackToDashboard: () => void;
  onEditSubject: (subject: Subject) => void;
  onSearchChange: (value: string) => void;
  onOpenConfig: (deck: Deck) => void;
  onEditDeck: (deck: Deck) => void;
  onExportSingle: (deckId: string) => void;
  onExportAll: () => void;
  onImportBackup: (file: File) => void;
  onReloadBuiltIn: () => void;
  onClearMistakes: () => void;
  onRequestDelete: (deck: Deck) => void;
  onNavigateImport: (subjectId?: string) => void;
  onNavigatePrompt: () => void;
}

export function LibraryView({
  subjects,
  selectedSubjectId,
  decks,
  mistakeBank,
  searchKeyword,
  onSelectSubject,
  onBackToDashboard,
  onEditSubject,
  onSearchChange,
  onOpenConfig,
  onEditDeck,
  onExportSingle,
  onExportAll,
  onImportBackup,
  onReloadBuiltIn,
  onClearMistakes,
  onRequestDelete,
  onNavigateImport,
  onNavigatePrompt,
}: LibraryViewProps) {
  const [activeTab, setActiveTab] = useState<LibraryTab>('all');
  const [selectedTag, setSelectedTag] = useState('');
  const [showSimulator, setShowSimulator] = useState(false);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const activeSubject = useMemo(
    () =>
      selectedSubjectId
        ? subjects.find((s) => s.id === selectedSubjectId) ?? null
        : null,
    [selectedSubjectId, subjects],
  );

  const scopedDecks = useMemo(
    () =>
      selectedSubjectId
        ? decks.filter((d) => d.subjectId === selectedSubjectId)
        : decks,
    [decks, selectedSubjectId],
  );

  const theoryDecks = useMemo(
    () => scopedDecks.filter((d) => isTheoryDeck(d)),
    [scopedDecks],
  );
  const regularDecks = useMemo(
    () => scopedDecks.filter((d) => !isTheoryDeck(d)),
    [scopedDecks],
  );

  const visibleAll = useMemo(
    () => filterDecks(scopedDecks, searchKeyword, selectedTag),
    [scopedDecks, searchKeyword, selectedTag],
  );
  const visibleRegular = useMemo(
    () => filterDecks(regularDecks, searchKeyword, selectedTag),
    [regularDecks, searchKeyword, selectedTag],
  );
  const visibleTheory = useMemo(
    () => filterDecks(theoryDecks, searchKeyword, selectedTag),
    [theoryDecks, searchKeyword, selectedTag],
  );

  const topics = useMemo(
    () => collectTopicsFromDecks(scopedDecks),
    [scopedDecks],
  );
  const tagsSummary = useMemo(
    () => collectTagsFromDecks(scopedDecks),
    [scopedDecks],
  );
  const part2Deck = useMemo(() => buildPart2Deck(scopedDecks), [scopedDecks]);
  const designUmlDeck = useMemo(
    () => buildDesignUmlDeck(scopedDecks),
    [scopedDecks],
  );
  const theoryAllDeck = useMemo(
    () => buildTheoryAllDeck(scopedDecks),
    [scopedDecks],
  );
  const theoryMultiDeck = useMemo(
    () => buildTheoryMultiDeck(scopedDecks),
    [scopedDecks],
  );
  const theorySingleDeck = useMemo(
    () => buildTheorySingleDeck(scopedDecks),
    [scopedDecks],
  );
  const activeMistakesDeck = useMemo(
    () => buildMistakeBankDeck(scopedDecks, mistakeBank, false),
    [scopedDecks, mistakeBank],
  );
  const allMistakesCount = useMemo(
    () => Object.values(mistakeBank).length,
    [mistakeBank],
  );

  const totalQuestions = scopedDecks.reduce(
    (sum, d) => sum + d.questions.length,
    0,
  );
  const completedCount = scopedDecks.filter((d) => d.bestScore !== null).length;
  const hasBuiltInInScope =
    selectedSubjectId === 'mi4090' ||
    selectedSubjectId === 'tthcm' ||
    (selectedSubjectId === null && scopedDecks.some((d) => d.builtIn));
  const showHarmonicToggle = Boolean(activeSubject?.enableHarmonicCalc);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportBackup(file);
      e.target.value = '';
    }
  };

  const tabs: Array<{
    id: LibraryTab;
    label: string;
    count?: number;
    badgeText?: string;
    visible: boolean;
  }> = [
    {
      id: 'all',
      label: activeSubject ? `Bộ đề ${activeSubject.code}` : 'Tất cả bộ đề',
      count: scopedDecks.length,
      visible: true,
    },
    {
      id: 'theory',
      label: 'Ôn Lý thuyết',
      badgeText: `${theoryDecks.length} Đề · ${theoryAllDeck.questions.length} câu`,
      visible: theoryDecks.length > 0,
    },
    {
      id: 'topics',
      label: 'Theo Chủ đề con',
      count: topics.length,
      visible: topics.length > 0,
    },
    {
      id: 'tags',
      label: 'Luyện theo Tag',
      count: tagsSummary.length,
      visible: tagsSummary.length > 0,
    },
    {
      id: 'part2',
      label: 'Nhiều đáp án',
      count: part2Deck.questions.length,
      visible: part2Deck.questions.length > 0,
    },
    {
      id: 'design',
      label: 'Thiết kế & UML',
      count: designUmlDeck.questions.length,
      visible: designUmlDeck.questions.length > 0,
    },
    {
      id: 'mistakes',
      label: 'Sổ câu sai',
      count: activeMistakesDeck.questions.length,
      visible: true,
    },
  ];

  const visibleTabs = tabs.filter((t) => t.visible);
  const effectiveTab = visibleTabs.some((t) => t.id === activeTab)
    ? activeTab
    : 'all';

  const subjectById = useMemo(() => {
    const m = new Map<string, Subject>();
    subjects.forEach((s) => m.set(s.id, s));
    return m;
  }, [subjects]);

  const renderDeckGrid = (list: Deck[]) => {
    if (list.length === 0) {
      return (
        <div className="vp-panel p-8 text-center space-y-3">
          <p className="font-heading text-base font-bold text-[var(--text-primary)]">
            {searchKeyword || selectedTag
              ? 'Không tìm thấy bộ đề khớp với bộ lọc hiện tại'
              : 'Chủ đề này chưa có bộ đề nào'}
          </p>
          <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
            {searchKeyword || selectedTag
              ? 'Hãy thử từ khóa khác hoặc xóa bộ lọc Tag.'
              : 'Bạn có thể kéo thả nhiều file JSON cùng lúc vào chủ đề này ngay bây giờ.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            {searchKeyword || selectedTag ? (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  setSelectedTag('');
                }}
                className="vp-btn vp-btn-secondary h-9 px-4 text-xs"
              >
                Xóa bộ lọc
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onNavigateImport(selectedSubjectId ?? undefined)
                }
                className="vp-btn vp-btn-primary h-9 px-4 text-xs"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Nạp nhiều file JSON</span>
              </button>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {list.map((deck) => {
          const part2Count = deck.questions.filter(
            (q) => q.part === 2 || q.type === 'multiple' || q.correct.length > 1,
          ).length;
          const part1Count = deck.questions.length - part2Count;
          const theory = isTheoryDeck(deck);
          const subj = deck.subjectId ? subjectById.get(deck.subjectId) : null;
          const deckTags = deck.tags ?? [];

          return (
            <article
              key={deck.id}
              className="vp-card p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="vp-badge font-mono text-[11px] text-[var(--text-accent)]">
                      {deck.examId
                        ? deck.examId.toUpperCase()
                        : subj
                          ? subj.code
                          : deck.subject}
                    </span>
                    {theory && (
                      <span className="vp-badge bg-[var(--callout-example-bg)] border-[var(--callout-example-border)] font-mono text-[11px] font-bold">
                        Lý thuyết · {part1Count} P1 + {part2Count} P2
                      </span>
                    )}
                  </div>
                  {deck.durationMinutes && (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[var(--text-muted)] tabular-nums">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      {deck.durationMinutes}p
                    </span>
                  )}
                </div>

                <h2 className="mt-2.5 font-heading text-base font-extrabold text-[var(--text-primary)] leading-snug">
                  {deck.title}
                </h2>

                <p className="mt-1.5 text-xs sm:text-sm text-[var(--text-secondary)] line-clamp-3 leading-relaxed">
                  {deck.description || 'Chưa có mô tả.'}
                </p>

                {deck.focus && (
                  <p className="mt-2 text-[11px] font-mono text-[var(--text-muted)] border-l-2 border-[var(--accent-primary)] pl-2 line-clamp-2">
                    Trọng tâm: {deck.focus}
                  </p>
                )}

                {deckTags.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1">
                    {deckTags.slice(0, 5).map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          setSelectedTag(
                            selectedTag.toLowerCase() === tag.toLowerCase()
                              ? ''
                              : tag,
                          )
                        }
                        className="px-1.5 py-0.5 text-[10px] font-mono border border-[var(--border-subtle)] bg-[var(--surface-panel)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs font-mono text-[var(--text-muted)] tabular-nums">
                  <span>
                    {part1Count > 0 && part2Count > 0
                      ? `${part1Count} P.I + ${part2Count} P.II`
                      : `${deck.questions.length} câu`}
                  </span>
                  <span>
                    {deck.bestScore !== null ? (
                      <>
                        Cao nhất:{' '}
                        <strong className="text-[var(--accent-success)] font-bold">
                          {deck.bestScore.toFixed(1)}/10
                        </strong>
                      </>
                    ) : (
                      <span>Chưa thi</span>
                    )}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenConfig(deck)}
                    className="vp-btn vp-btn-primary flex-1 h-9 px-3 text-xs sm:text-sm"
                  >
                    <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Ôn tập / Thi</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onEditDeck(deck)}
                    aria-label={`Chỉnh sửa tên và tag cho bộ đề ${deck.title}`}
                    title="Sửa đề & gắn Tag"
                    className="vp-btn vp-btn-secondary w-9 h-9 p-0 shrink-0"
                  >
                    <Tag className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onExportSingle(deck.id)}
                    aria-label={`Xuất file JSON cho bộ đề ${deck.title}`}
                    title="Xuất file JSON"
                    className="vp-btn vp-btn-secondary w-9 h-9 p-0 shrink-0"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                  </button>

                  {!deck.builtIn && (
                    <button
                      type="button"
                      onClick={() => onRequestDelete(deck)}
                      aria-label={`Xóa bộ đề ${deck.title}`}
                      title="Xóa bộ đề"
                      className="vp-btn vp-btn-secondary w-9 h-9 p-0 shrink-0 hover:bg-[var(--callout-danger-bg)]"
                    >
                      <Trash2
                        className="w-4 h-4 text-[var(--accent-danger)]"
                        aria-hidden="true"
                      />
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Subject Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="vp-btn vp-btn-secondary h-9 px-3 text-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Dashboard</span>
          </button>

          <select
            aria-label="Chuyển chủ đề / môn học"
            value={selectedSubjectId ?? '__all__'}
            onChange={(e) => {
              const v = e.target.value;
              onSelectSubject(v === '__all__' ? null : v);
              setSelectedTag('');
            }}
            className="vp-input h-9 px-2.5 text-xs sm:text-sm font-bold"
          >
            <option value="__all__">Tất cả chủ đề ({decks.length} đề)</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                [{s.code}] {s.name}
              </option>
            ))}
          </select>

          {activeSubject && (
            <button
              type="button"
              onClick={() => onEditSubject(activeSubject)}
              className="vp-btn vp-btn-secondary h-9 px-3 text-xs"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sửa chủ đề</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => onNavigateImport(selectedSubjectId ?? undefined)}
          className="vp-btn vp-btn-lime h-9 px-3.5 text-xs"
        >
          <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            Nạp nhiều JSON{activeSubject ? ` vào ${activeSubject.code}` : ''}
          </span>
        </button>
      </div>

      {/* Subject Hero Banner Panel */}
      <section className="vp-panel p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="vp-badge bg-[var(--accent-lime)] text-[var(--accent-lime-fg)] font-mono">
              {activeSubject ? activeSubject.code : 'PHDLAB · TOÀN BỘ KHO'}
            </span>
            {activeSubject?.examNote && (
              <span className="vp-badge font-mono">{activeSubject.examNote}</span>
            )}
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            {activeSubject ? activeSubject.name : 'Toàn bộ kho đề PHDLAB'}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-2xl">
            {activeSubject?.description ||
              'Luyện tập trắc nghiệm 1 đáp án & nhiều đáp án, gắn tag linh hoạt, bấm giờ thi thử và ôn lại câu sai.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="border-2 border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 py-2 text-center tabular-nums">
            <div className="font-mono text-lg font-extrabold text-[var(--text-accent)]">
              {totalQuestions}
            </div>
            <div className="text-[11px] font-semibold text-[var(--text-muted)]">
              Tổng câu
            </div>
          </div>
          <div className="border-2 border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 py-2 text-center tabular-nums">
            <div className="font-mono text-lg font-extrabold text-[var(--accent-success)]">
              {completedCount}/{scopedDecks.length}
            </div>
            <div className="text-[11px] font-semibold text-[var(--text-muted)]">
              Đề đã thi
            </div>
          </div>
          {showHarmonicToggle && (
            <button
              type="button"
              onClick={() => setShowSimulator((s) => !s)}
              className={`vp-btn h-12 px-3.5 text-xs ${
                showSimulator ? 'vp-btn-lime' : 'vp-btn-secondary'
              }`}
            >
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Tính ĐCK điều hòa</span>
            </button>
          )}
        </div>
      </section>

      {showHarmonicToggle && showSimulator && (
        <HarmonicSimulator dtnScore={8.0} allowEditDtn />
      )}

      {/* Smart Category Tabs */}
      <div
        role="tablist"
        aria-label="Phân loại kho luyện tập"
        className="flex flex-wrap items-center gap-2 border-b-2 border-[var(--border-strong)] pb-3"
      >
        {visibleTabs.map((tab) => {
          const active = effectiveTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`vp-btn h-9 px-3.5 text-xs sm:text-sm ${
                active ? 'vp-btn-primary' : 'vp-btn-secondary'
              }`}
            >
              <span>{tab.label}</span>
              {(tab.badgeText || typeof tab.count === 'number') && (
                <span
                  className="font-mono text-[11px] px-1.5 py-0.2 border border-current/30 tabular-nums"
                  style={
                    tab.id === 'mistakes' && (tab.count ?? 0) > 0 && !active
                      ? {
                          backgroundColor: 'var(--callout-danger-bg)',
                          color: 'var(--accent-danger)',
                        }
                      : tab.id === 'theory' && !active
                        ? {
                            backgroundColor: 'var(--callout-example-bg)',
                            color: 'var(--text-primary)',
                          }
                        : undefined
                  }
                >
                  {tab.badgeText ?? tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Search & Global Backup Toolbar */}
      <div className="space-y-2.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <label htmlFor="deck-search" className="sr-only">
              Tìm kiếm tên đề, trọng tâm, tag
            </label>
            <Search
              className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="deck-search"
              type="text"
              value={searchKeyword}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Tìm theo tên đề, trọng tâm, tag..."
              className="vp-input w-full h-10 pl-9 pr-8 text-sm"
            />
            {searchKeyword && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasBuiltInInScope && (
              <button
                type="button"
                onClick={onReloadBuiltIn}
                title="Đồng bộ lại các bộ đề mặc định (MI4090 & TTHCM) mà không xóa đề tự nhập, tag hay điểm cao nhất"
                className="vp-btn vp-btn-secondary h-9 px-3 text-xs"
              >
                <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Đồng bộ đề mặc định</span>
              </button>
            )}

            <button
              type="button"
              onClick={onExportAll}
              disabled={decks.length === 0}
              className="vp-btn vp-btn-secondary h-9 px-3 text-xs"
            >
              <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Sao lưu JSON</span>
            </button>

            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="vp-btn vp-btn-secondary h-9 px-3 text-xs"
            >
              <FileUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Khôi phục file</span>
            </button>
            <input
              ref={backupInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Chọn file sao lưu JSON"
            />

            <button
              type="button"
              onClick={onNavigatePrompt}
              className="md:hidden vp-btn vp-btn-secondary h-9 px-3 text-xs"
            >
              Prompt mẫu
            </button>
          </div>
        </div>

        {/* Inline Tag Filter Bar (when viewing decks) */}
        {(effectiveTab === 'all' || effectiveTab === 'theory') &&
          tagsSummary.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-mono text-[var(--text-muted)] mr-1">
                Lọc Tag:
              </span>
              <button
                type="button"
                onClick={() => setSelectedTag('')}
                className={`px-2 py-0.5 text-xs font-mono border ${
                  !selectedTag
                    ? 'border-[var(--border-strong)] bg-[var(--accent-primary)] text-[var(--accent-cta-fg)] font-bold'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-panel)] text-[var(--text-secondary)]'
                }`}
              >
                Tất cả
              </button>
              {tagsSummary.slice(0, 14).map((item) => {
                const active =
                  selectedTag.toLowerCase() === item.tag.toLowerCase();
                return (
                  <button
                    key={item.tag}
                    type="button"
                    onClick={() => setSelectedTag(active ? '' : item.tag)}
                    className={`px-2 py-0.5 text-xs font-mono border ${
                      active
                        ? 'border-[var(--border-strong)] bg-[var(--accent-primary)] text-[var(--accent-cta-fg)] font-bold'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    #{item.tag} ({item.deckCount})
                  </button>
                );
              })}
            </div>
          )}
      </div>

      {/* TAB: All Decks in Subject */}
      {effectiveTab === 'all' && (
        <div className="space-y-6">
          {visibleAll.length === 0 ? (
            renderDeckGrid([])
          ) : theoryDecks.length > 0 && regularDecks.length > 0 ? (
            <>
              {visibleRegular.length > 0 && (
                <section className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                    <div className="flex items-center gap-2">
                      <Code2
                        className="w-4 h-4 text-[var(--accent-primary)] shrink-0"
                        aria-hidden="true"
                      />
                      <h2 className="font-heading text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
                        Đề Thực chiến &amp; Tổng hợp
                      </h2>
                    </div>
                    <span className="vp-badge font-mono text-[11px] tabular-nums">
                      {visibleRegular.length} đề ·{' '}
                      {visibleRegular.reduce((s, d) => s + d.questions.length, 0)}{' '}
                      câu
                    </span>
                  </div>
                  {renderDeckGrid(visibleRegular)}
                </section>
              )}

              {visibleTheory.length > 0 && (
                <section className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                    <div className="flex items-center gap-2">
                      <BookOpen
                        className="w-4 h-4 text-[var(--accent-primary)] shrink-0"
                        aria-hidden="true"
                      />
                      <h2 className="font-heading text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
                        Đề Ôn Lý thuyết Chuyên sâu
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('theory')}
                      className="vp-btn vp-btn-secondary h-7 px-2.5 text-[11px]"
                    >
                      Mở góc Ôn Lý thuyết
                    </button>
                  </div>
                  {renderDeckGrid(visibleTheory)}
                </section>
              )}
            </>
          ) : (
            renderDeckGrid(visibleAll)
          )}
        </div>
      )}

      {/* TAB: Theory Review */}
      {effectiveTab === 'theory' && (
        <div className="space-y-5">
          <div className="vp-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <span className="vp-badge bg-[var(--callout-example-bg)] border-[var(--callout-example-border)]">
                  Ôn Lý thuyết · {theoryDecks.length} Đề ·{' '}
                  {theoryAllDeck.questions.length} câu
                </span>
                <h2 className="font-heading text-xl font-extrabold text-[var(--text-primary)]">
                  Kho Ôn Lý thuyết Chuyên sâu
                </h2>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  Gồm câu trắc nghiệm 1 đáp án và chọn nhiều đáp án kèm gợi ý L1–L2 và giải thích chi tiết từng phương án.
                </p>
              </div>
              <div className="border-2 border-[var(--border-strong)] bg-[var(--surface-panel-alt)] px-5 py-3 text-center tabular-nums">
                <div className="font-mono text-3xl font-extrabold text-[var(--text-accent)]">
                  {theoryAllDeck.questions.length}
                </div>
                <div className="text-xs font-semibold text-[var(--text-muted)]">
                  {theorySingleDeck.questions.length} P1 +{' '}
                  {theoryMultiDeck.questions.length} P2
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={theoryAllDeck.questions.length === 0}
                onClick={() => onOpenConfig(theoryAllDeck)}
                className="vp-btn vp-btn-primary h-10 px-4 text-xs sm:text-sm"
              >
                <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Ôn trọn {theoryAllDeck.questions.length} câu Lý thuyết</span>
              </button>
              <button
                type="button"
                disabled={theoryMultiDeck.questions.length === 0}
                onClick={() => onOpenConfig(theoryMultiDeck)}
                className="vp-btn vp-btn-lime h-10 px-4 text-xs sm:text-sm"
              >
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Chỉ {theoryMultiDeck.questions.length} câu Nhiều đáp án</span>
              </button>
              <button
                type="button"
                disabled={theorySingleDeck.questions.length === 0}
                onClick={() => onOpenConfig(theorySingleDeck)}
                className="vp-btn vp-btn-secondary h-10 px-4 text-xs sm:text-sm"
              >
                <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Chỉ {theorySingleDeck.questions.length} câu Trắc nghiệm</span>
              </button>
            </div>
          </div>

          {renderDeckGrid(visibleTheory)}
        </div>
      )}

      {/* TAB: Sub-Topics / Categories */}
      {effectiveTab === 'topics' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {topics.map((t) => (
            <article
              key={t.category}
              className="vp-card p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-accent)] font-bold">
                  <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>CHỦ ĐỀ CON</span>
                </div>
                <h2 className="mt-2 font-heading text-base font-extrabold text-[var(--text-primary)]">
                  {t.category}
                </h2>
                <p className="mt-1.5 text-xs font-mono text-[var(--text-muted)] tabular-nums">
                  Tổng {t.count} câu · {t.part1Count} Phần I · {t.part2Count} Phần II
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenConfig(buildTopicDeck(scopedDecks, t.category))}
                className="vp-btn vp-btn-primary h-9 w-full text-xs sm:text-sm"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Luyện chủ đề này</span>
              </button>
            </article>
          ))}
        </div>
      )}

      {/* TAB: Tag Drills */}
      {effectiveTab === 'tags' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {tagsSummary.map((item) => (
            <article
              key={item.tag}
              className="vp-card p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-1.5 font-mono text-sm font-extrabold text-[var(--text-accent)]">
                  <Tag className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>#{item.tag}</span>
                </div>
                <p className="mt-1 text-xs font-mono text-[var(--text-muted)] tabular-nums">
                  {item.questionCount} câu hỏi · xuất hiện trong {item.deckCount} bộ đề
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenConfig(buildTagDeck(scopedDecks, item.tag))}
                className="vp-btn vp-btn-primary h-9 w-full text-xs"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Luyện theo #{item.tag}</span>
              </button>
            </article>
          ))}
        </div>
      )}

      {/* TAB: Multi-Select Part II */}
      {effectiveTab === 'part2' && (
        <div className="vp-card p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <span className="vp-badge bg-[var(--callout-warning-bg)] border-[var(--callout-warning-border)]">
                Đấu trường Nhiều đáp án (A–F)
              </span>
              <h2 className="font-heading text-xl font-extrabold text-[var(--text-primary)]">
                Tổng ôn {part2Deck.questions.length} câu chọn nhiều đáp án
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Gom toàn bộ các câu chọn nhiều phương án đúng trong phạm vi hiện tại để luyện riêng phản xạ loại trừ.
              </p>
            </div>
            <div className="border-2 border-[var(--border-strong)] bg-[var(--surface-panel-alt)] px-5 py-3 text-center tabular-nums">
              <div className="font-mono text-3xl font-extrabold text-[var(--text-accent)]">
                {part2Deck.questions.length}
              </div>
              <div className="text-xs font-semibold text-[var(--text-muted)]">
                Câu nhiều đáp án
              </div>
            </div>
          </div>
          <button
            type="button"
            disabled={part2Deck.questions.length === 0}
            onClick={() => onOpenConfig(part2Deck)}
            className="vp-btn vp-btn-primary h-10 px-5 text-sm"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            <span>Bắt đầu luyện ({part2Deck.questions.length} câu)</span>
          </button>
        </div>
      )}

      {/* TAB: Design & UML */}
      {effectiveTab === 'design' && (
        <div className="vp-card p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <span className="vp-badge bg-[var(--callout-example-bg)] border-[var(--callout-example-border)]">
                Phân tích, Thiết kế SOLID &amp; UML
              </span>
              <h2 className="font-heading text-xl font-extrabold text-[var(--text-primary)]">
                Bộ luyện Thiết kế &amp; UML ({designUmlDeck.questions.length} câu)
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Tổng hợp toàn bộ câu Thiết kế OOP, nguyên lý SOLID, biểu đồ UML và ánh xạ kiến trúc mã nguồn.
              </p>
            </div>
            <div className="border-2 border-[var(--border-strong)] bg-[var(--surface-panel-alt)] px-5 py-3 text-center tabular-nums">
              <div className="font-mono text-3xl font-extrabold text-[var(--text-accent)]">
                {designUmlDeck.questions.length}
              </div>
              <div className="text-xs font-semibold text-[var(--text-muted)]">
                Câu Thiết kế &amp; UML
              </div>
            </div>
          </div>
          <button
            type="button"
            disabled={designUmlDeck.questions.length === 0}
            onClick={() => onOpenConfig(designUmlDeck)}
            className="vp-btn vp-btn-primary h-10 px-5 text-sm"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            <span>Bắt đầu luyện ({designUmlDeck.questions.length} câu)</span>
          </button>
        </div>
      )}

      {/* TAB: Persistent Mistake Bank */}
      {effectiveTab === 'mistakes' && (
        <div className="vp-card p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex items-center gap-2">
                <BookMarked
                  className="w-4 h-4 text-[var(--accent-danger)]"
                  aria-hidden="true"
                />
                <span className="font-mono text-xs font-bold uppercase text-[var(--accent-danger)]">
                  Sổ câu sai lưu bền (LocalStorage)
                </span>
              </div>
              <h2 className="font-heading text-xl font-extrabold text-[var(--text-primary)]">
                Mistake Bank — Ôn lại câu từng làm sai
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Mỗi câu làm sai hoặc thiếu ý sẽ tự động lưu vào đây và tự gỡ khi bạn làm đúng trọn vẹn ở lần ôn sau.
              </p>
            </div>

            <div className="border-2 border-[var(--border-strong)] bg-[var(--surface-panel-alt)] px-5 py-3 text-center tabular-nums">
              <div className="font-mono text-3xl font-extrabold text-[var(--accent-danger)]">
                {activeMistakesDeck.questions.length}
              </div>
              <div className="text-xs font-semibold text-[var(--text-muted)]">
                Câu cần ôn lại
              </div>
            </div>
          </div>

          {activeMistakesDeck.questions.length === 0 ? (
            <div className="vp-callout vp-callout-success text-sm">
              Sổ câu sai trong phạm vi này hiện đang trống (
              {allMistakesCount > 0
                ? `đã chinh phục lại các câu từng sai`
                : 'chưa ghi nhận câu sai nào'}
              ).
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenConfig(activeMistakesDeck)}
                className="vp-btn vp-btn-danger h-10 px-5 text-sm"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Ôn lại {activeMistakesDeck.questions.length} câu sai</span>
              </button>

              <button
                type="button"
                onClick={onClearMistakes}
                className="vp-btn vp-btn-secondary h-10 px-4 text-xs"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Đặt lại Sổ câu sai</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
