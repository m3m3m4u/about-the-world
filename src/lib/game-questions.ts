import crypto from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import type { Language } from '@/types';
import { getDatabase } from './mongodb';
import labels from '@/data/game-questions/labels.json';

export type SubjectKey = keyof typeof labels.subject;
export type CategoryKey = keyof typeof labels.category;
export type DifficultyKey = keyof typeof labels.difficulty;

export const STARS_BY_DIFFICULTY: Record<DifficultyKey, number> = {
  easy: 1,
  medium: 2,
  hard: 3,
};

const LANGUAGES: readonly Language[] = ['de', 'en', 'fr', 'es', 'it'];
const DIFFICULTY_ORDER: readonly DifficultyKey[] = ['easy', 'medium', 'hard'];
const SUBJECT_ORDER = Object.keys(labels.subject) as SubjectKey[];
const CATEGORY_ORDER = Object.keys(labels.category) as CategoryKey[];
const FACET_TTL_MS = 5 * 60 * 1000;
const CHALLENGE_TTL_MS = 30 * 60 * 1000;
const SECRET = process.env.AUTH_SECRET || 'atw-fallback-secret-change-me';

type Text = Partial<Record<Language, string>>;
type Selection = {
  subject: SubjectKey;
  category?: CategoryKey;
  difficulty?: DifficultyKey;
};

type GameQuestion = Required<Selection> & {
  _id: string;
  languageScope?: Language;
  archivedDuplicateOf?: string;
  question: Text;
  correctAnswer: Text;
  wrongAnswers: [Text, Text, Text];
  explanation: Text;
  hint: Text;
};

type RawFileQuestion = Omit<GameQuestion, '_id'> & { id: string };

export interface QuestionFacetMatrixEntry {
  subject: SubjectKey;
  category: CategoryKey;
  difficulty: DifficultyKey;
  count: number;
}

export interface QuestionFacets {
  subjects: { key: SubjectKey; label: string; count: number }[];
  categories: {
    key: CategoryKey;
    label: string;
    subjects: SubjectKey[];
    countsBySubject: Partial<Record<SubjectKey, number>>;
    total: number;
  }[];
  difficulties: { key: DifficultyKey; label: string; stars: number }[];
  matrix: QuestionFacetMatrixEntry[];
}

export interface ClientGameQuestion {
  id: string;
  subjectKey: SubjectKey;
  subjectLabel: string;
  categoryKey: CategoryKey;
  categoryLabel: string;
  difficulty: DifficultyKey;
  difficultyLabel: string;
  starsReward: number;
  prompt: string;
  options: [string, string, string, string];
  hint: string;
}

export interface PickedGameQuestion {
  question: ClientGameQuestion;
  token: string;
  totalMatching: number;
  poolReset: boolean;
}

export interface AnswerVerificationResult {
  questionId: string;
  correct: boolean;
  correctIndex: number;
  correctAnswerText: string;
  explanation: string;
  earnedStars: number;
}

export interface QuizRoundItem {
  question: ClientGameQuestion;
  token: string;
}

interface ChallengePayload {
  qid: string;
  seed: string;
  nonce: string;
  exp: number;
}

const facetsCache = new Map<Language, { expiresAt: number; data: QuestionFacets }>();
const usedNonces = new Map<string, number>();
let fallbackQuestionsPromise: Promise<GameQuestion[]> | null = null;

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && LANGUAGES.includes(value as Language);
}

export function isSubjectKey(value: unknown): value is SubjectKey {
  return typeof value === 'string' && Object.hasOwn(labels.subject, value);
}

export function isCategoryKey(value: unknown): value is CategoryKey {
  return typeof value === 'string' && Object.hasOwn(labels.category, value);
}

export function isDifficultyKey(value: unknown): value is DifficultyKey {
  return typeof value === 'string' && Object.hasOwn(labels.difficulty, value);
}

function localizedText(text: Text, language: Language): string {
  return text[language] ?? text.de ?? '';
}

function pruneExpiredNonces(now: number) {
  if (usedNonces.size < 200) return;
  for (const [nonce, exp] of usedNonces.entries()) {
    if (now > exp) usedNonces.delete(nonce);
  }
}

