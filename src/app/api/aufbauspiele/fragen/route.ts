import { getSession } from '@/lib/auth';
import { getDatabase } from '@/lib/mongodb';
import { gameId, gameSaves } from '@/lib/building-games';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { getStars, recordQuizOutcome, start } from '@/components/games/engine';
import {
  getQuestionFacets,
  isCategoryKey,
  isDifficultyKey,
  isLanguage,
  isSubjectKey,
  pickGameQuestion,
  verifyGameQuestionAnswer,
} from '@/lib/game-questions';

const NO_STORE = { 'Cache-Control': 'private, no-store' };

export async function GET(request: Request) {
  const rl = checkRateLimit(`aufbauspiele:q:get:${getClientIp(request)}`, 60, 60_000);
  if (!rl.allowed) {
    return Response.json({ error: 'Too many requests' }, { status: 429, headers: NO_STORE });
  }

  const params = new URL(request.url).searchParams;
  const langParam = params.get('lang') ?? 'de';
  const lang = isLanguage(langParam) ? langParam : 'de';

  const rawSubject = params.get('subject');
  const rawCategory = params.get('category');
  const rawDifficulty = params.get('difficulty');

  const subject = rawSubject && rawSubject !== 'all' && isSubjectKey(rawSubject) ? rawSubject : undefined;
  const category = rawCategory && rawCategory !== 'all' && isCategoryKey(rawCategory) ? rawCategory : undefined;
  const difficulty =
    rawDifficulty && rawDifficulty !== 'all' && isDifficultyKey(rawDifficulty) ? rawDifficulty : undefined;

  const excludeIds = (params.get('exclude') ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
    .slice(0, 100);

  const facets = await getQuestionFacets(lang);
  let picked = await pickGameQuestion({ language: lang, subject, category, difficulty, excludeIds });
  if (!picked && (subject || category || difficulty)) {
    picked = await pickGameQuestion({ language: lang, excludeIds });
  }
  if (!picked) {
    return Response.json({ error: 'No questions available' }, { status: 404, headers: NO_STORE });
  }

  return Response.json({ facets, ...picked }, { headers: NO_STORE });
}

export async function POST(request: Request) {
  const rl = checkRateLimit(`aufbauspiele:q:post:${getClientIp(request)}`, 60, 60_000);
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
  const game = body?.game;
  const owner = typeof body?.owner === 'string' && body.owner ? body.owner : '';
  const version = body?.version;

  if (
    typeof token !== 'string' ||
    !Number.isInteger(answerIndex) ||
    answerIndex < 0 ||
    answerIndex > 3 ||
    !isLanguage(language) ||
    (game !== 'city' && game !== 'farm')
  ) {
    return new Response(null, { status: 400 });
  }

  if (owner) {
    const session = await getSession();
    if (!session) return new Response(null, { status: 401 });
    const id = gameId(session.role, session.id, game);
    if (owner !== id || !Number.isInteger(version)) return new Response(null, { status: 409 });

    const saves = gameSaves(await getDatabase());
    const save = await saves.findOne({ _id: id });
    const world = save?.world ?? start(game);
    if (version !== world.version) return new Response(null, { status: 409 });

    const result = await verifyGameQuestionAnswer(token, answerIndex, language);
    if (!result) {
      return Response.json({ error: 'Invalid or expired question' }, { status: 400, headers: NO_STORE });
    }

    const outcome = recordQuizOutcome(world, result.correct);
    if (outcome.world !== world) {
      const update = { world: outcome.world, updatedAt: new Date() };
      if (!world.version) {
        const write = await saves.updateOne({ _id: id }, { $setOnInsert: update }, { upsert: true });
        if (!write.upsertedCount) return new Response(null, { status: 409 });
      } else {
        const write = await saves.updateOne({ _id: id, 'world.version': world.version }, { $set: update });
        if (!write.matchedCount) return new Response(null, { status: 409 });
      }
    }

    return Response.json(
      {
        ...result,
        earnedStars: outcome.earnedStars,
        streak: outcome.streak,
        completedStreak: outcome.completedStreak,
        stars: getStars(outcome.world),
        version: outcome.world.version,
      },
      { headers: NO_STORE },
    );
  }

  const result = await verifyGameQuestionAnswer(token, answerIndex, language);
  if (!result) {
    return Response.json({ error: 'Invalid or expired question' }, { status: 400, headers: NO_STORE });
  }
  return Response.json(result, { headers: NO_STORE });
}
