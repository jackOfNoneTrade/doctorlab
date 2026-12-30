import { useCallback, useEffect, useRef, useState } from 'react';
import { ConfigModal } from './components/ConfigModal';
import { ConfirmModal } from './components/ConfirmModal';
import { Header } from './components/Header';
import { ImportView } from './components/ImportView';
import { LibraryView } from './components/LibraryView';
import { PromptGuideView } from './components/PromptGuideView';
import { QuizView } from './components/QuizView';
import { ResultView } from './components/ResultView';
import { Toast } from './components/Toast';
import { GEMINI_PROMPT } from './data/sampleDeck';
import type {
  AppView,
  Deck,
  QuizMode,
  QuizResultSummary,
  QuizSession,
} from './types/quiz';
import {
  createQuizSession,
  evaluateSession,
  getWrongRawQuestions,
  parseBackupJson,
  slugify,
  toggleQuestionSelection,
} from './utils/quizLogic';
import {
  downloadJsonFile,
  loadDecksFromStorage,
  saveDecksToStorage,
} from './utils/storage';

interface PendingConfirm {
  title: string;
  message: string;
  confirmLabel: string;
  variant: 'primary' | 'danger';
  onConfirm: () => void;
}

export default function App() {
  const [decks, setDecks] = useState<Deck[]>(() => loadDecksFromStorage());
  const [currentView, setCurrentView] = useState<AppView>('library');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [configDeckId, setConfigDeckId] = useState<string | null>(null);
  const [session, setSession] = useState<QuizSession | null>(null);
  const [resultSummary, setResultSummary] = useState<QuizResultSummary | null>(
    null,
  );
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(
    null,
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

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
      showToast('Không thể truy cập clipboard tự động. Hãy sao chép trực tiếp tại mục Prompt mẫu.');
      return false;
    }
  }, [showToast]);

  const handleImportDeck = useCallback(
    (deck: Deck) => {
      updateDecks((prev) => [deck, ...prev]);
      showToast(`Đã nạp thành công "${deck.title}" (${deck.questions.length} câu)!`);
      navigateTo('library');
    },
    [navigateTo, showToast, updateDecks],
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
    downloadJsonFile(decks, `kho-de-on-tap-${dateStamp}.json`);
    showToast('Đã tải file sao lưu toàn bộ kho đề!');
  }, [decks, showToast]);

  const handleImportBackup = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const text = typeof e.target?.result === 'string' ? e.target.result : '';
          const importedDecks = parseBackupJson(text);
          updateDecks((prev) => [...importedDecks, ...prev]);
          showToast(`Đã khôi phục thành công ${importedDecks.length} bộ đề!`);
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'File JSON không hợp lệ.';
          showToast(`Lỗi đọc file sao lưu: ${msg}`);
        }
      };
      reader.readAsText(file);
    },
    [showToast, updateDecks],
  );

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
      shuffleQ,
      shuffleA,
    }: {
      deck: Deck;
      mode: QuizMode;
      shuffleQ: boolean;
      shuffleA: boolean;
    }) => {
      const nextSession = createQuizSession(deck, deck.questions, {
        mode,
        shuffleQ,
        shuffleA,
        isRetryWrong: false,
      });
      setConfigDeckId(null);
      setResultSummary(null);
      setSession(nextSession);
      navigateTo('quiz');
    },
    [navigateTo],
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

      if (!activeSession.isRetryWrong) {
        updateDecks((prev) =>
          prev.map((deck) => {
            if (deck.id !== activeSession.deckId) return deck;
            const shouldUpdate =
              deck.bestScore === null || summary.score10 > deck.bestScore;
            return shouldUpdate ? { ...deck, bestScore: summary.score10 } : deck;
          }),
        );
      }

      navigateTo('result');
    },
    [navigateTo, updateDecks],
  );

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
      message: 'Tiến độ bài làm chưa nộp sẽ không được lưu. Bạn muốn quay về kho đề chứ?',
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
    };

    const retrySession = createQuizSession(baseDeck, wrongRaw, {
      mode: 'study',
      shuffleQ: true,
      shuffleA: session.shuffleA,
      isRetryWrong: true,
    });
    setResultSummary(null);
    setSession(retrySession);
    navigateTo('quiz');
  }, [decks, navigateTo, session]);

  const handleRetryFull = useCallback(() => {
    if (!session) return;
    const exists = decks.some((d) => d.id === session.deckId);
    if (exists) {
      setConfigDeckId(session.deckId);
    } else {
      navigateTo('library');
    }
  }, [decks, navigateTo, session]);

  const activeConfigDeck =
    configDeckId ? decks.find((d) => d.id === configDeckId) ?? null : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        currentView={currentView}
        onNavigate={navigateTo}
        onRequestExitQuiz={handleRequestExitQuiz}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 pb-16">
        {currentView === 'library' && (
          <LibraryView
            decks={decks}
            searchKeyword={searchKeyword}
            onSearchChange={setSearchKeyword}
            onOpenConfig={(id) => setConfigDeckId(id)}
            onExportSingle={handleExportSingle}
            onExportAll={handleExportAll}
            onImportBackup={handleImportBackup}
            onRequestDelete={handleRequestDeleteDeck}
            onNavigateImport={() => navigateTo('import')}
            onNavigatePrompt={() => navigateTo('prompt')}
          />
        )}

        {currentView === 'prompt' && (
          <PromptGuideView
            onCopyPrompt={handleCopyPrompt}
            onGoToImport={() => navigateTo('import')}
          />
        )}

        {currentView === 'import' && (
          <ImportView
            onImportDeck={handleImportDeck}
            onCopyPrompt={handleCopyPrompt}
            onOpenPromptGuide={() => navigateTo('prompt')}
          />
        )}

        {currentView === 'quiz' && session && (
          <QuizView
            session={session}
            onToggleOption={handleToggleOption}
            onCheckCurrent={handleCheckCurrent}
            onMove={handleMoveQuestion}
            onJumpTo={handleJumpToQuestion}
            onRequestFinish={handleRequestFinishQuiz}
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

      <ConfigModal
        deck={activeConfigDeck}
        onClose={() => setConfigDeckId(null)}
        onStart={handleStartQuiz}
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