function computePermutation(qid: string, seed: string): [number, number, number, number] {
  const digest = crypto.createHmac('sha256', SECRET).update(`${qid}:${seed}`).digest();
  const order: [number, number, number, number] = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) {
    const j = digest.readUInt32BE((3 - i) * 4) % (i + 1);
    const tmp = order[i];
    order[i] = order[j];
    order[j] = tmp;
  }
  return order;
}

function signChallenge(payload: ChallengePayload): string {
  const b64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(b64).digest('base64url');
  return `${b64}.${sig}`;
}

function parseChallenge(token: string): ChallengePayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [b64, sig] = parts;
  if (!b64 || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SECRET).update(b64).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(b64, 'base64url').toString('utf-8')) as Partial<ChallengePayload>;
    if (
      typeof parsed.qid !== 'string' ||
      typeof parsed.seed !== 'string' ||
      typeof parsed.nonce !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    return parsed as ChallengePayload;
  } catch {
    return null;
  }
}

async function loadFallbackQuestions(): Promise<GameQuestion[]> {
  if (!fallbackQuestionsPromise) {
    fallbackQuestionsPromise = (async () => {
      const dir = path.join(process.cwd(), 'src', 'data', 'game-questions');
      const files = (await readdir(dir)).filter((file) => file.endsWith('.json') && file !== 'labels.json');
      const batches = await Promise.all(
        files.map(async (file) => {
          const raw = await readFile(path.join(dir, file), 'utf-8');
          return JSON.parse(raw) as RawFileQuestion[];
        }),
      );
      return batches
        .flat()
        .map(({ id, ...rest }) => ({ _id: id, ...rest }))
        .filter((q) => !q.archivedDuplicateOf);
    })();
  }
  return fallbackQuestionsPromise;
}

function filterFallback(
  questions: GameQuestion[],
  filter: { language: Language; subject?: SubjectKey; category?: CategoryKey; difficulty?: DifficultyKey },
): GameQuestion[] {
  return questions.filter(
    (q) =>
      (!q.languageScope || q.languageScope === filter.language) &&
      (!filter.subject || q.subject === filter.subject) &&
      (!filter.category || q.category === filter.category) &&
      (!filter.difficulty || q.difficulty === filter.difficulty),
  );
}

async function buildCollectionQuery(filter: {
  language: Language;
  subject?: SubjectKey;
  category?: CategoryKey;
  difficulty?: DifficultyKey;
}) {
  const db = await getDatabase();
  const collection = db.collection<GameQuestion>('game_questions');
  const query: Record<string, unknown> = {
    archivedDuplicateOf: { $exists: false },
    $or: [{ languageScope: { $exists: false } }, { languageScope: filter.language }],
  };
  if (filter.subject) query.subject = filter.subject;
  if (filter.category) query.category = filter.category;
  if (filter.difficulty) query.difficulty = filter.difficulty;
  return { collection, query };
}

function buildFacetsFromMatrix(matrix: QuestionFacetMatrixEntry[], language: Language): QuestionFacets {
  const subjectCounts = new Map<SubjectKey, number>();
  const categoryTotals = new Map<CategoryKey, number>();
  const categorySubjects = new Map<CategoryKey, Map<SubjectKey, number>>();

  for (const entry of matrix) {
    subjectCounts.set(entry.subject, (subjectCounts.get(entry.subject) ?? 0) + entry.count);
    categoryTotals.set(entry.category, (categoryTotals.get(entry.category) ?? 0) + entry.count);
    let bySubject = categorySubjects.get(entry.category);
    if (!bySubject) {
      bySubject = new Map<SubjectKey, number>();
      categorySubjects.set(entry.category, bySubject);
    }
    bySubject.set(entry.subject, (bySubject.get(entry.subject) ?? 0) + entry.count);
  }

  const subjects = SUBJECT_ORDER.filter((key) => (subjectCounts.get(key) ?? 0) > 0).map((key) => ({
    key,
    label: labels.subject[key][language],
    count: subjectCounts.get(key) ?? 0,
  }));

  const categories = CATEGORY_ORDER.filter((key) => (categoryTotals.get(key) ?? 0) > 0).map((key) => {
    const bySubject = categorySubjects.get(key)!;
    const countsBySubject: Partial<Record<SubjectKey, number>> = {};
    const subjKeys = SUBJECT_ORDER.filter((s) => bySubject.has(s));
    for (const s of subjKeys) countsBySubject[s] = bySubject.get(s);
    return {
      key,
      label: labels.category[key][language],
      subjects: subjKeys,
      countsBySubject,
      total: categoryTotals.get(key) ?? 0,
    };
  });

  const difficulties = DIFFICULTY_ORDER.map((key) => ({
    key,
    label: labels.difficulty[key][language],
    stars: STARS_BY_DIFFICULTY[key],
  }));

  return { subjects, categories, difficulties, matrix };
}

