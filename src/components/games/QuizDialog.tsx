'use client';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Globe,
  Lightbulb,
  Loader2,
  RotateCcw,
  Star,
  X,
  XCircle,
} from 'lucide-react';
import type { Language } from '@/types';
import type {
  ClientGameQuestion,
  DifficultyKey,
  QuestionFacets,
} from '@/lib/game-questions';
import type { Game } from './engine';
import { STREAK_FOR_STAR } from './engine';
import InGameMapQuiz from './InGameMapQuiz';
import { label, type Label } from './labels';
import styles from './game.module.css';

export interface AppliedQuizOutcome {
  earnedStars: number;
  streak: number;
  completedStreak: boolean;
}

interface QuizFeedback {
  correct: boolean;
  correctIndex: number;
  explanation: string;
  earnedStars: number;
  streak: number;
  completedStreak: boolean;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export default function QuizDialog({
  game,
  language,
  stars,
  streak,
  needStarNotice = false,
  initialActivity = 'questions',
  owner,
  version,
  busy,
  onApplyOutcome,
  onConflict,
  onClose,
}: {
  game: Game;
  language: Language;
  stars: number;
  streak: number;
  needStarNotice?: boolean;
  initialActivity?: 'questions' | 'map';
  owner: string;
  version: number;
  busy: boolean;
  onApplyOutcome: (params: {
    correct: boolean;
    serverState?: {
      stars: number;
      streak: number;
      version: number;
      earnedStars: number;
      completedStreak: boolean;
    };
  }) => AppliedQuizOutcome;
  onConflict: () => void;
  onClose: () => void;
}) {
  const t = (key: Label) => label(language, key);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const seenIdsRef = useRef<string[]>([]);
  const loadedLangRef = useRef<Language | null>(null);

  const [activity, setActivity] = useState<'questions' | 'map'>(initialActivity);
  const [celebrating, setCelebrating] = useState(false);
  const [subject, setSubject] = useState('all');
  const [category, setCategory] = useState('all');
  const [difficulty, setDifficulty] = useState('all');

  const [facets, setFacets] = useState<QuestionFacets | null>(null);
  const [question, setQuestion] = useState<ClientGameQuestion | null>(null);
  const [token, setToken] = useState('');
  const [totalMatching, setTotalMatching] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<QuizFeedback | null>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  const loadQuestion = useCallback(
    async (nextSubject: string, nextCategory: string, nextDifficulty: string) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setLoadError(false);
      setShowHint(false);
      setSelectedIndex(null);
      setFeedback(null);
      setCelebrating(false);

      const query = new URLSearchParams({ lang: language });
      if (nextSubject !== 'all') query.set('subject', nextSubject);
      if (nextCategory !== 'all') query.set('category', nextCategory);
      if (nextDifficulty !== 'all') query.set('difficulty', nextDifficulty);
      if (seenIdsRef.current.length > 0) {
        query.set('exclude', seenIdsRef.current.join(','));
      }

      try {
        const res = await fetch(`/api/aufbauspiele/fragen?${query.toString()}`, {
          signal: controller.signal,
          cache: 'no-store',
        });
        if (!res.ok) throw new Error('Question fetch failed');
        const data = await res.json();
        if (controller.signal.aborted) return;

        if (data.poolReset) {
          seenIdsRef.current = [];
        }
        setFacets(data.facets);
        setQuestion(data.question);
        setToken(data.token);
        setTotalMatching(data.totalMatching ?? 0);
      } catch {
        if (!controller.signal.aborted) {
          setLoadError(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [language],
  );

  useEffect(() => {
    if (activity !== 'questions') return;
    if (loadedLangRef.current === language && question) return;

    const controller = new AbortController();
    abortRef.current = controller;

    async function initialLoad() {
      const query = new URLSearchParams({ lang: language });
      if (subject !== 'all') query.set('subject', subject);
      if (category !== 'all') query.set('category', category);
      if (difficulty !== 'all') query.set('difficulty', difficulty);
      if (seenIdsRef.current.length > 0) {
        query.set('exclude', seenIdsRef.current.join(','));
      }
      try {
        const res = await fetch(`/api/aufbauspiele/fragen?${query.toString()}`, {
          signal: controller.signal,
          cache: 'no-store',
        });
        if (!res.ok) throw new Error('Question fetch failed');
        const data = await res.json();
        if (controller.signal.aborted) return;
        loadedLangRef.current = language;
        setFacets(data.facets);
        setQuestion(data.question);
        setToken(data.token);
        setTotalMatching(data.totalMatching ?? 0);
        setLoadError(false);
      } catch {
        if (!controller.signal.aborted) setLoadError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    initialLoad();
    return () => controller.abort();
  }, [activity, language, subject, category, difficulty, question]);

  const availableCategories = useMemo(() => {
    if (!facets) return [];
    if (subject === 'all') {
      return facets.categories.map((cat) => ({
        key: cat.key,
        label: cat.label,
        count: cat.total,
      }));
    }
    return facets.categories
      .filter((cat) => (cat.countsBySubject[subject as keyof typeof cat.countsBySubject] ?? 0) > 0)
      .map((cat) => ({
        key: cat.key,
        label: cat.label,
        count: cat.countsBySubject[subject as keyof typeof cat.countsBySubject] ?? 0,
      }));
  }, [facets, subject]);

  const difficultyCounts = useMemo(() => {
    const counts: Record<DifficultyKey, number> = { easy: 0, medium: 0, hard: 0 };
    if (!facets) return counts;
    for (const entry of facets.matrix) {
      if (subject !== 'all' && entry.subject !== subject) continue;
      if (category !== 'all' && entry.category !== category) continue;
      counts[entry.difficulty] += entry.count;
    }
    return counts;
  }, [facets, subject, category]);

  const countForCombo = (s: string, c: string, d: string) => {
    if (!facets) return 0;
    let total = 0;
    for (const entry of facets.matrix) {
      if (s !== 'all' && entry.subject !== s) continue;
      if (c !== 'all' && entry.category !== c) continue;
      if (d !== 'all' && entry.difficulty !== d) continue;
      total += entry.count;
    }
    return total;
  };

  const handleSubjectChange = (nextSubject: string) => {
    let nextCategory = category;
    let nextDifficulty = difficulty;
    if (nextCategory !== 'all' && countForCombo(nextSubject, nextCategory, 'all') === 0) {
      nextCategory = 'all';
    }
    if (nextDifficulty !== 'all' && countForCombo(nextSubject, nextCategory, nextDifficulty) === 0) {
      nextDifficulty = 'all';
    }
    setSubject(nextSubject);
    setCategory(nextCategory);
    setDifficulty(nextDifficulty);
    loadQuestion(nextSubject, nextCategory, nextDifficulty);
  };

  const handleCategoryChange = (nextCategory: string) => {
    let nextDifficulty = difficulty;
    if (nextDifficulty !== 'all' && countForCombo(subject, nextCategory, nextDifficulty) === 0) {
      nextDifficulty = 'all';
    }
    setCategory(nextCategory);
    setDifficulty(nextDifficulty);
    loadQuestion(subject, nextCategory, nextDifficulty);
  };

  const handleDifficultyChange = (nextDifficulty: string) => {
    setDifficulty(nextDifficulty);
    loadQuestion(subject, category, nextDifficulty);
  };

  const handleAnswer = async (answerIndex: number) => {
    if (!question || !token || submitting || feedback || busy) return;
    setSelectedIndex(answerIndex);
    setSubmitting(true);
    setLoadError(false);

    try {
      const res = await fetch('/api/aufbauspiele/fragen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          answerIndex,
          language,
          game,
          ...(owner ? { owner, version } : {}),
        }),
      });
      if (res.status === 409) {
        onConflict();
        return;
      }
      if (!res.ok) throw new Error('Answer check failed');
      const data = await res.json();

      if (!seenIdsRef.current.includes(question.id)) {
        seenIdsRef.current = [...seenIdsRef.current.slice(-79), question.id];
      }

      const outcome = onApplyOutcome({
        correct: data.correct,
        serverState:
          owner && typeof data.stars === 'number' && typeof data.version === 'number'
            ? {
                stars: data.stars,
                streak: data.streak ?? 0,
                version: data.version,
                earnedStars: data.earnedStars ?? 0,
                completedStreak: !!data.completedStreak,
              }
            : undefined,
      });

      setCelebrating(outcome.completedStreak);
      setFeedback({
        correct: data.correct,
        correctIndex: data.correctIndex,
        explanation: data.explanation,
        earnedStars: outcome.earnedStars,
        streak: outcome.streak,
        completedStreak: outcome.completedStreak,
      });
    } catch {
      setSelectedIndex(null);
      setLoadError(true);
    } finally {
      setSubmitting(false);
    }
  };

  const totalAllQuestions = facets?.subjects.reduce((sum, s) => sum + s.count, 0) ?? 0;
  const displayStreak = celebrating ? STREAK_FOR_STAR : streak;

  return (
    <dialog
      ref={dialogRef}
      id="quiz-dialog"
      aria-labelledby="quiz-dialog-title"
      onCancel={onClose}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          onClose();
        }
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      data-activity={activity}
      className={styles.quizDialog}
    >
      <header className={styles.catalogHeader}>
        <div className={styles.heading}>
          <h2 id="quiz-dialog-title">{t('earnStars')}</h2>
          <span className={styles.quizStarTotal}>
            <Star size={16} fill="currentColor" />
            {stars.toLocaleString(language)}
          </span>
          <button type="button" onClick={onClose} aria-label={t('close')}>
            <X size={20} />
          </button>
        </div>

        <div role="group" aria-label={t('earnStars')} className={styles.quizModeTabs}>
          <button
            type="button"
            aria-pressed={activity === 'questions'}
            className={styles.catalogTab}
            onClick={() => {
              setActivity('questions');
              setCelebrating(false);
            }}
          >
            <BookOpen size={15} />
            {t('knowledgeQuiz')}
          </button>
          <button
            type="button"
            aria-pressed={activity === 'map'}
            className={styles.catalogTab}
            onClick={() => {
              setActivity('map');
              setCelebrating(false);
            }}
          >
            <Globe size={15} />
            {t('mapQuiz')}
          </button>
        </div>

        <div className={styles.quizStreakBar} role="status" aria-live="polite">
          <div className={styles.quizStreakDots} aria-hidden="true">
            {[0, 1, 2].map((step) => {
              const filled = step < displayStreak;
              const isRewardStep = step === STREAK_FOR_STAR - 1;
              return (
                <span
                  key={step}
                  className={styles.quizStreakDot}
                  data-filled={filled}
                  data-complete={celebrating}
                >
                  {isRewardStep ? <Star size={12} fill="currentColor" /> : step + 1}
                </span>
              );
            })}
          </div>
          <div className={styles.quizStreakInfo}>
            <strong>
              {t('streakRule')} ({displayStreak}/{STREAK_FOR_STAR})
            </strong>
            <small>{t('streakResetRule')}</small>
          </div>
        </div>

        {activity === 'questions' && (
          <div className={styles.quizFilters}>
            <label className={styles.quizFilterField}>
              <span>{t('subjectLabel')}</span>
              <select
                value={subject}
                onChange={(e) => handleSubjectChange(e.target.value)}
                disabled={loading || submitting || !facets}
              >
                <option value="all">
                  {t('allSubjects')} ({totalAllQuestions.toLocaleString(language)})
                </option>
                {facets?.subjects.map((item) => (
                  <option key={item.key} value={item.key}>
                    {item.label} ({item.count.toLocaleString(language)})
                  </option>
                ))}
              </select>
            </label>

            <label className={styles.quizFilterField}>
              <span>{t('categoryLabel')}</span>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                disabled={loading || submitting || !facets}
              >
                <option value="all">{t('allCategories')}</option>
                {availableCategories.map((cat) => (
                  <option key={cat.key} value={cat.key}>
                    {cat.label} ({cat.count.toLocaleString(language)})
                  </option>
                ))}
              </select>
            </label>

            <label className={styles.quizFilterField}>
              <span>{t('difficultyLabel')}</span>
              <select
                value={difficulty}
                onChange={(e) => handleDifficultyChange(e.target.value)}
                disabled={loading || submitting || !facets}
              >
                <option value="all">{t('allDifficulties')}</option>
                {facets?.difficulties.map((diff) => {
                  const count = difficultyCounts[diff.key];
                  return (
                    <option key={diff.key} value={diff.key} disabled={count === 0}>
                      {diff.label} ({count.toLocaleString(language)})
                    </option>
                  );
                })}
              </select>
            </label>
          </div>
        )}
      </header>

      {activity === 'map' ? (
        <InGameMapQuiz
          game={game}
          language={language}
          streak={streak}
          needStarNotice={needStarNotice}
          owner={owner}
          version={version}
          busy={busy}
          onApplyOutcome={onApplyOutcome}
          onCelebrateStreak={setCelebrating}
          onConflict={onConflict}
          onClose={onClose}
        />
      ) : (
        <div className={styles.quizBody}>
        {needStarNotice && (
          <div className={styles.quizNotice} role="status">
            <Star size={16} fill="currentColor" />
            <span>{t('noStars')}</span>
          </div>
        )}

        {loading ? (
          <div className={styles.quizState}>
            <Loader2 size={26} className={styles.quizSpinner} />
            <span>{t('loading')}</span>
          </div>
        ) : loadError && !question ? (
          <div className={styles.quizState}>
            <AlertCircle size={26} />
            <span>{t('quizError')}</span>
            <button
              type="button"
              className={styles.quizActionPrimary}
              onClick={() => loadQuestion(subject, category, difficulty)}
            >
              <RotateCcw size={16} />
              {t('retry')}
            </button>
          </div>
        ) : (
          question && (
            <div className={styles.quizCard}>
              <div className={styles.quizMeta}>
                <span className={styles.quizBadge}>{question.subjectLabel}</span>
                <span className={styles.quizBadge}>{question.categoryLabel}</span>
                <span className={styles.quizBadge} data-difficulty={question.difficulty}>
                  {question.difficultyLabel}
                </span>
                <span className={styles.quizReward}>
                  <Star size={13} fill="currentColor" />
                  {t('streakLabel')} {displayStreak}/{STREAK_FOR_STAR}
                </span>
                {totalMatching > 0 && (
                  <small className={styles.quizPoolCount}>
                    {totalMatching.toLocaleString(language)} {t('questions')}
                  </small>
                )}
              </div>

              <h3 className={styles.quizPrompt}>{question.prompt}</h3>

              <div className={styles.quizOptions}>
                {question.options.map((option, idx) => {
                  let state: 'idle' | 'correct' | 'wrong' | 'muted' = 'idle';
                  if (feedback) {
                    if (idx === feedback.correctIndex) state = 'correct';
                    else if (idx === selectedIndex) state = 'wrong';
                    else state = 'muted';
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      className={styles.quizOption}
                      data-state={state}
                      disabled={submitting || !!feedback || busy}
                      onClick={() => handleAnswer(idx)}
                    >
                      <span className={styles.quizLetter}>{OPTION_LETTERS[idx]}</span>
                      <span className={styles.quizOptionText}>{option}</span>
                      {state === 'correct' && <CheckCircle2 size={18} />}
                      {state === 'wrong' && <XCircle size={18} />}
                    </button>
                  );
                })}
              </div>

              {loadError && (
                <div className={styles.quizErrorBanner} role="alert">
                  <AlertCircle size={16} />
                  <span>{t('quizError')}</span>
                </div>
              )}

              {!feedback && (
                <div className={styles.quizHintArea}>
                  {!showHint ? (
                    <button
                      type="button"
                      className={styles.quizHintButton}
                      onClick={() => setShowHint(true)}
                    >
                      <Lightbulb size={15} />
                      {t('showHint')}
                    </button>
                  ) : (
                    <div className={styles.quizHintBox}>
                      <Lightbulb size={16} />
                      <span>{question.hint}</span>
                    </div>
                  )}
                </div>
              )}

              {feedback && (
                <div
                  className={styles.quizFeedback}
                  data-correct={feedback.correct}
                  role="status"
                >
                  <div className={styles.quizFeedbackHead}>
                    {feedback.correct ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
                    <strong>{feedback.correct ? t('correct') : t('wrong')}</strong>
                    {feedback.completedStreak ? (
                      <span className={styles.quizEarnedPill}>
                        <Star size={14} fill="currentColor" />
                        {t('streakCompleted')}
                      </span>
                    ) : feedback.correct ? (
                      <span className={styles.quizStreakPill} data-state="progress">
                        {t(feedback.streak === 1 ? 'streakStep1' : 'streakStep2')}
                      </span>
                    ) : (
                      <span className={styles.quizStreakPill} data-state="reset">
                        {t('streakReset')}
                      </span>
                    )}
                  </div>
                  <p>{feedback.explanation}</p>
                </div>
              )}

              <div className={styles.quizFooter}>
                <button
                  type="button"
                  className={styles.quizActionSecondary}
                  onClick={onClose}
                >
                  {t('backToGame')}
                </button>
                <button
                  type="button"
                  className={styles.quizActionPrimary}
                  disabled={loading || submitting}
                  onClick={() => loadQuestion(subject, category, difficulty)}
                >
                  {t('nextQuestion')}
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )
        )}
        </div>
      )}
    </dialog>
  );
}
