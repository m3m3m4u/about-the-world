import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import {
  getQuestionFacets,
  isCategoryKey,
  isDifficultyKey,
  isLanguage,
  isSubjectKey,
  pickQuizRound,
  verifyGameQuestionAnswer,
} from '@/lib/game-questions';

const NO_STORE = { 'Cache-Control': 'private, no-store' };

export async function GET(request: Request) {
  const rl = checkRateLimit(`quiz:q:get:${getClientIp(request)}`, 60, 60_000);
  if (!rl.allowed) {
    return Response.json({ error: 'Too many requests' }, { status: 429, headers: NO_STORE });
  }

  const params = new URL(request.url).searchParams;
  const langParam = params.get('lang') ?? 'de';
  const lang = isLanguage(langParam) ? langParam : 'de';

  const facets = await getQuestionFacets(lang);
  if (params.get('facetsOnly') === '1') {
    return Response.json({ facets }, { headers: NO_STORE });
  }

  const subjectsParam = params.get('subjects');
  const categoriesParam = params.get('categories');
  const difficultiesParam = params.get('difficulties');

  const subjects = subjectsParam
    ? subjectsParam.split(',').map((s) => s.trim()).filter(isSubjectKey)
    : undefined;
  const categories = categoriesParam
    ? categoriesParam.split(',').map((c) => c.trim()).filter(isCategoryKey)
    : undefined;
  const difficulties = difficultiesParam
    ? difficultiesParam.split(',').map((d) => d.trim()).filter(isDifficultyKey)
    : undefined;

  const rawCount = parseInt(params.get('count') ?? '10', 10);
  const count = Number.isFinite(rawCount) ? Math.max(1, Math.min(100, rawCount)) : 10;

  const round = await pickQuizRound({
    language: lang,
    subjects,
    categories,
    difficulties,
    count,
  });

  return Response.json({ facets, ...round }, { headers: NO_STORE });
}

export async function POST(request: Request) {
  const rl = checkRateLimit(`quiz:q:post:${getClientIp(request)}`, 120, 60_000);
  if (!rl.allowed) {
    return Response.json({ error: 'Too many requests' }, { status: 429, headers: NO_STORE });
  }

  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return new Response(null, { status: 415 });
  }

  const body = await request.json().catch(() => null);
  const token = body?.token;
  const answerIndex = body?.answerIndex;
  const language = body?.language;

  if (
    typeof token !== 'string' ||
    !Number.isInteger(answerIndex) ||
    answerIndex < 0 ||
    answerIndex > 3 ||
    !isLanguage(language)
  ) {
    return new Response(null, { status: 400 });
  }

  const result = await verifyGameQuestionAnswer(token, answerIndex, language);
  if (!result) {
    return Response.json({ error: 'Invalid or expired question' }, { status: 400, headers: NO_STORE });
  }

  return Response.json(
    {
      correct: result.correct,
      correctIndex: result.correctIndex,
      correctAnswerText: result.correctAnswerText,
      explanation: result.explanation,
    },
    { headers: NO_STORE },
  );
}