export async function getQuestionFacets(language: Language): Promise<QuestionFacets> {
  const now = Date.now();
  const cached = facetsCache.get(language);
  if (cached && cached.expiresAt > now) return cached.data;

  let matrix: QuestionFacetMatrixEntry[] = [];
  const { collection, query } = await buildCollectionQuery({ language });
  const rows = await collection
    .aggregate<{ _id: { subject: SubjectKey; category: CategoryKey; difficulty: DifficultyKey }; count: number }>([
      { $match: query },
      {
        $group: {
          _id: { subject: '$subject', category: '$category', difficulty: '$difficulty' },
          count: { $sum: 1 },
        },
      },
    ])
    .toArray();

  if (rows.length > 0) {
    matrix = rows
      .filter((row) => isSubjectKey(row._id.subject) && isCategoryKey(row._id.category) && isDifficultyKey(row._id.difficulty))
      .map((row) => ({
        subject: row._id.subject,
        category: row._id.category,
        difficulty: row._id.difficulty,
        count: row.count,
      }));
  } else {
    const fallback = filterFallback(await loadFallbackQuestions(), { language });
    const counts = new Map<string, QuestionFacetMatrixEntry>();
    for (const q of fallback) {
      const key = `${q.subject}|${q.category}|${q.difficulty}`;
      const existing = counts.get(key);
      if (existing) existing.count += 1;
      else counts.set(key, { subject: q.subject, category: q.category, difficulty: q.difficulty, count: 1 });
    }
    matrix = [...counts.values()];
  }

  const data = buildFacetsFromMatrix(matrix, language);
  facetsCache.set(language, { expiresAt: now + FACET_TTL_MS, data });
  return data;
}

function shuffleInPlace<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
  return items;
}

function buildClientChallenge(chosen: GameQuestion, language: Language): {
  question: ClientGameQuestion;
  token: string;
} {
  const seed = crypto.randomBytes(16).toString('hex');
  const order = computePermutation(chosen._id, seed);
  const rawAnswers = [
    localizedText(chosen.correctAnswer, language),
    ...chosen.wrongAnswers.map((answer) => localizedText(answer, language)),
  ];
  const options = order.map((idx) => rawAnswers[idx]) as [string, string, string, string];
  const nonce = crypto.randomBytes(12).toString('hex');
  const token = signChallenge({
    qid: chosen._id,
    seed,
    nonce,
    exp: Date.now() + CHALLENGE_TTL_MS,
  });

  return {
    question: {
      id: chosen._id,
      subjectKey: chosen.subject,
      subjectLabel: labels.subject[chosen.subject][language],
      categoryKey: chosen.category,
      categoryLabel: labels.category[chosen.category][language],
      difficulty: chosen.difficulty,
      difficultyLabel: labels.difficulty[chosen.difficulty][language],
      starsReward: STARS_BY_DIFFICULTY[chosen.difficulty],
      prompt: localizedText(chosen.question, language),
      options,
      hint: localizedText(chosen.hint, language),
    },
    token,
  };
}

