import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { MongoClient } from 'mongodb';
import nextEnv from '@next/env';

const read = async name => JSON.parse(await readFile(new URL('../src/data/game-questions/' + name + '.json', import.meta.url), 'utf8'));
const readQuestions = async subject => {
  const directory = new URL('../src/data/game-questions/', import.meta.url);
  const files = (await readdir(directory)).filter(file => file === subject + '.json' || file.startsWith(subject + '-extra-'));
  return (await Promise.all(files.map(file => read(file.replace(/.json$/, ''))))).flat();
};
const labels = await read('labels');
const languages = ['de', 'en', 'fr', 'es', 'it'];
const ids = new Set();
const prompts = new Set();
const documents = [];

function checkText(text, context, requiredLanguages = languages) {
  assert.deepEqual(Object.keys(text).sort(), [...requiredLanguages].sort(), context + ': Sprachfelder');
  for (const language of requiredLanguages) {
    const value = text?.[language];
    assert(typeof value === 'string' && value.trim().length && value === value.trim(), context + ': ' + language);
    assert(!/\((?:[^()]*frage\s*\d+|[^()]*katalog[^()]*)\)/iu.test(value), context + ': Platzhalter ' + language);
  }
}

for (const group of Object.values(labels)) {
  for (const [key, text] of Object.entries(group)) checkText(text, key);
}

for (const subject of Object.keys(labels.subject)) {
  const questions = await readQuestions(subject);
  assert(Array.isArray(questions) && questions.length, subject);
  for (const { id, ...q } of questions) {
    assert.match(id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert(!ids.has(id), 'Doppelte ID: ' + id);
    ids.add(id);
    assert.equal(q.subject, subject, id);
    if (q.languageScope !== undefined) assert(languages.includes(q.languageScope), id + ': Sprachbereich');
    assert(Object.hasOwn(labels.category, q.category), id + ': Kategorie');
    assert(Object.hasOwn(labels.difficulty, q.difficulty), id + ': Schwierigkeit');
    assert(Array.isArray(q.wrongAnswers) && q.wrongAnswers.length === 3, id + ': falsche Antworten');
    const scopedLanguages = q.languageScope ? [q.languageScope] : languages;
    for (const field of ['question', 'correctAnswer', 'explanation', 'hint']) checkText(q[field], id + ': ' + field, scopedLanguages);
    q.wrongAnswers.forEach((value, i) => checkText(value, id + ': wrongAnswers ' + i, scopedLanguages));
    for (const lang of scopedLanguages) {
      const normalize = value => value[lang].normalize('NFKC').replace(/\s+/g, ' ').toLocaleLowerCase(lang);
      const prompt = lang + ':' + normalize(q.question).replace(/\s*\(\d+\)$/, '').replace(/[?!. ]+$/, '');
      assert(!prompts.has(prompt), id + ': doppelte Frage ' + lang);
      prompts.add(prompt);
      const answers = [q.correctAnswer, ...q.wrongAnswers].map(normalize);
      assert.equal(new Set(answers).size, 4, id + ': doppelte Antwort ' + lang);
    }
    documents.push({ _id: id, ...q });
  }
}
console.log(documents.length + ' Fragen, ' + prompts.size + ' Sprachfassungen geprüft.');

if (process.argv.includes('--sync')) {
  nextEnv.loadEnvConfig(process.cwd());
  const client = new MongoClient(process.env.MONGODB_URI);
  try {
    const db = client.db(process.env.MONGODB_DB || 'atw_neu');
    const collection = db.collection('game_questions');
    await collection.createIndex({ subject: 1, category: 1, difficulty: 1 });
    const result = await collection.bulkWrite(documents.map(({ _id, ...fields }) => ({
      updateOne: { filter: { _id }, update: { $set: fields, $unset: { archivedDuplicateOf: '' } }, upsert: true },
    })));
    const stored = await collection.find({ _id: { $in: [...ids] } }).toArray();
    const byId = new Map(stored.map(doc => [doc._id, doc]));
    for (const doc of documents) {
      for (const [key, value] of Object.entries(doc)) assert.deepEqual(byId.get(doc._id)?.[key], value, doc._id + ': ' + key);
    }
    console.log(collection.namespace, result.upsertedCount, 'neu,', result.modifiedCount, 'aktualisiert,', stored.length, 'verifiziert.');
  } finally {
    await client.close();
  }
}
