'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';
import type { Language } from '@/types';
import type {
  CategoryKey,
  ClientGameQuestion,
  DifficultyKey,
  QuestionFacets,
  QuizRoundItem,
} from '@/lib/game-questions';
import { FlagIcon } from '@/components/FlagIcon';
import {
  Play,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  Settings2,
  Award,
  BookOpen,
  Lightbulb,
  Loader2,
  AlertCircle,
  Scale,
  Flag,
  Map as MapIcon,
  Leaf,
} from 'lucide-react';

interface HighscoreItem {
  id?: string;
  name: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  subjects?: string[];
  categories: string[];
  timeSpentSeconds?: number;
  createdAt: string;
}

interface AnswerFeedback {
  correct: boolean;
  correctIndex: number;
  correctAnswerText: string;
  explanation: string;
}

const LOCAL_STORAGE_HS_KEY = 'atw_geography_quiz_highscores';
const LOCAL_STORAGE_NAME_KEY = 'atw_flagquiz_player_name';

const LANGUAGE_OPTIONS: { code: Language; label: string }[] = [
  { code: 'de', label: 'Deutsch' },
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'es', label: 'Español' },
  { code: 'it', label: 'Italiano' },
];

const UI_TEXT = {
  geoTitle: { de: 'Geographie-Quiz', en: 'Geography Quiz', fr: 'Quiz de géographie', es: 'Quiz de geografía', it: 'Quiz di geografia' },
  geoDesc: {
    de: 'Teste dein Geographiewissen zu Hauptstädten, Flüssen, Gebirgen und mehr.',
    en: 'Test your geography knowledge of capitals, rivers, mountains and more.',
    fr: 'Testez vos connaissances sur les capitales, les fleuves, les montagnes et bien plus encore.',
    es: 'Pon a prueba tus conocimientos sobre capitales, ríos, montañas y mucho más.',
    it: 'Metti alla prova le tue conoscenze su capitali, fiumi, montagne e molto altro.',
  },
  quizLang: {
    de: 'Sprache des Quiz',
    en: 'Quiz Language',
    fr: 'Langue du Quiz',
    es: 'Idioma del Quiz',
    it: 'Lingua del Quiz',
  },
  categoriesHeading: {
    de: '1. Themenbereiche auswählen',
    en: '1. Select Categories',
    fr: '1. Choisir les catégories',
    es: '1. Elegir categorías',
    it: '1. Scegli le categorie',
  },
  difficultyHeading: {
    de: '2. Schwierigkeitsgrad',
    en: '2. Difficulty',
    fr: '2. Difficulté',
    es: '2. Dificultad',
    it: '2. Difficoltà',
  },
  countHeading: {
    de: '3. Anzahl der Fragen',
    en: '3. Number of Questions',
    fr: '3. Nombre de questions',
    es: '3. Número de preguntas',
    it: '3. Numero di domande',
  },
  fairNote: {
    de: 'Alle gewählten Kategorien (inkl. Karten & Orientierung) werden pro Runde gleichmäßig gewichtet.',
    en: 'All selected categories (including Maps & Navigation) are weighted evenly in each round.',
    fr: 'Toutes les catégories sélectionnées (y compris Cartes et orientation) sont pondérées équitablement.',
    es: 'Todas las categorías elegidas (incluida Mapas y orientación) se ponderan de forma equitativa.',
    it: 'Tutte le categorie scelte (inclusa Carte e orientamento) sono ponderate equamente.',
  },
  selectAll: { de: 'Alle auswählen', en: 'Select All', fr: 'Tout sélectionner', es: 'Seleccionar todo', it: 'Seleziona tutto' },
  reset: { de: 'Zurücksetzen', en: 'Reset', fr: 'Réinitialiser', es: 'Restablecer', it: 'Reimposta' },
  questions: { de: 'Fragen', en: 'Questions', fr: 'Questions', es: 'Preguntas', it: 'Domande' },
  all: { de: 'Alle', en: 'All', fr: 'Toutes', es: 'Todas', it: 'Tutte' },
  totalPool: { de: 'Ausgewählter Fragenpool:', en: 'Selected question pool:', fr: 'Questions disponibles :', es: 'Preguntas disponibles:', it: 'Domande disponibili:' },
  needSelection: {
    de: 'Bitte mindestens eine Kategorie und eine Stufe wählen!',
    en: 'Please select at least one category and difficulty level!',
    fr: 'Veuillez choisir au moins une catégorie et un niveau !',
    es: '¡Elige al menos una categoría y un nivel!',
    it: 'Seleziona almeno una categoria e un livello di difficoltà!',
  },
  start: { de: 'Quiz starten', en: 'Start Quiz', fr: 'Démarrer le quiz', es: 'Iniciar Quiz', it: 'Avvia Quiz' },
  loading: { de: 'Fragen werden geladen …', en: 'Loading questions…', fr: 'Chargement des questions…', es: 'Cargando preguntas…', it: 'Caricamento domande…' },
  loadError: { de: 'Fragen konnten nicht geladen werden.', en: 'Could not load questions.', fr: 'Impossible de charger les questions.', es: 'No se pudieron cargar las preguntas.', it: 'Impossibile caricare le domande.' },
  retry: { de: 'Erneut versuchen', en: 'Try again', fr: 'Réessayer', es: 'Reintentar', it: 'Riprova' },
  hint: { de: 'Tipp anzeigen', en: 'Show hint', fr: 'Afficher un indice', es: 'Mostrar pista', it: 'Mostra suggerimento' },
  question: { de: 'Frage', en: 'Question', fr: 'Question', es: 'Pregunta', it: 'Domanda' },
  points: { de: 'Punkte', en: 'Points', fr: 'Points', es: 'Puntos', it: 'Punti' },
  streakSuffix: { de: 'er Serie', en: 'streak', fr: 'de suite', es: 'racha', it: 'di fila' },
  exit: { de: 'Abbrechen', en: 'Exit', fr: 'Quitter', es: 'Salir', it: 'Esci' },
  correct: { de: 'Richtig!', en: 'Correct!', fr: 'Bravo !', es: '¡Correcto!', it: 'Esatto!' },
  incorrect: { de: 'Falsch!', en: 'Incorrect!', fr: 'Faux !', es: '¡Incorrecto!', it: 'Errato!' },
  correctAnswer: { de: 'Richtige Antwort:', en: 'Correct answer:', fr: 'Bonne réponse :', es: 'Respuesta correcta:', it: 'Risposta corretta:' },
  nextQuestion: { de: 'Nächste Frage', en: 'Next Question', fr: 'Question suivante', es: 'Siguiente pregunta', it: 'Prossima domanda' },
  viewResults: { de: 'Zur Auswertung', en: 'View Results', fr: 'Voir les résultats', es: 'Ver resultados', it: 'Mostra risultati' },
  explanation: { de: 'Erklärung & Hintergrund:', en: 'Explanation & Context:', fr: 'Explication :', es: 'Explicación:', it: 'Spiegazione:' },
  leaderboard: { de: 'Aktuelle Bestenliste (Highscore)', en: 'Leaderboard (Highscores)', fr: 'Classement (Meilleurs scores)', es: 'Clasificación (Récords)', it: 'Classifica (Highscore)' },
  noScores: {
    de: 'Noch keine Highscores vorhanden. Sei der Erste auf der Bestenliste!',
    en: 'No highscores recorded yet. Be the first on the leaderboard!',
    fr: 'Aucun score enregistré pour le moment.',
    es: 'Aún no hay puntuaciones registradas.',
    it: 'Nessun punteggio registrato finora.',
  },
  moreQuizzes: {
    de: 'Weitere Spezial-Quizze:',
    en: 'More specialized quizzes:',
    fr: 'Autres quiz spécialisés :',
    es: 'Otros cuestionarios:',
    it: 'Altri quiz specializzati:',
  },
  flagQuiz: { de: 'Flaggenquiz', en: 'Flag Quiz', fr: 'Quiz drapeaux', es: 'Quiz banderas', it: 'Quiz bandiere' },
  mapQuiz: { de: 'Landkartenquiz', en: 'Map Quiz', fr: 'Quiz cartes', es: 'Quiz mapas', it: 'Quiz mappe' },
  bioQuiz: { de: 'Tiere & Pflanzen', en: 'Animals & Plants', fr: 'Animaux & Plantes', es: 'Animales y plantas', it: 'Animali e piante' },
  rank: { de: 'Rang', en: 'Rank', fr: 'Rang', es: 'Pos.', it: 'Pos.' },
  player: { de: 'Spielername', en: 'Player Name', fr: 'Nom', es: 'Jugador', it: 'Giocatore' },
  scoreCol: { de: 'Punkte', en: 'Score', fr: 'Points', es: 'Puntos', it: 'Punti' },
  accuracy: { de: 'Quote', en: 'Accuracy', fr: 'Précision', es: 'Precisión', it: 'Precisione' },
  topicsCol: { de: 'Fächer / Themen', en: 'Subjects / Topics', fr: 'Matières / Thèmes', es: 'Materias / Temas', it: 'Materie / Temi' },
  dateCol: { de: 'Datum', en: 'Date', fr: 'Date', es: 'Fecha', it: 'Data' },
  overall: { de: 'Gesamt', en: 'All', fr: 'Total', es: 'Todo', it: 'Tutti' },
  allTopics: { de: 'Alle Fächer', en: 'All Subjects', fr: 'Toutes matières', es: 'Todas las materias', it: 'Tutte le materie' },
  saveTitle: { de: 'In die Bestenliste eintragen', en: 'Enter into the Leaderboard', fr: 'Enregistrer au classement', es: 'Guardar en la clasificación', it: 'Salva in classifica' },
  saveDesc: {
    de: 'Trage deinen Wunschnamen ein, um deinen Highscore dauerhaft zu sichern:',
    en: 'Enter your name to save your score to the leaderboard:',
    fr: 'Saisissez votre nom pour sauvegarder votre score :',
    es: 'Introduce tu nombre para guardar tu puntuación:',
    it: 'Inserisci il tuo nome per salvare il punteggio:',
  },
  namePlaceholder: { de: 'Dein Name oder Spitzname', en: 'Your name or nickname', fr: 'Votre nom ou pseudo', es: 'Tu nombre o apodo', it: 'Il tuo nome o nickname' },
  saving: { de: 'Speichert …', en: 'Saving…', fr: 'Enregistrement…', es: 'Guardando…', it: 'Salvataggio…' },
  saved: { de: 'Eingetragen!', en: 'Saved!', fr: 'Enregistré !', es: '¡Guardado!', it: 'Salvato!' },
  saveBtn: { de: 'Score speichern', en: 'Save Score', fr: 'Enregistrer', es: 'Guardar', it: 'Salva' },
  saveSuccess: {
    de: 'Erfolgreich in Bestenliste eingetragen!',
    en: 'Successfully saved to leaderboard!',
    fr: 'Score enregistré dans le classement !',
    es: '¡Guardado en la clasificación!',
    it: 'Salvato in classifica!',
  },
  playAgain: { de: 'Nochmals spielen', en: 'Play Again', fr: 'Rejouer', es: 'Jugar de nuevo', it: 'Gioca ancora' },
  changeSettings: { de: 'Einstellungen ändern', en: 'Change Settings', fr: 'Paramètres', es: 'Configuración', it: 'Impostazioni' },
  seconds: { de: 'Sekunden', en: 'seconds', fr: 'secondes', es: 'segundos', it: 'secondi' },
  bestStreak: { de: 'Beste Serie:', en: 'Best streak:', fr: 'Meilleure série :', es: 'Mejor racha:', it: 'Miglior serie:' },
} as const;

