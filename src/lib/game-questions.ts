import type { Language } from '@/types';
import { getDatabase } from './mongodb';
import labels from '@/data/game-questions/labels.json';

type Text = Record<Language, string>;
type Selection = {
  subject: keyof typeof labels.subject;
  category?: keyof typeof labels.category;
  difficulty?: keyof typeof labels.difficulty;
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
