import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import mappingData from '@/data/slug_and_id_map.json';

export interface CatalogExercise {
  id: string;
  title: string;
  subject: string;
  subjectSlug: string;
  topicTitle: string;
  topicSlug: string;
  url: string;
}

function getSubject(slug: string): [name: string, slug: string] {
  if (/geographie|erde|kontinent/.test(slug)) return ['Geographie', 'geographie'];
  if (/nahost|israel|palaestina/.test(slug)) return ['Der Nahostkonflikt', 'der-nahostkonflikt'];
  if (/praesident/.test(slug)) return ['US-Präsidenten', 'praesidenten-der-usa'];
  if (/bundesstaat|usa/.test(slug)) return ['US-Bundesstaaten', 'us-bundesstaaten'];
  if (/laender|land/.test(slug)) return ['Länder der Erde', 'laender-der-erde'];
  if (/bio|tier|pflanze/.test(slug)) return ['Biologie', 'biologie'];
  return ['Allgemein', 'allgemein'];
}

async function loadPackage(slug: string): Promise<CatalogExercise | null> {
  try {
    const manifestPath = join(process.cwd(), 'public', 'h5p-content', slug, 'h5p.json');
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as { title?: string };
    const [subject, subjectSlug] = getSubject(slug);
    return {
      id: slug,
      title: manifest.title?.trim() || slug,
      subject,
      subjectSlug,
      topicTitle: subject,
      topicSlug: subjectSlug,
      url: `/${slug}`,
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

async function loadExercises(): Promise<CatalogExercise[]> {
  // Use the same package IDs as the public exercise routes, independent of the legacy import.
  const slugs = [...new Set(Object.values(mappingData.id_to_package))];
  const list: CatalogExercise[] = [];
  for (let offset = 0; offset < slugs.length; offset += 64) {
    const packages = await Promise.all(slugs.slice(offset, offset + 64).map(loadPackage));
    for (const exercise of packages) {
      if (exercise) list.push(exercise);
    }
  }

  list.push(
    {
      id: 'biologie-quiz',
      title: 'Tiere- und Pflanzenquiz (Artenbestimmung)',
      subject: 'Tiere- und Pflanzenquiz',
      subjectSlug: 'biologie',
      topicTitle: 'Tiere- und Pflanzenquiz',
      topicSlug: 'biologie',
      url: '/biologie/quiz',
    },
    {
      id: 'biologie-tierart-quiz',
      title: 'Tierart-Klassifikation (Säugetier, Vogel, Fisch, Reptil, Amphibie, Wirbellose)',
      subject: 'Tiere- und Pflanzenquiz',
      subjectSlug: 'biologie',
      topicTitle: 'Tiere- und Pflanzenquiz',
      topicSlug: 'biologie',
      url: '/biologie/tierart-quiz',
    },
  );

  const collator = new Intl.Collator('de');
  return list.sort((a, b) => collator.compare(a.subject, b.subject) || collator.compare(a.title, b.title));
}

let catalog: Promise<CatalogExercise[]> | undefined;

export function getAllExercises(): Promise<CatalogExercise[]> {
  return catalog ??= loadExercises().catch((error) => {
    catalog = undefined;
    throw error;
  });
}

export async function getExerciseById(id: string): Promise<CatalogExercise | null> {
  const all = await getAllExercises();
  return all.find((exercise) => exercise.id === id || exercise.id.endsWith(`-${id}`)) || null;
}