export function GeographyQuiz() {
  const { language, setLanguage } = useLanguage();
  const tx = (key: keyof typeof UI_TEXT) => UI_TEXT[key][language] || UI_TEXT[key].de;

  const [facets, setFacets] = useState<QuestionFacets | null>(null);
  const [facetsLoading, setFacetsLoading] = useState<boolean>(true);
  const [facetsError, setFacetsError] = useState<boolean>(false);

  const [selectedCategories, setSelectedCategories] = useState<CategoryKey[]>([]);
  const [selectedDifficulties, setSelectedDifficulties] = useState<DifficultyKey[]>([
    'easy',
    'medium',
    'hard',
  ]);
  const [selectedQuestionCount, setSelectedQuestionCount] = useState<number>(10);
  const [gameState, setGameState] = useState<'config' | 'playing' | 'result'>('config');
  const initializedRef = useRef<boolean>(false);

  // Gameplay state
  const [roundItems, setRoundItems] = useState<QuizRoundItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedOptionIdx, setSelectedOptionIdx] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [starting, setStarting] = useState<boolean>(false);
  const [playError, setPlayError] = useState<boolean>(false);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [maxStreak, setMaxStreak] = useState<number>(0);
  const [startTime, setStartTime] = useState<number>(0);
  const [totalTimeSpent, setTotalTimeSpent] = useState<number>(0);

  // Highscore state
  const [playerName, setPlayerName] = useState<string>('');
  const [highscores, setHighscores] = useState<HighscoreItem[]>([]);
  const [isSavingHs, setIsSavingHs] = useState<boolean>(false);
  const [hasSavedHs, setHasSavedHs] = useState<boolean>(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  const fetchHighscores = useCallback(async () => {
    let apiScores: HighscoreItem[] = [];
    try {
      const res = await fetch('/api/geographie-quiz/highscore');
      if (res.ok) {
        const data = await res.json();
        if (data.highscores && Array.isArray(data.highscores)) {
          apiScores = data.highscores;
        }
      }
    } catch {
      // Fallback to localStorage
    }

    let localScores: HighscoreItem[] = [];
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_HS_KEY);
      if (raw) localScores = JSON.parse(raw);
    } catch {
      // Ignore storage errors
    }

    const combined = [...apiScores];
    localScores.forEach((ls) => {
      if (!combined.some((c) => c.createdAt === ls.createdAt && c.name === ls.name && c.score === ls.score)) {
        combined.push(ls);
      }
    });

    combined.sort(
      (a, b) =>
        b.score - a.score ||
        b.percentage - a.percentage ||
        (a.timeSpentSeconds || 0) - (b.timeSpentSeconds || 0),
    );
    setHighscores(combined);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function init() {
      try {
        const savedName = localStorage.getItem(LOCAL_STORAGE_NAME_KEY);
        if (savedName) setPlayerName(savedName);
      } catch {
        // Ignore storage errors
      }
      await fetchHighscores();
    }
    init();
    return () => controller.abort();
  }, [fetchHighscores]);

  const loadFacets = useCallback(
    async (lang: Language, signal?: AbortSignal) => {
      try {
        const res = await fetch(`/api/quiz/questions?facetsOnly=1&lang=${lang}`, {
          signal,
          cache: 'no-store',
        });
        if (!res.ok) throw new Error('Facet fetch failed');
        const data = (await res.json()) as { facets: QuestionFacets };
        if (signal?.aborted) return;

        setFacets(data.facets);
        setFacetsError(false);

        if (!initializedRef.current) {
          initializedRef.current = true;
          setSelectedCategories(data.facets.categories.map((cat) => cat.key));
        }
      } catch {
        if (!signal?.aborted) setFacetsError(true);
      } finally {
        if (!signal?.aborted) setFacetsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    const controller = new AbortController();
    async function fetchInitialFacets() {
      await loadFacets(language, controller.signal);
    }
    fetchInitialFacets();
    return () => controller.abort();
  }, [language, loadFacets]);

  const availableCategories = useMemo(() => {
    if (!facets) return [];
    const diffSet = new Set(selectedDifficulties);
    return facets.categories
      .map((cat) => {
        const count = facets.matrix.reduce((sum, entry) => {
          if (entry.category !== cat.key) return sum;
          if (diffSet.size > 0 && !diffSet.has(entry.difficulty)) return sum;
          return sum + entry.count;
        }, 0);
        return { ...cat, filteredCount: count };
      });
  }, [facets, selectedDifficulties]);

  const difficultyCounts = useMemo(() => {
    const counts: Record<DifficultyKey, number> = { easy: 0, medium: 0, hard: 0 };
    if (!facets || selectedCategories.length === 0) return counts;
    const catSet = new Set(selectedCategories);
    for (const entry of facets.matrix) {
      if (catSet.has(entry.category)) {
        counts[entry.difficulty] += entry.count;
      }
    }
    return counts;
  }, [facets, selectedCategories]);

  const totalPoolCount = useMemo(() => {
    if (!facets || selectedCategories.length === 0 || selectedDifficulties.length === 0) {
      return 0;
    }
    const catSet = new Set(selectedCategories);
    const diffSet = new Set(selectedDifficulties);
    return facets.matrix.reduce((sum, entry) => {
      if (catSet.has(entry.category) && diffSet.has(entry.difficulty)) {
        return sum + entry.count;
      }
      return sum;
    }, 0);
  }, [facets, selectedCategories, selectedDifficulties]);

  const toggleCategory = (catKey: CategoryKey) => {
    setSelectedCategories((prev) =>
      prev.includes(catKey) ? prev.filter((c) => c !== catKey) : [...prev, catKey],
    );
  };

  const selectAllCategories = () => {
    setSelectedCategories(availableCategories.map((c) => c.key));
  };

  const toggleDifficulty = (diff: DifficultyKey) => {
    setSelectedDifficulties((prev) =>
      prev.includes(diff) ? prev.filter((d) => d !== diff) : [...prev, diff],
    );
  };

  const startQuiz = useCallback(async () => {
    if (totalPoolCount === 0 || starting) return;
    setStarting(true);
    setPlayError(false);

    const effectiveCount = Math.min(selectedQuestionCount, totalPoolCount, 100);
    const params = new URLSearchParams({
      lang: language,
      categories: selectedCategories.join(','),
      difficulties: selectedDifficulties.join(','),
      count: String(effectiveCount),
    });

    try {
      const res = await fetch(`/api/quiz/questions?${params.toString()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error('Quiz start failed');
      const data = (await res.json()) as { items: QuizRoundItem[] };
      if (!data.items || data.items.length === 0) throw new Error('Empty round');

      setRoundItems(data.items);
      setCurrentIndex(0);
      setSelectedOptionIdx(null);
      setFeedback(null);
      setShowHint(false);
      setScore(0);
      setStreak(0);
      setMaxStreak(0);
      setHasSavedHs(false);
      setSaveSuccessMsg(null);
      setStartTime(Date.now());
      setGameState('playing');
    } catch {
      setPlayError(true);
    } finally {
      setStarting(false);
    }
  }, [
    totalPoolCount,
    starting,
    selectedQuestionCount,
    language,
    selectedCategories,
    selectedDifficulties,
  ]);

  const currentItem = roundItems[currentIndex];
  const currentQuestion: ClientGameQuestion | undefined = currentItem?.question;

  const handleSelectOption = useCallback(
    async (optIdx: number) => {
      if (!currentItem || feedback || submitting) return;
      setSelectedOptionIdx(optIdx);
      setSubmitting(true);
      setPlayError(false);

      try {
        const res = await fetch('/api/quiz/questions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token: currentItem.token,
            answerIndex: optIdx,
            language,
          }),
        });
        if (!res.ok) throw new Error('Verify failed');
        const data = (await res.json()) as AnswerFeedback;
        setFeedback(data);

        if (data.correct) {
          setScore((prev) => prev + 1);
          setStreak((prev) => {
            const next = prev + 1;
            setMaxStreak((best) => (next > best ? next : best));
            return next;
          });
        } else {
          setStreak(0);
        }
      } catch {
        setSelectedOptionIdx(null);
        setPlayError(true);
      } finally {
        setSubmitting(false);
      }
    },
    [currentItem, feedback, submitting, language],
  );

  const handleNextQuestion = useCallback(() => {
    if (currentIndex + 1 < roundItems.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOptionIdx(null);
      setFeedback(null);
      setShowHint(false);
      setPlayError(false);
    } else {
      const timeSpentSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));
      setTotalTimeSpent(timeSpentSec);
      setGameState('result');
      fetchHighscores();
    }
  }, [currentIndex, roundItems.length, startTime, fetchHighscores]);

  useEffect(() => {
    if (gameState !== 'playing') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!feedback && !submitting) {
        if (['1', '2', '3', '4'].includes(e.key)) {
          const optIdx = parseInt(e.key, 10) - 1;
          if (currentQuestion?.options[optIdx] !== undefined) {
            handleSelectOption(optIdx);
          }
        }
      } else if (feedback && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleNextQuestion();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, feedback, submitting, currentQuestion, handleSelectOption, handleNextQuestion]);

  const handleSaveHighscore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hasSavedHs || isSavingHs) return;

    const finalName = playerName.trim() || (language === 'de' ? 'Anonym' : 'Anonymous');
    setIsSavingHs(true);
    try {
      localStorage.setItem(LOCAL_STORAGE_NAME_KEY, finalName);
    } catch {
      // Ignore storage errors
    }

    const allCatSelected =
      availableCategories.length > 0 && selectedCategories.length === availableCategories.length;

    const newHsEntry: HighscoreItem = {
      name: finalName,
      score,
      totalQuestions: roundItems.length,
      percentage: Math.round((score / Math.max(1, roundItems.length)) * 100),
      subjects: ['geography'],
      categories: allCatSelected ? ['alle'] : selectedCategories,
      timeSpentSeconds: totalTimeSpent,
      createdAt: new Date().toISOString(),
    };

    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_HS_KEY);
      const existing: HighscoreItem[] = raw ? JSON.parse(raw) : [];
      existing.push(newHsEntry);
      localStorage.setItem(LOCAL_STORAGE_HS_KEY, JSON.stringify(existing));
    } catch {
      // Ignore storage errors
    }

    try {
      await fetch('/api/geographie-quiz/highscore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newHsEntry),
      });
    } catch {
      // Local copy already saved
    }

    setIsSavingHs(false);
    setHasSavedHs(true);
    setSaveSuccessMsg(tx('saveSuccess'));
    fetchHighscores();
  };

  const getSubjectTitle = (key: string): string => {
    if (key === 'alle') return tx('allTopics');
    return facets?.subjects.find((s) => s.key === key)?.label ?? key;
  };

  const getCategoryTitle = (key: string): string => {
    if (key === 'alle') return tx('all');
    return facets?.categories.find((c) => c.key === key)?.label ?? key;
  };


  const maxSelectableCount = Math.min(totalPoolCount, 100);

  // =============================================================
  // RENDER: CONFIGURATION SCREEN
  // =============================================================
  if (gameState === 'config') {

    return (
      <div className="flagquiz-container">
        <div className="info-box-section">
          <h2>{tx('geoTitle')}</h2>
          <p style={{ fontSize: '14px', lineHeight: 1.6, marginTop: 8 }}>
            {tx('geoDesc')}
          </p>

          <div
            style={{
              marginTop: 12,
              paddingTop: 10,
              borderTop: '1px solid var(--green-border)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 8,
              fontSize: '13px',
            }}
          >
            <strong style={{ color: 'var(--green-dark)' }}>{tx('moreQuizzes')}</strong>
            <Link href="/flaggenquiz" className="nav-btn" style={{ padding: '4px 10px', border: '1px solid var(--green-border)', background: 'var(--bg-white)' }}>
              <Flag style={{ width: 14, height: 14 }} />
              <span style={{ marginLeft: 5 }}>{tx('flagQuiz')}</span>
            </Link>
            <Link href="/landkarten-quiz" className="nav-btn" style={{ padding: '4px 10px', border: '1px solid var(--green-border)', background: 'var(--bg-white)' }}>
              <MapIcon style={{ width: 14, height: 14 }} />
              <span style={{ marginLeft: 5 }}>{tx('mapQuiz')}</span>
            </Link>
            <Link href="/biologie/quiz" className="nav-btn" style={{ padding: '4px 10px', border: '1px solid var(--green-border)', background: 'var(--bg-white)' }}>
              <Leaf style={{ width: 14, height: 14 }} />
              <span style={{ marginLeft: 5 }}>{tx('bioQuiz')}</span>
            </Link>
          </div>
        </div>

        <div className="flagquiz-card">
          {/* Language */}
          <div style={{ marginBottom: 24, paddingBottom: 18, borderBottom: '1px solid var(--border-light)' }}>
            <h3 className="flagquiz-section-title" style={{ border: 'none', padding: 0, marginBottom: 12 }}>
              {tx('quizLang')}
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {LANGUAGE_OPTIONS.map((langOpt) => (
                <button
                  key={langOpt.code}
                  type="button"
                  onClick={() => setLanguage(langOpt.code)}
                  className={`flagquiz-count-btn ${language === langOpt.code ? 'selected' : ''}`}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 16px' }}
                >
                  <FlagIcon lang={langOpt.code} width={20} height={14} />
                  <span>{langOpt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {facetsLoading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '32px 0', color: 'var(--green-dark)' }}>
              <Loader2 style={{ width: 20, height: 20 }} />
              <span>{tx('loading')}</span>
            </div>
          ) : facetsError || !facets ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: '24px 0' }}>
              <span style={{ color: '#b91c1c', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <AlertCircle style={{ width: 18, height: 18 }} />
                {tx('loadError')}
              </span>
              <button
                type="button"
                className="flagquiz-primary-btn"
                onClick={() => {
                  setFacetsLoading(true);
                  loadFacets(language);
                }}
              >
                <RotateCcw style={{ width: 15, height: 15 }} />
                <span>{tx('retry')}</span>
              </button>
            </div>
          ) : (
            <>
              {/* 1. Categories */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                <h3 className="flagquiz-section-title" style={{ margin: 0, border: 'none' }}>
                  {tx('categoriesHeading')}
                </h3>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" onClick={selectAllCategories} className="flagquiz-secondary-btn" style={{ fontSize: 12, padding: '4px 10px' }} disabled={availableCategories.length === 0}>
                    {tx('selectAll')}
                  </button>
                  <button type="button" onClick={() => setSelectedCategories([])} className="flagquiz-secondary-btn" style={{ fontSize: 12, padding: '4px 10px', background: 'transparent' }}>
                    {tx('reset')}
                  </button>
                </div>
              </div>

              <p style={{ fontSize: 12.5, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                <Scale style={{ width: 14, height: 14, color: 'var(--green-dark)', flexShrink: 0 }} />
                <span>{tx('fairNote')}</span>
              </p>

              <div className="continent-select-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
                {availableCategories.map((cat) => {
                  const isSelected = selectedCategories.includes(cat.key);
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => toggleCategory(cat.key)}
                      className={`continent-chip-btn ${isSelected ? 'selected' : ''}`}
                    >
                      <div className="continent-chip-info">
                        <span style={{ fontSize: '14px', color: isSelected ? 'var(--green-dark)' : 'var(--text-color)' }}>
                          {cat.label}
                        </span>
                      </div>
                      <span className="continent-chip-count">{cat.filteredCount.toLocaleString(language)}</span>
                    </button>
                  );
                })}
              </div>

              {/* 2. Difficulties */}
              <h3 className="flagquiz-section-title">{tx('difficultyHeading')}</h3>
              <div className="flagquiz-count-row" style={{ marginBottom: 18 }}>
                {facets.difficulties.map((diff) => {
                  const isSelected = selectedDifficulties.includes(diff.key);
                  return (
                    <button
                      key={diff.key}
                      type="button"
                      onClick={() => toggleDifficulty(diff.key)}
                      className={`flagquiz-count-btn ${isSelected ? 'selected' : ''}`}
                    >
                      {diff.label} ({difficultyCounts[diff.key].toLocaleString(language)})
                    </button>
                  );
                })}
              </div>

              {/* 3. Count */}
              <h3 className="flagquiz-section-title">{tx('countHeading')}</h3>
              <div className="flagquiz-count-row">
                {[10, 20, 50].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setSelectedQuestionCount(num)}
                    className={`flagquiz-count-btn ${selectedQuestionCount === num ? 'selected' : ''}`}
                  >
                    {num} {tx('questions')}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setSelectedQuestionCount(100)}
                  className={`flagquiz-count-btn ${selectedQuestionCount >= 100 ? 'selected' : ''}`}
                >
                  {totalPoolCount > 100 ? `100 ${tx('questions')}` : `${tx('all')} (${maxSelectableCount})`}
                </button>
              </div>

              {playError && (
                <p style={{ color: '#b91c1c', fontSize: 13, marginTop: 12, marginBottom: 0 }}>
                  {tx('loadError')}
                </p>
              )}

              <div className="flagquiz-actions-row">
                <div style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
                  <span>{tx('totalPool')} </span>
                  <strong style={{ color: 'var(--green-dark)' }}>
                    {totalPoolCount.toLocaleString(language)} {tx('questions')}
                  </strong>
                  {totalPoolCount === 0 && (
                    <span style={{ color: '#c62828', display: 'block', marginTop: 4 }}>
                      {tx('needSelection')}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={startQuiz}
                  disabled={totalPoolCount === 0 || starting}
                  className="flagquiz-primary-btn"
                >
                  {starting ? <Loader2 style={{ width: 18, height: 18 }} /> : <Play style={{ width: 18, height: 18 }} />}
                  <span>{starting ? tx('loading') : tx('start')}</span>
                </button>
              </div>
            </>
          )}
        </div>

        {/* Leaderboard */}
        <div className="dashboard-section" style={{ marginTop: 28 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
            <h2 style={{ margin: 0 }}>{tx('leaderboard')}</h2>
          </div>

          {highscores.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '24px 0' }}>
              {tx('noScores')}
            </p>
          ) : (
            <div className="highscore-table-wrapper">
              <table className="dashboard-progress-table">
                <thead>
                  <tr>
                    <th style={{ width: 60 }}>{tx('rank')}</th>
                    <th style={{ textAlign: 'left' }}>{tx('player')}</th>
                    <th>{tx('scoreCol')}</th>
                    <th>{tx('accuracy')}</th>
                    <th>{tx('topicsCol')}</th>
                    <th>{tx('dateCol')}</th>
                  </tr>
                </thead>
                <tbody>
                  {highscores.slice(0, 15).map((entry, idx) => {
                    const rank = idx + 1;
                    const subs = entry.subjects && entry.subjects.length > 0 ? entry.subjects : ['geography'];
                    return (
                      <tr key={entry.id || `${entry.name}-${idx}`}>
                        <td style={{ textAlign: 'center', fontWeight: 700, color: rank <= 3 ? 'var(--green-dark)' : 'var(--text-muted)' }}>
                          {rank}.
                        </td>
                        <td className="dashboard-table-student" style={{ fontWeight: 600, color: 'var(--green-dark)' }}>
                          {entry.name}
                        </td>
                        <td className="dashboard-score-cell">
                          <span className="dashboard-score-badge" style={{ background: 'var(--green-light)', color: 'var(--green-dark)' }}>
                            {entry.score} / {entry.totalQuestions}
                          </span>
                        </td>
                        <td className="dashboard-score-cell">
                          <strong>{entry.percentage}%</strong>
                        </td>
                        <td style={{ textAlign: 'center', fontSize: '12px', color: 'var(--text-muted)' }}>
                          {subs.includes('alle')
                            ? tx('allTopics')
                            : subs.map((s) => getSubjectTitle(s)).join(', ')}
                          {!entry.categories.includes('alle') && entry.categories.length > 0 && entry.categories.length <= 2
                            ? ` (${entry.categories.map((c) => getCategoryTitle(c)).join(', ')})`
                            : ''}
                        </td>
                        <td style={{ textAlign: 'center', fontSize: '12px', color: 'var(--text-muted)' }}>
                          {entry.createdAt ? new Date(entry.createdAt).toLocaleDateString(language === 'de' ? 'de-DE' : 'en-US') : '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =============================================================
  // RENDER: PLAYING SCREEN
  // =============================================================
  if (gameState === 'playing' && currentQuestion) {
    const progressPercent = Math.round(((currentIndex + 1) / roundItems.length) * 100);

    return (
      <div className="flagquiz-container">
        <div className="flagquiz-card" style={{ padding: '20px 24px' }}>
          <div className="flagquiz-status-header">
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <span style={{ fontSize: '18px', fontWeight: 700, color: 'var(--green-dark)' }}>
                {tx('question')} {currentIndex + 1} / {roundItems.length}
              </span>
              <span className="flagquiz-badge" style={{ fontSize: '11px', padding: '2px 8px' }}>
                {currentQuestion.subjectLabel}
              </span>
              <span className="flagquiz-badge" style={{ fontSize: '11px', padding: '2px 8px' }}>
                {currentQuestion.categoryLabel}
              </span>
              <span className="flagquiz-badge" style={{ fontSize: '11px', padding: '2px 8px' }}>
                {currentQuestion.difficultyLabel}
              </span>
            </div>

            <div className="flagquiz-stats-badges">
              {streak >= 2 && (
                <span className="flagquiz-badge" style={{ background: 'var(--green-light)', color: 'var(--green-dark)' }}>
                  <Award style={{ width: 15, height: 15 }} />
                  <span>{streak} {tx('streakSuffix')}</span>
                </span>
              )}

              <span className="flagquiz-badge">
                <CheckCircle2 style={{ width: 15, height: 15, color: '#16a34a' }} />
                <span>{score} {tx('points')}</span>
              </span>

              <button
                type="button"
                onClick={() => setGameState('config')}
                className="flagquiz-secondary-btn"
                style={{ fontSize: 12, padding: '4px 10px' }}
              >
                <Settings2 style={{ width: 14, height: 14 }} />
                <span>{tx('exit')}</span>
              </button>
            </div>
          </div>

          <div className="flagquiz-progress-bar-container">
            <div className="flagquiz-progress-bar-fill" style={{ width: `${progressPercent}%` }} />
          </div>

          <div
            style={{
              background: 'var(--bg-body)',
              border: '1.5px solid var(--green-border)',
              borderRadius: 8,
              padding: '24px 20px',
              marginBottom: 18,
              textAlign: 'center',
            }}
          >
            <h2 style={{ fontSize: '20px', color: 'var(--green-dark)', lineHeight: 1.4, margin: 0, fontWeight: 700 }}>
              {currentQuestion.prompt}
            </h2>
          </div>

          {!feedback && currentQuestion.hint && (
            <div style={{ marginBottom: 16 }}>
              {!showHint ? (
                <button
                  type="button"
                  onClick={() => setShowHint(true)}
                  className="flagquiz-secondary-btn"
                  style={{ fontSize: 12.5, padding: '5px 12px' }}
                >
                  <Lightbulb style={{ width: 14, height: 14 }} />
                  <span>{tx('hint')}</span>
                </button>
              ) : (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 8,
                    padding: '8px 12px',
                    borderRadius: 6,
                    background: '#fef9c3',
                    border: '1px solid #facc15',
                    color: '#713f12',
                    fontSize: 13,
                  }}
                >
                  <Lightbulb style={{ width: 15, height: 15, flexShrink: 0, marginTop: 2 }} />
                  <span>{currentQuestion.hint}</span>
                </div>
              )}
            </div>
          )}

          <div className="quiz-options-grid">
            {currentQuestion.options.map((optText, idx) => {
              const isSelected = selectedOptionIdx === idx;
              const isCorrect = feedback ? idx === feedback.correctIndex : false;

              let btnClass = '';
              if (feedback) {
                if (isCorrect) btnClass = 'correct';
                else if (isSelected) btnClass = 'wrong';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!!feedback || submitting}
                  onClick={() => handleSelectOption(idx)}
                  className={`quiz-option-btn ${btnClass}`}
                  style={{ minHeight: 60 }}
                >
                  <span className="quiz-option-key">{idx + 1}</span>
                  <span style={{ flex: 1, fontSize: '15px' }}>{optText}</span>
                  {feedback && isCorrect && (
                    <CheckCircle2 style={{ width: 18, height: 18, color: '#16a34a', flexShrink: 0 }} />
                  )}
                  {feedback && isSelected && !isCorrect && (
                    <XCircle style={{ width: 18, height: 18, color: '#dc2626', flexShrink: 0 }} />
                  )}
                </button>
              );
            })}
          </div>

          {playError && (
            <p style={{ color: '#b91c1c', fontSize: 13, marginTop: 12, marginBottom: 0 }}>
              {tx('loadError')}
            </p>
          )}

          {feedback && (
            <div
              className={`quiz-feedback-box ${feedback.correct ? 'feedback-correct' : 'feedback-wrong'}`}
              style={{ flexDirection: 'column', alignItems: 'stretch', gap: 14 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <strong style={{ display: 'block', fontSize: '16px', marginBottom: 2 }}>
                    {feedback.correct ? tx('correct') : tx('incorrect')}
                  </strong>
                  <span style={{ fontSize: '14px' }}>
                    {tx('correctAnswer')} <strong>{feedback.correctAnswerText}</strong>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="flagquiz-primary-btn"
                  style={{ padding: '8px 20px', fontSize: '14px' }}
                  autoFocus
                >
                  <span>{currentIndex + 1 < roundItems.length ? tx('nextQuestion') : tx('viewResults')}</span>
                  <ArrowRight style={{ width: 15, height: 15 }} />
                </button>
              </div>

              {feedback.explanation && (
                <div style={{ borderTop: '1px solid rgba(0,0,0,0.1)', paddingTop: 10, marginTop: 2, fontSize: '13.5px', lineHeight: 1.55 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 4 }}>
                    <BookOpen style={{ width: 14, height: 14 }} />
                    <span>{tx('explanation')}</span>
                  </div>
                  <p style={{ margin: 0 }}>{feedback.explanation}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // =============================================================
  // RENDER: RESULT & HIGHSCORE SCREEN
  // =============================================================
  const finalPercentage = Math.round((score / Math.max(1, roundItems.length)) * 100);
  let resultTitle = language === 'de' ? 'Gut gemacht!' : 'Well done!';
  if (finalPercentage === 100) resultTitle = language === 'de' ? 'Perfekt! Volle Punktzahl!' : 'Perfect Score!';
  else if (finalPercentage >= 80) resultTitle = language === 'de' ? 'Ausgezeichnet!' : 'Excellent!';
  else if (finalPercentage >= 50) resultTitle = language === 'de' ? 'Guter Versuch!' : 'Good job!';

  return (
    <div className="flagquiz-container">
      <div className="flagquiz-card" style={{ textAlign: 'center' }}>
        <div className="highscore-result-header">
          <div className="highscore-score-circle">
            <span className="highscore-score-val">{score}/{roundItems.length}</span>
            <span className="highscore-score-label">{finalPercentage}%</span>
          </div>

          <h2 style={{ fontSize: '24px', color: 'var(--green-dark)', marginBottom: 14 }}>
            {resultTitle}
          </h2>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 16, flexWrap: 'wrap', marginBottom: 24 }}>
            <span className="flagquiz-badge" style={{ fontSize: '14px', padding: '6px 14px' }}>
              <Clock style={{ width: 16, height: 16 }} />
              <span>{totalTimeSpent} {tx('seconds')}</span>
            </span>

            {maxStreak >= 2 && (
              <span className="flagquiz-badge" style={{ fontSize: '14px', padding: '6px 14px', background: 'var(--green-light)', color: 'var(--green-dark)' }}>
                <Award style={{ width: 16, height: 16 }} />
                <span>{tx('bestStreak')} {maxStreak}</span>
              </span>
            )}
          </div>
        </div>

        <div className="highscore-name-entry-box" style={{ textAlign: 'left' }}>
          <h3 style={{ fontSize: '16px', color: 'var(--green-dark)', marginBottom: 4 }}>{tx('saveTitle')}</h3>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0 }}>{tx('saveDesc')}</p>

          <form onSubmit={handleSaveHighscore} className="highscore-name-form">
            <input
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder={tx('namePlaceholder')}
              maxLength={30}
              disabled={hasSavedHs || isSavingHs}
              className="login-input"
              style={{ flex: 1 }}
              required
            />
            <button
              type="submit"
              disabled={hasSavedHs || isSavingHs}
              className="flagquiz-primary-btn"
              style={{ whiteSpace: 'nowrap', padding: '10px 20px' }}
            >
              {isSavingHs ? (
                <span>{tx('saving')}</span>
              ) : hasSavedHs ? (
                <>
                  <CheckCircle2 style={{ width: 16, height: 16 }} />
                  <span>{tx('saved')}</span>
                </>
              ) : (
                <span>{tx('saveBtn')}</span>
              )}
            </button>
          </form>

          {saveSuccessMsg && (
            <p style={{ color: '#16a34a', fontSize: '13px', fontWeight: 600, marginTop: 8, marginBottom: 0 }}>
              {saveSuccessMsg}
            </p>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
          <button type="button" onClick={startQuiz} className="flagquiz-primary-btn">
            <RotateCcw style={{ width: 16, height: 16 }} />
            <span>{tx('playAgain')}</span>
          </button>

          <button
            type="button"
            onClick={() => setGameState('config')}
            className="flagquiz-secondary-btn"
            style={{ padding: '12px 20px', fontSize: '15px' }}
          >
            <Settings2 style={{ width: 16, height: 16 }} />
            <span>{tx('changeSettings')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
