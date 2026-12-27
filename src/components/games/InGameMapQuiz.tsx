'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  Loader2,
  RotateCcw,
  Star,
  XCircle,
} from 'lucide-react';
import type { Language } from '@/types';
import type { MapQuestionType, MapQuizMode } from '@/data/map_quiz_data';
import { getMapQuizText } from '@/data/map_translations';
import type {
  ClientMapChallenge,
  MapAnswerVerificationResult,
  MapQuizFacets,
} from '@/lib/game-map-quiz';
import type { Game } from './engine';
import { STREAK_FOR_STAR } from './engine';
import type { AppliedQuizOutcome } from './QuizDialog';
import { label, type Label } from './labels';
import styles from './game.module.css';

type MapQuizFeedback = MapAnswerVerificationResult & {
  streak: number;
  completedStreak: boolean;
};

const InteractiveMap = dynamic(
  () => import('@/components/InteractiveMap').then((mod) => mod.InteractiveMap),
  { ssr: false },
);

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export default function InGameMapQuiz({
  game,
  language,
  streak,
  needStarNotice = false,
  owner,
  version,
  busy,
  onApplyOutcome,
  onCelebrateStreak,
  onConflict,
  onClose,
}: {
  game: Game;
  language: Language;
  streak: number;
  needStarNotice?: boolean;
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
  onCelebrateStreak: (completed: boolean) => void;
  onConflict: () => void;
  onClose: () => void;
}) {
  const t = (key: Label) => label(language, key);
  const abortRef = useRef<AbortController | null>(null);
  const seenIdsRef = useRef<string[]>([]);

  const [mode, setMode] = useState<MapQuizMode>('countries');
  const [area, setArea] = useState<string>('europa');
  const [questionType, setQuestionType] = useState<MapQuestionType>('find_on_map');

  const [facets, setFacets] = useState<MapQuizFacets | null>(null);
  const [challenge, setChallenge] = useState<ClientMapChallenge | null>(null);
  const [token, setToken] = useState('');
  const [totalMatching, setTotalMatching] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);
  const [feedback, setFeedback] = useState<MapQuizFeedback | null>(null);

  const loadChallenge = useCallback(
    async (nextMode: MapQuizMode, nextArea: string, nextTask: MapQuestionType) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setLoadError(false);
      setShowHint(false);
      setSelectedOption(null);
      setUserCoords(null);
      setFeedback(null);
      onCelebrateStreak(false);

      const query = new URLSearchParams({
        lang: language,
        mode: nextMode,
        area: nextArea,
        questionType: nextTask,
      });
      if (seenIdsRef.current.length > 0) {
        query.set('exclude', seenIdsRef.current.join(','));
      }

      try {
        const res = await fetch(`/api/aufbauspiele/kartenquiz?${query.toString()}`, {
          signal: controller.signal,
          cache: 'no-store',
        });
        if (!res.ok) throw new Error('Map quiz fetch failed');
        const data = await res.json();
        if (controller.signal.aborted) return;

        if (data.poolReset) seenIdsRef.current = [];
        setFacets(data.facets);
        setChallenge(data.challenge);
        setToken(data.token);
        setTotalMatching(data.totalMatching ?? 0);
      } catch {
        if (!controller.signal.aborted) setLoadError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    },
    [language, onCelebrateStreak],
  );

  useEffect(() => {
    const controller = new AbortController();
    abortRef.current = controller;

    async function initialLoad() {
      const query = new URLSearchParams({
        lang: language,
        mode: 'countries',
        area: 'europa',
        questionType: 'find_on_map',
      });
      try {
        const res = await fetch(`/api/aufbauspiele/kartenquiz?${query.toString()}`, {
          signal: controller.signal,
          cache: 'no-store',
        });
        if (!res.ok) throw new Error('Map quiz fetch failed');
        const data = await res.json();
        if (controller.signal.aborted) return;
        setFacets(data.facets);
        setChallenge(data.challenge);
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
  }, [language]);

  const submitAnswer = async (payload: {
    answerIndex?: number;
    featureId?: string;
    coordinates?: [number, number];
  }) => {
    if (!challenge || !token || submitting || feedback || busy) return;
    setSubmitting(true);
    setLoadError(false);

    try {
      const res = await fetch('/api/aufbauspiele/kartenquiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          language,
          game,
          ...(owner ? { owner, version } : {}),
          ...payload,
        }),
      });
      if (res.status === 409) {
        onConflict();
        return;
      }
      if (!res.ok) throw new Error('Map answer check failed');
      const data = await res.json();

      if (!seenIdsRef.current.includes(challenge.id)) {
        seenIdsRef.current = [...seenIdsRef.current.slice(-99), challenge.id];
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

      onCelebrateStreak(outcome.completedStreak);
      setFeedback({
        ...data,
        earnedStars: outcome.earnedStars,
        streak: outcome.streak,
        completedStreak: outcome.completedStreak,
      });
    } catch {
      setSelectedOption(null);
      setUserCoords(null);
      setLoadError(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleModeChange = (nextMode: MapQuizMode) => {
    const nextArea = nextMode === 'regions' ? 'de' : mode === 'regions' ? 'europa' : area;
    setMode(nextMode);
    setArea(nextArea);
    loadChallenge(nextMode, nextArea, questionType);
  };

  const handleAreaChange = (nextArea: string) => {
    setArea(nextArea);
    loadChallenge(mode, nextArea, questionType);
  };

  const handleTaskChange = (nextTask: MapQuestionType) => {
    setQuestionType(nextTask);
    loadChallenge(mode, area, nextTask);
  };

  const areaOptions = mode === 'regions' ? (facets?.regionSets ?? []) : (facets?.continents ?? []);

  const taskInstruction =
    challenge?.questionType === 'spotlight'
      ? getMapQuizText('taskSpotlight', language)
      : challenge?.questionType === 'satellite_detective'
        ? getMapQuizText('taskDetective', language)
        : getMapQuizText('taskFindOnMap', language);

  return (
    <div className={`${styles.quizBody} ${styles.quizBodyMap}`}>
      <div className={styles.quizMapFilterBar}>
        <label className={styles.quizMapFilterField}>
          <span>{t('mapModeLabel')}</span>
          <select
            value={mode}
            onChange={(e) => handleModeChange(e.target.value as MapQuizMode)}
            disabled={loading || submitting || !facets}
          >
            {(facets?.modes ?? [
              { key: 'countries', label: getMapQuizText('filterCountries', language) },
              { key: 'regions', label: getMapQuizText('filterRegions', language) },
              { key: 'cities', label: getMapQuizText('filterCities', language) },
            ]).map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.quizMapFilterField}>
          <span>{t('mapAreaLabel')}</span>
          <select
            value={area}
            onChange={(e) => handleAreaChange(e.target.value)}
            disabled={loading || submitting || !facets}
          >
            {areaOptions.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.quizMapFilterField}>
          <span>{t('mapTaskLabel')}</span>
          <select
            value={questionType}
            onChange={(e) => handleTaskChange(e.target.value as MapQuestionType)}
            disabled={loading || submitting || !facets}
          >
            {(facets?.questionTypes ?? []).map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>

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
      ) : loadError && !challenge ? (
        <div className={styles.quizState}>
          <AlertCircle size={26} />
          <span>{t('quizError')}</span>
          <button
            type="button"
            className={styles.quizActionPrimary}
            onClick={() => loadChallenge(mode, area, questionType)}
          >
            <RotateCcw size={16} />
            {t('retry')}
          </button>
        </div>
      ) : (
        challenge && (
          <div className={`${styles.quizCard} ${styles.quizCardMap}`}>
            <div className={styles.quizMapPromptHead}>
              <div className={styles.quizMapPromptMain}>
                <div className={styles.quizMeta}>
                  <span className={styles.quizBadge}>{taskInstruction}</span>
                  <span className={styles.quizReward}>
                    <Star size={13} fill="currentColor" />
                    {t('streakLabel')} {feedback?.completedStreak ? STREAK_FOR_STAR : streak}/{STREAK_FOR_STAR}
                  </span>
                  {totalMatching > 0 && (
                    <small className={styles.quizPoolCount}>
                      {totalMatching.toLocaleString(language)}
                    </small>
                  )}
                </div>
                <h3 className={styles.quizPrompt}>
                  {feedback ? feedback.targetName : challenge.promptName}
                </h3>
                {challenge.secondaryInfo && (
                  <p className={styles.quizMapSecondary}>{challenge.secondaryInfo}</p>
                )}
              </div>

              {!feedback && (
                <button
                  type="button"
                  className={styles.quizHintButton}
                  onClick={() => setShowHint((prev) => !prev)}
                >
                  <Lightbulb size={15} />
                  {t('showHint')}
                </button>
              )}
            </div>

            {showHint && !feedback && (
              <div className={styles.quizHintBox}>
                <Lightbulb size={16} />
                <span>{challenge.hint}</span>
              </div>
            )}

            <div className={styles.quizMapWrap}>
              <InteractiveMap
                geojsonUrl={challenge.geojsonFile}
                targetFeatureId={feedback ? feedback.targetId : challenge.targetFeatureId}
                targetName={feedback?.targetName}
                answeredFeatureId={feedback?.answeredFeatureId}
                answeredName={feedback?.answeredName ?? undefined}
                isAnswered={!!feedback}
                isCorrect={!!feedback?.correct}
                highlightCorrectId={feedback?.targetId}
                spotlightMode={challenge.spotlightMode && !feedback}
                targetCoordinates={feedback?.targetCoordinates ?? challenge.targetCoordinates}
                userPlacedCoordinates={userCoords}
                distanceKm={feedback?.distanceKm ?? null}
                center={challenge.center}
                zoom={challenge.zoom}
                onFeatureClick={(featureId) => {
                  if (!challenge.spotlightMode && challenge.mode !== 'cities') {
                    submitAnswer({ featureId });
                  }
                }}
                onMapClick={(lat, lng) => {
                  if (!challenge.spotlightMode && challenge.mode === 'cities') {
                    setUserCoords([lat, lng]);
                    submitAnswer({ coordinates: [lat, lng] });
                  }
                }}
                disabled={submitting || !!feedback || busy}
                height="100%"
              />
            </div>

            {challenge.options && (
              <div className={styles.quizOptions}>
                {challenge.options.map((opt, idx) => {
                  let state: 'idle' | 'correct' | 'wrong' | 'muted' = 'idle';
                  if (feedback) {
                    if (idx === feedback.correctIndex) state = 'correct';
                    else if (idx === selectedOption) state = 'wrong';
                    else state = 'muted';
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      className={styles.quizOption}
                      data-state={state}
                      disabled={submitting || !!feedback || busy}
                      onClick={() => {
                        setSelectedOption(idx);
                        submitAnswer({ answerIndex: idx });
                      }}
                    >
                      <span className={styles.quizLetter}>{OPTION_LETTERS[idx]}</span>
                      <span className={styles.quizOptionText}>{opt}</span>
                      {state === 'correct' && <CheckCircle2 size={18} />}
                      {state === 'wrong' && <XCircle size={18} />}
                    </button>
                  );
                })}
              </div>
            )}

            {loadError && (
              <div className={styles.quizErrorBanner} role="alert">
                <AlertCircle size={16} />
                <span>{t('quizError')}</span>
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
                  <strong>
                    {feedback.ratingText || (feedback.correct ? t('correct') : t('wrong'))}
                  </strong>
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
                <p>
                  {!feedback.correct && feedback.answeredName && (
                    <>
                      ✗ {feedback.answeredName} ·{' '}
                    </>
                  )}
                  {getMapQuizText('wasLookingFor', language)} <strong>{feedback.targetName}</strong>
                  {feedback.distanceKm !== null &&
                    ` • ${getMapQuizText('measuredDistance', language)} ${Math.round(feedback.distanceKm).toLocaleString(language)} km`}
                </p>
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
                onClick={() => loadChallenge(mode, area, questionType)}
              >
                {t('nextQuestion')}
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )
      )}
    </div>
  );
}