function pickFairCandidate<T extends { _id: string; subject: SubjectKey; category: CategoryKey }>(
  pool: T[],
): T {
  const bucketMap = new Map<string, T[]>();
  for (const item of pool) {
    const key = `${item.subject}:${item.category}`;
    const list = bucketMap.get(key);
    if (list) list.push(item);
    else bucketMap.set(key, [item]);
  }
  const buckets = [...bucketMap.values()];
  const chosenBucket = buckets[crypto.randomInt(buckets.length)];
  return chosenBucket[crypto.randomInt(chosenBucket.length)];
}

export async function pickGameQuestion(params: {
  language: Language;
  subject?: SubjectKey;
  category?: CategoryKey;
  difficulty?: DifficultyKey;
  excludeIds?: string[];
}): Promise<PickedGameQuestion | null> {
  const { language, subject, category, difficulty, excludeIds = [] } = params;
  const excluded = new Set(excludeIds);

  const { collection, query } = await buildCollectionQuery({ language, subject, category, difficulty });
  const idDocs = await collection
    .find(query, { projection: { _id: 1, subject: 1, category: 1 } })
    .toArray();

  let chosen: GameQuestion | null = null;
  let totalMatching = idDocs.length;
  let poolReset = false;

  if (idDocs.length > 0) {
    const available = idDocs.filter((doc) => !excluded.has(doc._id));
    const pool = available.length > 0 ? available : idDocs;
    poolReset = available.length === 0;
    const chosenHeader = pickFairCandidate(pool);
    chosen = await collection.findOne({ _id: chosenHeader._id });
  } else {
    // Only fall back to local JSON if the DB collection has no active questions at all
    const activeCount = await collection.countDocuments({ archivedDuplicateOf: { $exists: false } }, { limit: 1 });
    if (activeCount === 0) {
      const fallback = filterFallback(await loadFallbackQuestions(), { language, subject, category, difficulty });
      totalMatching = fallback.length;
      if (fallback.length === 0) return null;
      const available = fallback.filter((q) => !excluded.has(q._id));
      const pool = available.length > 0 ? available : fallback;
      poolReset = available.length === 0;
      chosen = pickFairCandidate(pool);
    } else {
      return null;
    }
  }

  if (!chosen) return null;

  const { question, token } = buildClientChallenge(chosen, language);
  return {
    question,
    token,
    totalMatching,
    poolReset,
  };
}

