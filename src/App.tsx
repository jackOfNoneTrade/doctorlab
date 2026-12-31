import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ConfigModal } from './components/ConfigModal';
import { ConfirmModal } from './components/ConfirmModal';
import { DashboardView } from './components/DashboardView';
import { DeckEditModal } from './components/DeckEditModal';
import { Header } from './components/Header';
import { ImportView } from './components/ImportView';
import { LibraryView } from './components/LibraryView';
import { PromptGuideView } from './components/PromptGuideView';
import { QuizView } from './components/QuizView';
import { ResultView } from './components/ResultView';
import { StatusBar } from './components/StatusBar';
import { SubjectModal } from './components/SubjectModal';
import { ThemePickerModal } from './components/ThemePickerModal';
import { Toast } from './components/Toast';
import { GEMINI_PROMPT } from './data/sampleDeck';
import type {
  AppView,
  Deck,
  MistakeRecord,
  QuizMode,
  QuizResultSummary,
  QuizSession,
  ScoringPolicy,
  Subject,
} from './types/quiz';
import {
  collectTagsFromDecks,
  createQuizSession,
  evaluateSession,
  getWrongRawQuestions,
  parseBackupJson,
  slugify,
  toggleQuestionSelection,
  updateMistakeBank,
} from './utils/quizLogic';
import {
  downloadJsonFile,
  loadMistakeBank,
  loadWorkspaceFromStorage,
  reloadBuiltInMi4090Decks,
  saveDecksToStorage,
  saveMistakeBank,
  saveSubjectsToStorage,
  syncSubjectsAndDecks,
} from './utils/storage';
import {
  applyThemeToDocument,
  loadThemeSettings,
  saveThemeSettings,
  type ThemeSettings,
} from './utils/theme';

interface PendingConfirm {
  title: string;
  message: string;
  confirmLabel: string;
  variant: 'primary' | 'danger';
  onConfirm: () => void;
}

