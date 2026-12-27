import type { WorksheetLink, WorksheetSubject } from '@/lib/arbeitsblaetter';

const origin = 'https://www.lernarena.org';
const categories = { geographie: 'Geographie', biologie: 'Biologie' };
const limit = 50;

function clean(value: unknown) {
  return typeof value === 'string'
    ? value.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&')
        .replace(/\*\*|__|^#+/gm, '').replace(/\s+/g, ' ').trim()
    : '';
}

function worksheet(raw: Record<string, unknown>, subject: WorksheetSubject): WorksheetLink | null {
  const id = raw._id;
  const title = clean(raw.title);
  if (typeof id !== 'string' || !/^[a-f0-9]{24}$/i.test(id) || !title ||
      raw.category !== categories[subject] || raw.isPublished === false) return null;
  const text = clean(raw.descriptionNew) || clean(raw.description);
  const format = title.match(/\s*\((Lückentext und Übungen|mit Lückentext)\)$/i);
  const tags = Array.isArray(raw.tags) ? raw.tags.map(clean).filter(Boolean) : [];
  const description = text.length > 180 ? text.slice(0, 180).replace(/\s+\S*$/, '') + '…' : text;
  return {
    id: 'lernarena-' + id, title: format ? title.slice(0, format.index) : title,
    language: 'de', subject, provider: 'LernArena',
    url: origin + '/shop/produkt/' + id,
    priceLabel: raw.price === 0 ? 'Kostenlos' : typeof raw.price === 'number'
      ? raw.price.toFixed(2).replace('.', ',') + ' €' : 'Preis im Shop',
    description: format && tags.length
      ? 'Lückentext: ' + tags.slice(0, 4).join(', ')
      : description || 'Unterrichtsmaterial für das Fach ' + categories[subject] + '.',
    topics: [categories[subject], ...tags, clean(raw.description).slice(0, 120), format?.[1] ?? ''],
  };
}

export async function GET() {
  const items = new Map<string, WorksheetLink>();
  const signal = AbortSignal.timeout(12000);
  let partial = false;

  async function load(subject: WorksheetSubject, page: number) {
    const params = new URLSearchParams({ cat: categories[subject], page: String(page), limit: String(limit) });
    const response = await fetch(origin + '/api/shop/products?' + params, { signal, next: { revalidate: 3600 } });
    if (!response.ok) throw new Error('LernArena HTTP ' + response.status);
    const data = await response.json();
    if (!data.success || !Array.isArray(data.items) || !Number.isInteger(data.total)) {
      throw new Error('Ungültiger LernArena-Katalog');
    }
    for (const raw of data.items) {
      if (!raw || typeof raw !== 'object') continue;
      const item = worksheet(raw, subject);
      if (item) items.set(item.id, item);
    }
    return Math.ceil(data.total / limit);
  }

  async function catalog(subject: WorksheetSubject) {
    const pages = await load(subject, 1);
    // Limit concurrency and keep successful pages when the shop is unavailable.
    for (let start = 2; start <= pages && !signal.aborted; start += 4) {
      const length = Math.min(4, pages - start + 1);
      const results = await Promise.allSettled(Array.from({ length }, (_, i) => load(subject, start + i)));
      if (results.some(result => result.status === 'rejected')) partial = true;
    }
  }

  const results = await Promise.allSettled([catalog('geographie'), catalog('biologie')]);
  partial ||= signal.aborted || results.some(result => result.status === 'rejected');
  return Response.json({
    items: [...items.values()].sort((a, b) => a.title.localeCompare(b.title, 'de')),
    partial,
  }, { headers: { 'Cache-Control': partial ? 'no-store' : 'public, max-age=900, s-maxage=3600' } });
}