export async function pickQuizRound(params: {
  language: Language;
  subjects?: SubjectKey[];
  categories?: CategoryKey[];
  difficulties?: DifficultyKey[];
  count: number;
}): Promise<{ items: QuizRoundItem[]; totalMatching: number }> {
  const { language, subjects, categories, difficulties } = params;
  const targetCount = Math.max(1, Math.min(100, Math.floor(params.count) || 10));

  const db = await getDatabase();
  const collection = db.collection<GameQuestion>('game_questions');
  const query: Record<string, unknown> = {
    archivedDuplicateOf: { $exists: false },
    $or: [{ languageScope: { $exists: false } }, { languageScope: language }],
  };
  if (subjects && subjects.length > 0) query.subject = { $in: subjects };
  if (categories && categories.length > 0) query.category = { $in: categories };
  if (difficulties && difficulties.length > 0) query.difficulty = { $in: difficulties };

  let candidates: { _id: string; subject: SubjectKey; category: CategoryKey }[] = await collection
    .find(query, { projection: { _id: 1, subject: 1, category: 1 } })
    .toArray();
  let usingFallback = false;
  let fallbackMap: Map<string, GameQuestion> | null = null;

  if (candidates.length === 0) {
    const activeCount = await collection.countDocuments({ archivedDuplicateOf: { $exists: false } }, { limit: 1 });
    if (activeCount === 0) {
      const subjectSet = subjects && subjects.length > 0 ? new Set(subjects) : null;
      const categorySet = categories && categories.length > 0 ? new Set(categories) : null;
      const difficultySet = difficulties && difficulties.length > 0 ? new Set(difficulties) : null;
      const fallbackAll = (await loadFallbackQuestions()).filter(
        (q) =>
          (!q.languageScope || q.languageScope === language) &&
          (!subjectSet || subjectSet.has(q.subject)) &&
          (!categorySet || categorySet.has(q.category)) &&
          (!difficultySet || difficultySet.has(q.difficulty)),
      );
      usingFallback = true;
      fallbackMap = new Map(fallbackAll.map((q) => [q._id, q]));
      candidates = fallbackAll.map((q) => ({ _id: q._id, subject: q.subject, category: q.category }));
    }
  }

  const totalMatching = candidates.length;
  if (totalMatching === 0) {
    return { items: [], totalMatching: 0 };
  }

  // Group by (subject, category) and pick round-robin across buckets for fair weighting
  const bucketMap = new Map<string, string[]>();
  for (const item of candidates) {
    const key = `${item.subject}:${item.category}`;
    const list = bucketMap.get(key);
    if (list) list.push(item._id);
    else bucketMap.set(key, [item._id]);
  }
  let activeBuckets = [...bucketMap.values()].map((ids) => shuffleInPlace(ids));

  const limit = Math.min(targetCount, totalMatching);
  const selectedIds: string[] = [];
  while (selectedIds.length < limit && activeBuckets.length > 0) {
    shuffleInPlace(activeBuckets);
    for (const bucket of activeBuckets) {
      if (selectedIds.length >= limit) break;
      const id = bucket.pop();
      if (id) selectedIds.push(id);
    }
    activeBuckets = activeBuckets.filter((bucket) => bucket.length > 0);
  }
  shuffleInPlace(selectedIds);

  const byId = usingFallback
    ? fallbackMap!
    : new Map(
        (await collection.find({ _id: { $in: selectedIds } }).toArray()).map((doc) => [doc._id, doc]),
      );

  const items: QuizRoundItem[] = [];
  for (const id of selectedIds) {
    const doc = byId.get(id);
    if (!doc) continue;
    items.push(buildClientChallenge(doc, language));
  }

  return { items, totalMatching };
}

export async function verifyGameQuestionAnswer(
  token: string,
  answerIndex: number,
  language: Language,
): Promise<AnswerVerificationResult | null> {
  const now = Date.now();
  pruneExpiredNonces(now);

  const payload = parseChallenge(token);
  if (!payload || now > payload.exp) return null;
  if (usedNonces.has(payload.nonce)) return null;

  const db = await getDatabase();
  const collection = db.collection<GameQuestion>('game_questions');
  let question = await collection.findOne({ _id: payload.qid, archivedDuplicateOf: { $exists: false } });
  if (!question) {
    const activeCount = await collection.countDocuments({ archivedDuplicateOf: { $exists: false } }, { limit: 1 });
    if (activeCount === 0) {
      question = (await loadFallbackQuestions()).find((q) => q._id === payload.qid) ?? null;
    }
  }
  if (!question) return null;

  usedNonces.set(payload.nonce, payload.exp);

  const order = computePermutation(question._id, payload.seed);
  const correctIndex = order.indexOf(0);
  const correct = answerIndex === correctIndex;
  return {
    questionId: question._id,
    correct,
    correctIndex,
    correctAnswerText: localizedText(question.correctAnswer, language),
    explanation: localizedText(question.explanation, language),
    earnedStars: correct ? STARS_BY_DIFFICULTY[question.difficulty] : 0,
  };
}

// Server-side catalog shared by both games. Keep answer keys off public routes.
export async function getGameQuestions(selection: Selection, language: Language) {
  const db = await getDatabase();
  const questions = await db.collection<GameQuestion>('game_questions').find({
    ...selection,
    archivedDuplicateOf: { $exists: false },
    $or: [{ languageScope: { $exists: false } }, { languageScope: language }],
  }).sort({ _id: 1 }).toArray();
  return questions.map(q => ({
    id: q._id,
    subject: labels.subject[q.subject][language],
    category: labels.category[q.category][language],
    difficulty: labels.difficulty[q.difficulty][language],
    question: q.question[language],
    correctAnswer: q.correctAnswer[language],
    wrongAnswers: q.wrongAnswers.map(answer => answer[language]),
    explanation: q.explanation[language],
    hint: q.hint[language],
  }));
}
