import { readdir, readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    json: { type: 'boolean' },
    strict: { type: 'boolean' },
    help: { type: 'boolean' },
  },
});

if (values.help) {
  console.log(`Usage: npm run h5p:audit -- [slug or prefix...] [--json] [--strict]
Read-only scan of H5P manifests and exercises. Prefixes select a batch; omit them
to scan the full catalogue. --strict fails if selected packages have findings.

The scan finds broken or suspicious fields, not incorrect facts. For editorial
review, compare the title, text, questions and first (correct) answer in each
exercise with a reliable source. Keep package IDs stable and rerun the batch
with --strict after editing. Only mark a package fact-checked after that review.`);
  process.exit(0);
}

const root = new URL('../../public/h5p-content/', import.meta.url);
const slugs = (await readdir(root, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .filter((slug) => !positionals.length || positionals.some((prefix) => slug === prefix || slug.startsWith(`${prefix}-`)))
  .sort();

if (!slugs.length) {
  console.error('No H5P packages match the selection.');
  process.exit(2);
}

const spreadsheetMarker = /(?:#(?:ÜBERLAUF!|REF!|VALUE!|BEZUG!|WERT!|N\/A)|(?:^|\n)\s*(?:#Teil\s*\d+:?|a\d+:a\d+)\s*(?:$|\n))/i;
const importedHeading = /(?:^|\n)\s*(?:Fragen|Wahr falsch|Sätze)\s*(?:$|\n)/i;
const comparisonText = (value) => typeof value === 'string'
  ? value.replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|\u00a0/g, ' ')
    .replace(/&#0?39;|&apos;|’/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ').trim()
  : '';
const titleTokens = (value) => comparisonText(value)
  .normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
  .match(/\p{L}{4,}/gu) ?? [];
const coverLabels = new Set([
  'video', 'information', 'informations', 'informationen', 'informacion',
  'informazioni', 'exercises', 'exercices', 'ubungen', 'ejercicios', 'esercitazioni',
]);
const dateQuestion = /^(?:wann\b|(?:in|aus) welchem jahr\b|an welchem (?:datum|tag)\b|wie lautet .*geburtsdatum\b|when\b|(?:in )?(?:which|what) (?:year|month)\b|(?:on )?(?:which|what) (?:date|day)\b|what (?:is|was) .*\bbirth\s*date\b|quand\b|(?:en |a )?quelle (?:annee|date)\b|quel jour\b|(?:en )?que (?:ano|fecha|dia)\b|cuando\b|in quale anno\b|in che (?:anno|data)\b|quando\b)/;
const plausibleDateSerial = /^(?:[3-9]\d{3}|\d{5})$/;
const shortDateNumber = /^\d{1,3}$/;
const brokenSentenceCompletion = /^\s*\*[^*\r\n]+\.\.\.\*\s*[-–—]\s*\.\.\.\s*[01]\s*[.!]?\s*$/;
const brokenSplitSentence = /^\s*\*[^*\r\n]*\|[^*\r\n]*\.\.\.\*\s*[-–—]\s*\.\.\.\s*$/;
const numberedDragPlaceholder = /^\s*\*#\d+\*\s*[-–—]\s*[01]\s*$/;
const statementKey = (value) => comparisonText(value)
  .normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function hasSpreadsheetDate(answers) {
  const options = answers.map(comparisonText);
  if (options.some((answer) => plausibleDateSerial.test(answer))) return true;
  // A short number alone could be a valid historical year. Flag it only if another
  // option has a written date for a much later year.
  return options.some((answer) => shortDateNumber.test(answer)) &&
    options.some((answer) => /\b(?:18|19|20)\d{2}\b/.test(answer) && /\p{L}/u.test(answer));
}

async function checkPackage(slug) {
  const findings = [];
  const positiveStatements = new Set();
  const negativeStatements = new Map();
  const completedSentences = new Set();
  const report = (code, location) => findings.push({ code, location });
  const base = new URL(`${encodeURIComponent(slug)}/`, root);
  const readJson = async (path) => {
    try {
      return JSON.parse((await readFile(new URL(path, base), 'utf8')).replace(/^\uFEFF/, ''));
    } catch {
      report('unreadable-json', path);
    }
  };
  const [manifest, content] = await Promise.all([
    readJson('h5p.json'),
    readJson('content/content.json'),
  ]);
  if (manifest && (!comparisonText(manifest.title) || /^c1$/i.test(manifest.title.trim()))) {
    report('placeholder-title', 'h5p.json:title');
  }
  const manifestWords = titleTokens(manifest?.title);
  const coverWords = (content?.presentation?.slides?.[0]?.elements ?? [])
    .flatMap((element) => {
      const text = element?.action?.params?.text;
      return typeof text === 'string' ? titleTokens(text.split('</p>')[0]) : [];
    })
    .filter((word) => !coverLabels.has(word));
  // Abbreviated or translated titles can differ legitimately. Treat this as a review signal.
  if (manifestWords.length >= 2 && coverWords.length >= 2 && !manifestWords.some((word) => coverWords.includes(word))) {
    report('possible-title-mismatch', 'content.presentation.slides.0');
  }

  function checkOptions(items, location, findingsPrefix) {
    const options = Array.isArray(items) ? items.map(comparisonText) : [];
    if (options.length < 2 || options.some((option) => !option)) {
      report(`${findingsPrefix}-missing-options`, location);
    }
    if (options.length !== new Set(options.map((option) => option.toLowerCase())).size) {
      report(`${findingsPrefix}-duplicate-options`, location);
    }
    if (options.some((option) => spreadsheetMarker.test(option) || importedHeading.test(option))) {
      report('import-placeholder', location);
    }
  }

  function visit(value, location) {
    if (!value || typeof value !== 'object') return;

    const type = typeof value.library === 'string' ? value.library.split(' ')[0] : '';
    const params = value.params;
    if (type === 'H5P.AdvancedText' && spreadsheetMarker.test(params?.text ?? '')) {
      report('import-placeholder', location);
    }
    if (type === 'H5P.DragText') {
      const text = typeof params?.textField === 'string' ? params.textField : '';
      const target = /\*[^*\r\n]+\*/g;
      const exerciseLines = text.split(/\r?\n/).filter((line) => line.match(target));
      if (!exerciseLines.length) {
        report('drag-text-without-target', location);
      } else if (exerciseLines.every((line) => !/[\p{L}\p{N}]/u.test(line.replace(target, '')))) {
        report('drag-text-without-clues', location);
      }
      if (spreadsheetMarker.test(text) || importedHeading.test(text)) report('import-placeholder', location);
      if (exerciseLines.some((line) =>
        brokenSentenceCompletion.test(line) || brokenSplitSentence.test(line) || numberedDragPlaceholder.test(line))) {
        report('broken-sentence-import', location);
      }
      for (const line of exerciseLines) {
        const parts = line.match(/^\*([^*|]+?)\s*\.{3}\*\s*[-–—]\s*\.{3}\s*(.+)$/);
        const sentence = parts ? parts[1] + ' ' + parts[2] : !line.trimStart().startsWith('*') ? line : '';
        const key = statementKey(sentence);
        if (key.split(' ').length >= 5) completedSentences.add(key);
      }
    }
    if (type === 'H5P.SingleChoiceSet') {
      if (!Array.isArray(params?.choices) || !params.choices.length) {
        report('empty-choice-set', location);
      } else {
        params.choices.forEach((question, index) => {
          const itemLocation = `${location}.params.choices.${index}`;
          const prompt = comparisonText(question?.question);
          if (!prompt) report('empty-question', itemLocation);
          else if (spreadsheetMarker.test(prompt) || importedHeading.test(prompt)) report('import-placeholder', itemLocation);
          const datePrompt = prompt.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/^¿/, '');
          if (dateQuestion.test(datePrompt) && Array.isArray(question?.answers) && hasSpreadsheetDate(question.answers)) {
            report('possible-spreadsheet-date', itemLocation);
          }
          checkOptions(question?.answers, itemLocation, 'choice');
        });
      }
    }
    if (type === 'H5P.Summary') {
      if (!Array.isArray(params?.summaries) || !params.summaries.length) {
        report('empty-summary', location);
      } else {
        params.summaries.forEach((item, index) => {
          const itemLocation = `${location}.params.summaries.${index}`;
          checkOptions(item?.summary, itemLocation, 'summary');
          if (!Array.isArray(item?.summary)) return;
          item.summary.forEach((statement, optionIndex) => {
            const key = statementKey(statement);
            if (key.split(' ').length < 5) return;
            if (optionIndex === 0) positiveStatements.add(key);
            else negativeStatements.set(key, itemLocation);
          });
        });
      }
    }
    for (const [key, child] of Object.entries(value)) visit(child, `${location}.${key}`);
  }

  visit(content, 'content');
  for (const [statement, location] of negativeStatements) {
    if (positiveStatements.has(statement) || completedSentences.has(statement)) {
      report('contradictory-statement', location);
    }
  }
  return { slug, title: manifest?.title, findings };
}

const flagged = [];
let cursor = 0;
await Promise.all(Array.from({ length: 16 }, async () => {
  while (cursor < slugs.length) {
    const result = await checkPackage(slugs[cursor++]);
    if (result.findings.length) flagged.push(result);
  }
}));
flagged.sort((a, b) => a.slug.localeCompare(b.slug, 'en', { numeric: true }));

const counts = {};
for (const { findings } of flagged) {
  for (const code of new Set(findings.map((item) => item.code))) {
    counts[code] = (counts[code] ?? 0) + 1;
  }
}

if (values.json) {
  console.log(JSON.stringify({ scanned: slugs.length, flagged: flagged.length, counts, packages: flagged }, null, 2));
} else {
  console.log(`${slugs.length} packages scanned; ${flagged.length} flagged for review.`);
  for (const [code, count] of Object.entries(counts).sort(([a], [b]) => a.localeCompare(b))) {
    console.log(`  ${code}: ${count} packages`);
  }
  for (const { slug, findings } of flagged.slice(0, 20)) {
    console.log(`  ${slug}: ${[...new Set(findings.map((item) => item.code))].join(', ')}`);
  }
  if (flagged.length > 20) console.log('Use --json for all packages and field locations.');
}

if (values.strict && flagged.length) process.exitCode = 1;
