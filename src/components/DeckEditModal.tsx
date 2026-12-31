import { useEffect, useMemo, useState } from 'react';
import { FolderOpen, Layers, Plus, Save, Search, Tag, X } from 'lucide-react';
import type { Deck, Question, Subject } from '../types/quiz';
import { normalizeTags } from '../utils/quizLogic';
import { TagEditor } from './TagEditor';

interface DeckEditModalProps {
  deck: Deck | null;
  subjects: Subject[];
  allTagSuggestions: string[];
  onClose: () => void;
  onSave: (updatedDeck: Deck) => void;
}

export function DeckEditModal({
  deck,
  subjects,
  allTagSuggestions,
  onClose,
  onSave,
}: DeckEditModalProps) {
  const [tab, setTab] = useState<'meta' | 'questions'>('meta');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('50');
  const [focus, setFocus] = useState('');
  const [deckTags, setDeckTags] = useState<string[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [qSearch, setQSearch] = useState('');
  const [bulkTagDraft, setBulkTagDraft] = useState('');
  const [bulkCategoryDraft, setBulkCategoryDraft] = useState('');

  useEffect(() => {
    if (!deck) return;
    setTab('meta');
    setTitle(deck.title);
    setDescription(deck.description);
    setSubjectId(deck.subjectId ?? subjects[0]?.id ?? '');
    setDurationMinutes(String(deck.durationMinutes ?? 45));
    setFocus(deck.focus ?? '');
    setDeckTags(deck.tags ?? []);
    setQuestions(deck.questions.map((q) => ({ ...q, tags: [...(q.tags ?? [])] })));
    setQSearch('');
    setBulkTagDraft('');
    setBulkCategoryDraft('');
  }, [deck, subjects]);

  useEffect(() => {
    if (!deck) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [deck, onClose]);

  const filteredQuestionIndices = useMemo(() => {
    const kw = qSearch.trim().toLowerCase();
    return questions
      .map((q, idx) => ({ q, idx }))
      .filter(({ q, idx }) => {
        if (!kw) return true;
        return (
          q.question.toLowerCase().includes(kw) ||
          (q.id?.toLowerCase().includes(kw) ?? false) ||
          (q.title?.toLowerCase().includes(kw) ?? false) ||
          (q.category?.toLowerCase().includes(kw) ?? false) ||
          (q.tags ?? []).some((t) => t.toLowerCase().includes(kw)) ||
          String(idx + 1) === kw
        );
      });
  }, [qSearch, questions]);

  if (!deck) return null;

  const handleBulkAddTag = () => {
    const toAdd = normalizeTags(bulkTagDraft.split(/[,;]+/));
    if (toAdd.length === 0) return;
    const idxSet = new Set(filteredQuestionIndices.map((x) => x.idx));
    setQuestions((prev) =>
      prev.map((q, idx) =>
        idxSet.has(idx)
          ? { ...q, tags: normalizeTags([...(q.tags ?? []), ...toAdd]) }
          : q,
      ),
    );
    setBulkTagDraft('');
  };

  const handleBulkSetCategory = () => {
    const cat = bulkCategoryDraft.trim();
    if (!cat) return;
    const idxSet = new Set(filteredQuestionIndices.map((x) => x.idx));
    setQuestions((prev) =>
      prev.map((q, idx) => (idxSet.has(idx) ? { ...q, category: cat } : q)),
    );
    setBulkCategoryDraft('');
  };

  const handleUpdateQuestionTags = (qIdx: number, nextTags: string[]) => {
    setQuestions((prev) =>
      prev.map((q, idx) =>
        idx === qIdx ? { ...q, tags: normalizeTags(nextTags) } : q,
      ),
    );
  };

  const handleUpdateQuestionCategory = (qIdx: number, nextCategory: string) => {
    setQuestions((prev) =>
      prev.map((q, idx) =>
        idx === qIdx ? { ...q, category: nextCategory || undefined } : q,
      ),
    );
  };

  const handleSave = () => {
    const targetSubject = subjects.find((s) => s.id === subjectId);
    const parsedMin = parseInt(durationMinutes, 10);
    const updated: Deck = {
      ...deck,
      title: title.trim() || deck.title,
      description: description.trim(),
      subjectId: targetSubject?.id ?? deck.subjectId,
      subject: targetSubject
        ? `${targetSubject.code} — ${targetSubject.name}`
        : deck.subject,
      focus: focus.trim() || undefined,
      durationMinutes:
        Number.isFinite(parsedMin) && parsedMin > 0 ? parsedMin : undefined,
      tags: normalizeTags(deckTags),
      questions,
    };
    onSave(updated);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="deck-edit-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="vp-window w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b-2 border-[var(--border-strong)] bg-[var(--surface-panel)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Tag className="w-4 h-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
            <h2
              id="deck-edit-title"
              className="font-heading text-base font-extrabold text-[var(--text-primary)] truncate"
            >
              Chỉnh sửa bộ đề &amp; Tag — {deck.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="vp-btn vp-btn-secondary w-8 h-8 p-0 shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-5 pt-3 border-b-2 border-[var(--border-strong)] bg-[var(--surface-panel-alt)] flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('meta')}
            className={`px-3 py-2 text-xs font-bold border-t-2 border-x-2 -mb-0.5 ${
              tab === 'meta'
                ? 'border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)]'
                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Thông tin đề &amp; Tag
          </button>
          <button
            type="button"
            onClick={() => setTab('questions')}
            className={`px-3 py-2 text-xs font-bold border-t-2 border-x-2 -mb-0.5 ${
              tab === 'questions'
                ? 'border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)]'
                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Tag từng câu hỏi ({questions.length} câu)
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 bg-[var(--surface-card)] space-y-4">
          {tab === 'meta' ? (
            <div className="space-y-4">
              <div className="space-y-1">
                <label
                  htmlFor="edit-deck-title"
                  className="block text-xs font-bold text-[var(--text-secondary)]"
                >
                  Tên bộ đề
                </label>
                <input
                  id="edit-deck-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="vp-input w-full h-9 px-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="edit-deck-subject"
                    className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)]"
                  >
                    <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Thuộc chủ đề / môn học</span>
                  </label>
                  <select
                    id="edit-deck-subject"
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="vp-input w-full h-9 px-2.5 text-sm"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        [{s.code}] {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="edit-deck-duration"
                    className="block text-xs font-bold text-[var(--text-secondary)]"
                  >
                    Thời lượng (phút)
                  </label>
                  <input
                    id="edit-deck-duration"
                    type="number"
                    min={1}
                    max={300}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                    className="vp-input w-full h-9 px-2.5 text-sm font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="edit-deck-desc"
                  className="block text-xs font-bold text-[var(--text-secondary)]"
                >
                  Mô tả ngắn
                </label>
                <textarea
                  id="edit-deck-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="vp-input w-full p-2.5 text-xs sm:text-sm resize-y"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="edit-deck-focus"
                  className="block text-xs font-bold text-[var(--text-secondary)]"
                >
                  Trọng tâm / Ghi chú chương
                </label>
                <input
                  id="edit-deck-focus"
                  type="text"
                  value={focus}
                  onChange={(e) => setFocus(e.target.value)}
                  placeholder="VD: Chương 1–3, Đề giữa kỳ, Phần câu bẫy..."
                  className="vp-input w-full h-9 px-2.5 text-xs sm:text-sm"
                />
              </div>

              <TagEditor
                label="Tags của bộ đề (dùng để lọc & luyện theo Tag)"
                tags={deckTags}
                onChange={setDeckTags}
                suggestions={allTagSuggestions}
                placeholder="VD: Giữa kỳ, Lý thuyết, Quan trọng..."
              />
            </div>
          ) : (
            <div className="space-y-3">
              {/* Filter + Bulk tag bar */}
              <div className="vp-panel p-3 space-y-2.5">
                <div className="relative">
                  <Search
                    className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={qSearch}
                    onChange={(e) => setQSearch(e.target.value)}
                    placeholder="Lọc câu hỏi theo nội dung, mã câu, tag, chủ đề con..."
                    className="vp-input w-full h-8 pl-8 pr-3 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={bulkTagDraft}
                      onChange={(e) => setBulkTagDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleBulkAddTag();
                        }
                      }}
                      placeholder={`Gắn tag cho ${filteredQuestionIndices.length} câu đang lọc...`}
                      className="vp-input flex-1 h-8 px-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleBulkAddTag}
                      disabled={!bulkTagDraft.trim() || filteredQuestionIndices.length === 0}
                      className="vp-btn vp-btn-secondary h-8 px-2.5 text-xs shrink-0"
                    >
                      <Plus className="w-3 h-3" aria-hidden="true" />
                      <span>Gắn hàng loạt</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={bulkCategoryDraft}
                      onChange={(e) => setBulkCategoryDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleBulkSetCategory();
                        }
                      }}
                      placeholder="Đổi chủ đề con (category) hàng loạt..."
                      className="vp-input flex-1 h-8 px-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleBulkSetCategory}
                      disabled={!bulkCategoryDraft.trim() || filteredQuestionIndices.length === 0}
                      className="vp-btn vp-btn-secondary h-8 px-2.5 text-xs shrink-0"
                    >
                      <Layers className="w-3 h-3" aria-hidden="true" />
                      <span>Áp dụng</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Per-question tag list */}
              <div className="space-y-2.5 max-h-[45vh] overflow-y-auto pr-1">
                {filteredQuestionIndices.map(({ q, idx }) => (
                  <div
                    key={`${q.id ?? idx}-${idx}`}
                    className="border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold text-[var(--text-primary)] line-clamp-2">
                        <span className="font-mono text-[var(--text-accent)] mr-1.5">
                          #{idx + 1}
                          {q.id ? ` (${q.id})` : ''}
                        </span>
                        {q.question}
                      </p>
                      <input
                        type="text"
                        value={q.category ?? ''}
                        onChange={(e) =>
                          handleUpdateQuestionCategory(idx, e.target.value)
                        }
                        placeholder="Chủ đề con..."
                        aria-label={`Chủ đề con câu ${idx + 1}`}
                        className="vp-input h-7 px-2 text-[11px] w-40 shrink-0"
                      />
                    </div>
                    <TagEditor
                      compact
                      tags={q.tags ?? []}
                      onChange={(next) => handleUpdateQuestionTags(idx, next)}
                      placeholder="Thêm tag cho câu này..."
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t-2 border-[var(--border-strong)] bg-[var(--surface-panel)] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="vp-btn vp-btn-secondary h-9 px-4 text-xs"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="vp-btn vp-btn-primary h-9 px-4 text-xs"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Lưu thay đổi</span>
          </button>
        </div>
      </div>
    </div>
  );
}
