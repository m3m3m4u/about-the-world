import { MongoClient, ServerApiVersion } from 'mongodb';

if (!process.env.MONGODB_URI) {
  throw new Error('Please add your Mongo URI to .env.local (MONGODB_URI)');
}

const uri = process.env.MONGODB_URI;
const options = {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
};

declare global {
  var _atwMongoClient: MongoClient | undefined;
}

// Share the pool, not a rejected initial connection. The driver coalesces
// concurrent connect calls and allows a new attempt after a failed one.
const client = process.env.NODE_ENV === 'development'
  ? (global._atwMongoClient ??= new MongoClient(uri, options))
  : new MongoClient(uri, options);

export async function getDatabase(dbName?: string) {
  await client.connect();
  return client.db(dbName || process.env.MONGODB_DB || 'atw_neu');
}