export default function App() {
  const [theme, setTheme] = useState<ThemeSettings>(() => loadThemeSettings());
  const [themePickerOpen, setThemePickerOpen] = useState(false);

  const initialWorkspace = useMemo(() => loadWorkspaceFromStorage(), []);
  const [subjects, setSubjects] = useState<Subject[]>(initialWorkspace.subjects);
  const [decks, setDecks] = useState<Deck[]>(initialWorkspace.decks);
  const [mistakeBank, setMistakeBank] = useState<Record<string, MistakeRecord>>(
    () => loadMistakeBank(),
  );

  const [currentView, setCurrentView] = useState<AppView>('dashboard');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(
    null,
  );
  const [importTargetSubjectId, setImportTargetSubjectId] = useState<string>(
    initialWorkspace.subjects[0]?.id ?? '',
  );
  const [searchKeyword, setSearchKeyword] = useState('');

  const [subjectModalState, setSubjectModalState] = useState<{
    open: boolean;
    subject: Subject | null;
  }>({ open: false, subject: null });
  const [editingDeck, setEditingDeck] = useState<Deck | null>(null);
  const [configDeck, setConfigDeck] = useState<Deck | null>(null);

  const [session, setSession] = useState<QuizSession | null>(null);
  const [resultSummary, setResultSummary] = useState<QuizResultSummary | null>(
    null,
  );
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(
    null,
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    applyThemeToDocument(theme);
    saveThemeSettings(theme);
  }, [theme]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const updateSubjects = useCallback(
    (updater: (prev: Subject[]) => Subject[]) => {
      setSubjects((prev) => {
        const next = updater(prev);
        saveSubjectsToStorage(next);
        return next;
      });
    },
    [],
  );

  const updateDecks = useCallback((updater: (prev: Deck[]) => Deck[]) => {
    setDecks((prev) => {
      const next = updater(prev);
      saveDecksToStorage(next);
      return next;
    });
  }, []);

  const navigateTo = useCallback((view: AppView) => {
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const touchSubjectAccess = useCallback(
    (subjectId: string) => {
      const now = Date.now();
      updateSubjects((prev) =>
        prev.map((s) =>
          s.id === subjectId ? { ...s, lastAccessedAt: now } : s,
        ),
      );
    },
    [updateSubjects],
  );

  const handleOpenSubject = useCallback(
    (subjectId: string) => {
      setSelectedSubjectId(subjectId);
      setSearchKeyword('');
      touchSubjectAccess(subjectId);
      navigateTo('library');
    },
    [navigateTo, touchSubjectAccess],
  );

  const handleOpenAllLibrary = useCallback(() => {
    setSelectedSubjectId(null);
    setSearchKeyword('');
    navigateTo('library');
  }, [navigateTo]);

  const handleNavigateImport = useCallback(
    (subjectId?: string) => {
      setImportTargetSubjectId(
        subjectId ?? selectedSubjectId ?? subjects[0]?.id ?? '',
      );
      navigateTo('import');
    },
    [navigateTo, selectedSubjectId, subjects],
  );

  const handleSaveSubject = useCallback(
    (saved: Subject, isNew: boolean) => {
      if (isNew) {
        updateSubjects((prev) => [saved, ...prev]);
        setImportTargetSubjectId(saved.id);
        showToast(`Đã tạo chủ đề "${saved.name}"!`);
      } else {
        updateSubjects((prev) =>
          prev.map((s) => (s.id === saved.id ? saved : s)),
        );
        updateDecks((prev) =>
          prev.map((d) =>
            d.subjectId === saved.id
              ? { ...d, subject: `${saved.code} — ${saved.name}` }
              : d,
          ),
        );
        showToast(`Đã cập nhật chủ đề "${saved.name}".`);
      }
      setSubjectModalState({ open: false, subject: null });
    },
    [showToast, updateDecks, updateSubjects],
  );

  const handleRequestDeleteSubject = useCallback(
    (subject: Subject) => {
      const countDecks = decks.filter((d) => d.subjectId === subject.id).length;
      const hasBuiltIn = decks.some(
        (d) => d.subjectId === subject.id && d.builtIn,
      );

      if (hasBuiltIn) {
        showToast(
          `Chủ đề "${subject.name}" đang chứa bộ đề mặc định MI4090 — bạn có thể sửa tên/tag hoặc chuyển đề trước khi xóa.`,
        );
        return;
      }

      setPendingConfirm({
        title: `Xóa chủ đề "${subject.name}"?`,
        message:
          countDecks > 0
            ? `Chủ đề này đang có ${countDecks} bộ đề. Xóa chủ đề sẽ xóa luôn ${countDecks} bộ đề bên trong. Bạn chắc chắn chứ?`
            : 'Chủ đề hiện đang trống. Bạn có chắc muốn xóa không?',
        confirmLabel: 'Xóa chủ đề',
        variant: 'danger',
        onConfirm: () => {
          updateSubjects((prev) => prev.filter((s) => s.id !== subject.id));
          if (countDecks > 0) {
            updateDecks((prev) =>
              prev.filter((d) => d.subjectId !== subject.id),
            );
          }
          if (selectedSubjectId === subject.id) {
            setSelectedSubjectId(null);
          }
          setPendingConfirm(null);
          showToast(`Đã xóa chủ đề "${subject.name}".`);
        },
      });
    },
    [decks, selectedSubjectId, showToast, updateDecks, updateSubjects],
  );

  const handleSaveEditedDeck = useCallback(
    (updated: Deck) => {
      updateDecks((prev) =>
        prev.map((d) => (d.id === updated.id ? updated : d)),
      );
      if (updated.subjectId) {
        touchSubjectAccess(updated.subjectId);
      }
      setEditingDeck(null);
      showToast(`Đã lưu thay đổi & tag cho "${updated.title}".`);
    },
    [showToast, touchSubjectAccess, updateDecks],
  );

  const handleToggleDayMode = useCallback(() => {
    setTheme((prev) => ({
      ...prev,
      dayMode: prev.dayMode === 'night' ? 'day' : 'night',
    }));
  }, []);

  const handleCopyPrompt = useCallback(async (): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(GEMINI_PROMPT);
      showToast('Đã sao chép Prompt chuẩn cho Gemini!');
      return true;
    } catch {
      try {
        const temp = document.createElement('textarea');
        temp.value = GEMINI_PROMPT;
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(temp);
        if (ok) {
          showToast('Đã sao chép Prompt chuẩn cho Gemini!');
          return true;
        }
      } catch {
        // Fallback below
      }
      showToast(
        'Không thể truy cập clipboard tự động. Hãy sao chép trực tiếp tại mục Prompt mẫu.',
      );
      return false;
    }
  }, [showToast]);

  const handleImportDecks = useCallback(
    (imported: Deck[], targetSubjectId?: string) => {
      const nextRawDecks = [...imported, ...decks];
      const synced = syncSubjectsAndDecks(subjects, nextRawDecks);
      setSubjects(synced.subjects);
      saveSubjectsToStorage(synced.subjects);
      setDecks(synced.decks);
      saveDecksToStorage(synced.decks);

      const totalQs = imported.reduce((s, d) => s + d.questions.length, 0);
      showToast(
        `Đã nạp thành công ${imported.length} bộ đề (${totalQs} câu hỏi)!`,
      );

      if (targetSubjectId) {
        setSelectedSubjectId(targetSubjectId);
        touchSubjectAccess(targetSubjectId);
      }
      navigateTo('library');
    },
    [decks, navigateTo, showToast, subjects, touchSubjectAccess],
  );

  const handleExportSingle = useCallback(
    (deckId: string) => {
      const deck = decks.find((d) => d.id === deckId);
      if (!deck) return;
      downloadJsonFile(deck, `${slugify(deck.title)}.json`);
      showToast(`Đã xuất file "${deck.title}".`);
    },
    [decks, showToast],
  );

  const handleExportAll = useCallback(() => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadJsonFile(decks, `phdlab-backup-${dateStamp}.json`);
    showToast('Đã tải file sao lưu toàn bộ kho đề PHDLAB!');
  }, [decks, showToast]);

  const handleImportBackup = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const text =
            typeof e.target?.result === 'string' ? e.target.result : '';
          const importedDecks = parseBackupJson(text);
          const synced = syncSubjectsAndDecks(subjects, [
            ...importedDecks,
            ...decks,
          ]);
          setSubjects(synced.subjects);
          saveSubjectsToStorage(synced.subjects);
          setDecks(synced.decks);
          saveDecksToStorage(synced.decks);
          showToast(`Đã khôi phục thành công ${importedDecks.length} bộ đề!`);
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : 'File JSON không hợp lệ.';
          showToast(`Lỗi đọc file sao lưu: ${msg}`);
        }
      };
      reader.readAsText(file);
    },
    [decks, showToast, subjects],
  );

  const handleReloadBuiltIn = useCallback(() => {
    const refreshed = reloadBuiltInMi4090Decks(decks);
    const synced = syncSubjectsAndDecks(subjects, refreshed);
    setSubjects(synced.subjects);
    saveSubjectsToStorage(synced.subjects);
    setDecks(synced.decks);
    saveDecksToStorage(synced.decks);
    showToast(
      'Đã đồng bộ lại bộ đề gốc MI4090 (giữ nguyên điểm cao nhất, tag & đề tự nhập)!',
    );
  }, [decks, showToast, subjects]);

  const handleClearMistakes = useCallback(() => {
    setPendingConfirm({
      title: 'Đặt lại Sổ câu sai?',
      message:
        'Toàn bộ lịch sử câu làm sai trong Mistake Bank sẽ được xóa sạch. Bạn chắc chắn chứ?',
      confirmLabel: 'Xóa Sổ câu sai',
      variant: 'danger',
      onConfirm: () => {
        setMistakeBank({});
        saveMistakeBank({});
        setPendingConfirm(null);
        showToast('Đã đặt lại Sổ câu sai.');
      },
    });
  }, [showToast]);

  const handleRequestDeleteDeck = useCallback(
    (deck: Deck) => {
      setPendingConfirm({
        title: 'Xóa bộ đề khỏi kho?',
        message: `Bạn có chắc muốn xóa bộ đề "${deck.title}" (${deck.questions.length} câu hỏi) không? Hành động này không thể hoàn tác.`,
        confirmLabel: 'Xóa bộ đề',
        variant: 'danger',
        onConfirm: () => {
          updateDecks((prev) => prev.filter((d) => d.id !== deck.id));
          setPendingConfirm(null);
          showToast(`Đã xóa bộ đề "${deck.title}".`);
        },
      });
    },
    [showToast, updateDecks],
  );

  const handleStartQuiz = useCallback(
    ({
      deck,
      mode,
      scoringPolicy,
      shuffleQ,
      shuffleA,
      durationMinutes,
    }: {
      deck: Deck;
      mode: QuizMode;
      scoringPolicy: ScoringPolicy;
      shuffleQ: boolean;
      shuffleA: boolean;
      durationMinutes: number | null;
    }) => {
      const resolvedSubjectId = deck.subjectId ?? selectedSubjectId ?? undefined;
      const subj = resolvedSubjectId
        ? subjects.find((s) => s.id === resolvedSubjectId)
        : undefined;

      const nextSession = createQuizSession(deck, deck.questions, {
        mode,
        scoringPolicy,
        shuffleQ,
        shuffleA,
        isRetryWrong: false,
        isVirtualDrill: deck.id.startsWith('virtual_'),
        durationMinutes,
        subjectId: resolvedSubjectId,
        enableHarmonicCalc: Boolean(subj?.enableHarmonicCalc),
      });

      const now = Date.now();
      if (!deck.id.startsWith('virtual_')) {
        updateDecks((prev) =>
          prev.map((d) => (d.id === deck.id ? { ...d, lastStudiedAt: now } : d)),
        );
      }
      if (resolvedSubjectId) {
        touchSubjectAccess(resolvedSubjectId);
      }

      setConfigDeck(null);
      setResultSummary(null);
      setSession(nextSession);
      navigateTo('quiz');
    },
    [navigateTo, selectedSubjectId, subjects, touchSubjectAccess, updateDecks],
  );

  const handleToggleOption = useCallback((optionIndex: number) => {
    setSession((prev) => {
      if (!prev) return prev;
      const nextQuestions = prev.questions.map((q, idx) =>
        idx === prev.currentIndex
          ? toggleQuestionSelection(q, optionIndex, prev.mode)
          : q,
      );
      return { ...prev, questions: nextQuestions };
    });
  }, []);

  const handleCheckCurrent = useCallback(() => {
    setSession((prev) => {
      if (!prev) return prev;
      const current = prev.questions[prev.currentIndex];
      if (!current || current.selected.length === 0) return prev;
      const nextQuestions = prev.questions.map((q, idx) =>
        idx === prev.currentIndex ? { ...q, checked: true } : q,
      );
      return { ...prev, questions: nextQuestions };
    });
  }, []);

  const handleToggleHint = useCallback(() => {
    setSession((prev) => {
      if (!prev || prev.mode !== 'study') return prev;
      const nextQuestions = prev.questions.map((q, idx) =>
        idx === prev.currentIndex ? { ...q, hintRevealed: !q.hintRevealed } : q,
      );
      return { ...prev, questions: nextQuestions };
    });
  }, []);

  const handleToggleFlag = useCallback(() => {
    setSession((prev) => {
      if (!prev) return prev;
      const nextQuestions = prev.questions.map((q, idx) =>
        idx === prev.currentIndex ? { ...q, flagged: !q.flagged } : q,
      );
      return { ...prev, questions: nextQuestions };
    });
  }, []);

  const handleUpdateShortExplanation = useCallback((value: string) => {
    setSession((prev) => {
      if (!prev) return prev;
      const nextQuestions = prev.questions.map((q, idx) =>
        idx === prev.currentIndex ? { ...q, userShortExplanation: value } : q,
      );
      return { ...prev, questions: nextQuestions };
    });
  }, []);

  const handleMoveQuestion = useCallback((delta: number) => {
    setSession((prev) => {
      if (!prev) return prev;
      const nextIndex = prev.currentIndex + delta;
      if (nextIndex < 0 || nextIndex >= prev.questions.length) return prev;
      return { ...prev, currentIndex: nextIndex };
    });
  }, []);

  const handleJumpToQuestion = useCallback((index: number) => {
    setSession((prev) => {
      if (!prev || index < 0 || index >= prev.questions.length) return prev;
      return { ...prev, currentIndex: index };
    });
  }, []);

  const finalizeSession = useCallback(
    (activeSession: QuizSession) => {
      const summary = evaluateSession(activeSession);
      setResultSummary(summary);

      setMistakeBank((prev) => {
        const nextBank = updateMistakeBank(prev, activeSession);
        saveMistakeBank(nextBank);
        return nextBank;
      });

      const now = Date.now();
      if (!activeSession.isRetryWrong && !activeSession.isVirtualDrill) {
        updateDecks((prev) =>
          prev.map((deck) => {
            if (deck.id !== activeSession.deckId) return deck;
            const shouldUpdate =
              deck.bestScore === null || summary.score10 > deck.bestScore;
            return {
              ...deck,
              lastStudiedAt: now,
              bestScore: shouldUpdate ? summary.score10 : deck.bestScore,
            };
          }),
        );
      }

      navigateTo('result');
    },
    [navigateTo, updateDecks],
  );

  const handleAutoSubmitTimeout = useCallback(() => {
    if (!session) return;
    showToast('Hết thời gian làm bài! Hệ thống tự động nộp và chấm điểm.');
    finalizeSession(session);
  }, [finalizeSession, session, showToast]);

  const handleRequestFinishQuiz = useCallback(() => {
    if (!session) return;
    const unanswered = session.questions.filter(
      (q) => q.selected.length === 0,
    ).length;

    if (unanswered > 0) {
      setPendingConfirm({
        title: 'Nộp bài khi còn câu chưa chọn?',
        message: `Bạn còn ${unanswered} câu chưa chọn đáp án. Bạn vẫn muốn nộp bài và chấm điểm ngay chứ?`,
        confirmLabel: 'Nộp bài ngay',
        variant: 'primary',
        onConfirm: () => {
          setPendingConfirm(null);
          finalizeSession(session);
        },
      });
      return;
    }

    finalizeSession(session);
  }, [finalizeSession, session]);

  const handleRequestExitQuiz = useCallback(() => {
    setPendingConfirm({
      title: 'Thoát phiên làm bài hiện tại?',
      message:
        'Tiến độ bài làm chưa nộp sẽ không được lưu. Bạn muốn quay về kho đề chứ?',
      confirmLabel: 'Về kho đề',
      variant: 'danger',
      onConfirm: () => {
        setPendingConfirm(null);
        navigateTo('library');
      },
    });
  }, [navigateTo]);

  const handleRetryWrong = useCallback(() => {
    if (!session) return;
    const wrongRaw = getWrongRawQuestions(session);
    if (wrongRaw.length === 0) return;
    const baseDeck = decks.find((d) => d.id === session.deckId) ?? {
      id: session.deckId,
      title: session.deckTitle.replace(/\s*\(Ôn câu sai\)$/, ''),
      subjectId: session.subjectId,
    };

    const retrySession = createQuizSession(baseDeck, wrongRaw, {
      mode: 'study',
      scoringPolicy: session.scoringPolicy,
      shuffleQ: true,
      shuffleA: session.shuffleA,
      isRetryWrong: true,
      durationMinutes: null,
      subjectId: session.subjectId,
      enableHarmonicCalc: session.enableHarmonicCalc,
    });
    setResultSummary(null);
    setSession(retrySession);
    navigateTo('quiz');
  }, [decks, navigateTo, session]);

  const handleRetryFull = useCallback(() => {
    if (!session) return;
    const existing = decks.find((d) => d.id === session.deckId);
    if (existing) {
      setConfigDeck(existing);
    } else {
      navigateTo('library');
    }
  }, [decks, navigateTo, session]);

  const activeMistakeCount = useMemo(
    () => Object.values(mistakeBank).filter((m) => !m.mastered).length,
    [mistakeBank],
  );

  const totalQuestionsCount = useMemo(
    () => decks.reduce((sum, d) => sum + d.questions.length, 0),
    [decks],
  );

  const allTagSuggestions = useMemo(() => {
    const deckTags = collectTagsFromDecks(decks).map((t) => t.tag);
    const subjTags = subjects.flatMap((s) => s.tags ?? []);
    const seen = new Set<string>();
    const out: string[] = [];
    for (const t of [...subjTags, ...deckTags]) {
      const k = t.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(t);
    }
    return out;
  }, [decks, subjects]);

  const activeSubjectLabel = useMemo(() => {
    const id =
      currentView === 'quiz' || currentView === 'result'
        ? session?.subjectId
        : currentView === 'library'
          ? selectedSubjectId
          : null;
    if (!id) return null;
    const subj = subjects.find((s) => s.id === id);
    return subj ? `${subj.code} · ${subj.name}` : null;
  }, [currentView, selectedSubjectId, session?.subjectId, subjects]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        currentView={currentView}
        theme={theme}
        onNavigate={(view) => {
          if (view === 'import') {
            handleNavigateImport();
          } else {
            navigateTo(view);
          }
        }}
        onRequestExitQuiz={handleRequestExitQuiz}
        onToggleDayMode={handleToggleDayMode}
        onOpenThemePicker={() => setThemePickerOpen(true)}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-14">
        {currentView === 'dashboard' && (
          <DashboardView
            subjects={subjects}
            decks={decks}
            mistakeBank={mistakeBank}
            onOpenSubject={handleOpenSubject}
            onOpenAllLibrary={handleOpenAllLibrary}
            onCreateSubject={() =>
              setSubjectModalState({ open: true, subject: null })
            }
            onEditSubject={(subj) =>
              setSubjectModalState({ open: true, subject: subj })
            }
            onDeleteSubject={handleRequestDeleteSubject}
            onImportForSubject={handleNavigateImport}
            onOpenDeckConfig={(deck) => setConfigDeck(deck)}
            onEditDeck={(deck) => setEditingDeck(deck)}
            onExportAll={handleExportAll}
          />
        )}

        {currentView === 'library' && (
          <LibraryView
            subjects={subjects}
            selectedSubjectId={selectedSubjectId}
            decks={decks}
            mistakeBank={mistakeBank}
            searchKeyword={searchKeyword}
            onSelectSubject={(id) => {
              setSelectedSubjectId(id);
              if (id) touchSubjectAccess(id);
            }}
            onBackToDashboard={() => navigateTo('dashboard')}
            onEditSubject={(subj) =>
              setSubjectModalState({ open: true, subject: subj })
            }
            onSearchChange={setSearchKeyword}
            onOpenConfig={(deck) => setConfigDeck(deck)}
            onEditDeck={(deck) => setEditingDeck(deck)}
            onExportSingle={handleExportSingle}
            onExportAll={handleExportAll}
            onImportBackup={handleImportBackup}
            onReloadBuiltIn={handleReloadBuiltIn}
            onClearMistakes={handleClearMistakes}
            onRequestDelete={handleRequestDeleteDeck}
            onNavigateImport={handleNavigateImport}
            onNavigatePrompt={() => navigateTo('prompt')}
          />
        )}

        {currentView === 'prompt' && (
          <PromptGuideView
            onCopyPrompt={handleCopyPrompt}
            onGoToImport={() => handleNavigateImport()}
          />
        )}

        {currentView === 'import' && (
          <ImportView
            subjects={subjects}
            initialSubjectId={importTargetSubjectId}
            existingTags={allTagSuggestions}
            onImportDecks={handleImportDecks}
            onCreateSubject={() =>
              setSubjectModalState({ open: true, subject: null })
            }
            onCopyPrompt={handleCopyPrompt}
            onOpenPromptGuide={() => navigateTo('prompt')}
          />
        )}

        {currentView === 'quiz' && session && (
          <QuizView
            session={session}
            onToggleOption={handleToggleOption}
            onCheckCurrent={handleCheckCurrent}
            onToggleHint={handleToggleHint}
            onToggleFlag={handleToggleFlag}
            onUpdateShortExplanation={handleUpdateShortExplanation}
            onMove={handleMoveQuestion}
            onJumpTo={handleJumpToQuestion}
            onRequestFinish={handleRequestFinishQuiz}
            onAutoSubmitTimeout={handleAutoSubmitTimeout}
          />
        )}

        {currentView === 'result' && session && resultSummary && (
          <ResultView
            session={session}
            summary={resultSummary}
            onRetryWrong={handleRetryWrong}
            onRetryFull={handleRetryFull}
            onBackToLibrary={() => navigateTo('library')}
          />
        )}
      </main>

      <StatusBar
        theme={theme}
        subjectCount={subjects.length}
        activeSubjectLabel={activeSubjectLabel}
        mistakeCount={activeMistakeCount}
        totalQuestions={totalQuestionsCount}
        onToggleDayMode={handleToggleDayMode}
        onOpenThemePicker={() => setThemePickerOpen(true)}
      />

      <SubjectModal
        open={subjectModalState.open}
        subject={subjectModalState.subject}
        existingTags={allTagSuggestions}
        onClose={() => setSubjectModalState({ open: false, subject: null })}
        onSave={handleSaveSubject}
      />

      <DeckEditModal
        deck={editingDeck}
        subjects={subjects}
        allTagSuggestions={allTagSuggestions}
        onClose={() => setEditingDeck(null)}
        onSave={handleSaveEditedDeck}
      />

      <ConfigModal
        deck={configDeck}
        onClose={() => setConfigDeck(null)}
        onStart={handleStartQuiz}
      />

      <ThemePickerModal
        open={themePickerOpen}
        settings={theme}
        onChange={setTheme}
        onClose={() => setThemePickerOpen(false)}
      />

      <ConfirmModal
        open={pendingConfirm !== null}
        title={pendingConfirm?.title ?? ''}
        message={pendingConfirm?.message ?? ''}
        confirmLabel={pendingConfirm?.confirmLabel ?? 'Xác nhận'}
        variant={pendingConfirm?.variant ?? 'primary'}
        onConfirm={() => pendingConfirm?.onConfirm()}
        onCancel={() => setPendingConfirm(null)}
      />

      <Toast message={toastMessage} />
    </div>
  );
}
