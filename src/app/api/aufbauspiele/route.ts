import { getSession } from '@/lib/auth';
import { getDatabase } from '@/lib/mongodb';
import { play, start } from '@/components/games/engine';
import { gameId, gameSaves } from '@/lib/building-games';

async function context(request: Request) {
  const game = new URL(request.url).searchParams.get('game');
  if (game !== 'city' && game !== 'farm') return new Response(null, { status: 400 });
  const session = await getSession();
  if (!session) return new Response(null, { status: 401 });
  const id = gameId(session.role, session.id, game);
  const saves = gameSaves(await getDatabase());
  const save = await saves.findOne({ _id: id });
  return { id, saves, world: save?.world ?? start(game) };
}

export async function GET(request: Request) {
  const data = await context(request);
  return data instanceof Response
    ? data
    : Response.json(
        { world: data.world, owner: data.id },
        {
          headers: { 'Cache-Control': 'private, no-store' },
        },
      );
}

export async function POST(request: Request) {
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    return new Response(null, { status: 415 });
  const body = await request.json().catch(() => null);
  if (!body?.action) return new Response(null, { status: 400 });
  const data = await context(request);
  if (data instanceof Response) return data;
  const { id, saves, world } = data;
  if (body.owner !== id || body.version !== world.version) return new Response(null, { status: 409 });
  const next = play(world, body.action);
  if (typeof next === 'string') return Response.json({ error: next }, { status: 422 });
  const update = { world: next, updatedAt: new Date() };
  if (!world.version) {
    const result = await saves.updateOne({ _id: id }, { $setOnInsert: update }, { upsert: true });
    if (!result.upsertedCount) return new Response(null, { status: 409 });
  } else {
    const result = await saves.updateOne({ _id: id, 'world.version': world.version }, { $set: update });
    if (!result.matchedCount) return new Response(null, { status: 409 });
  }
  return Response.json({ version: next.version });
}
