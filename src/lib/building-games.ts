import type { Db, ObjectId } from 'mongodb';
import type { Game, World } from '@/components/games/engine';
import type { SessionPayload } from './auth';

export function gameSaves(db: Db) {
  return db.collection<{ _id: string; world: World; updatedAt: Date }>('building_games');
}

export function gameId(role: SessionPayload['role'], id: string, game: Game) {
  return [role, id, game].join(':');
}

export function deleteGameSaves(db: Db, role: 'student' | 'teacher', ids: ObjectId[]) {
  const keys = ids.flatMap(id => [
    gameId(role, id.toHexString(), 'city'),
    gameId(role, id.toHexString(), 'farm'),
  ]);
  return gameSaves(db).deleteMany({ _id: { $in: keys } });
}
