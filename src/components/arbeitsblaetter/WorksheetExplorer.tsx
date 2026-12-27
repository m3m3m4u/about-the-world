'use client';

import { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Search } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { getWorksheetUi, type WorksheetLink } from '@/lib/arbeitsblaetter';
import { useWorksheets } from './useWorksheets';
import WorksheetLinkCard from './WorksheetLinkCard';
import styles from './worksheets.module.css';

const pageSize = 12;
const labels = {
  de: ['Alle Anbieter', 'Alle Preise', 'Kostenlos', 'Kostenpflichtig', 'Zurücksetzen', 'Zurück', 'Weiter', 'Seite'],
  en: ['All providers', 'All prices', 'Free', 'Paid', 'Reset', 'Previous', 'Next', 'Page'],
  fr: ['Tous les fournisseurs', 'Tous les prix', 'Gratuit', 'Payant', 'Réinitialiser', 'Précédent', 'Suivant', 'Page'],
  es: ['Todos los proveedores', 'Todos los precios', 'Gratis', 'De pago', 'Restablecer', 'Anterior', 'Siguiente', 'Página'],
  it: ['Tutti i fornitori', 'Tutti i prezzi', 'Gratis', 'A pagamento', 'Reimposta', 'Precedente', 'Successiva', 'Pagina'],
};

const topics = {
  'Städte & Orte': /stadt|städte|metropole|gemeinde|dorf/i,
  'Berge & Gewässer': /berg|gebirge|alpen|fluss|flüsse|see\b|meer|wasser|donau|rhein\b/i,
  'Klima & Umwelt': /klima|umwelt|nachhaltig|wetter|naturpark|nationalpark|naturschutz|energie|hurrikan/i,
  'Sehenswürdigkeiten': /denkmal|kirche|museum|museen|\bburg\b|schloss|dom\b|wahrzeichen|sehenswürdigkeit|bauwerk|brücke/i,
  'Tiere & Pflanzen': /tiere|pflanzen|zoologie|botanik/i,
};
const formats = {
  Lückentext: /lückentext/i,
  Video: /video/i,
  Karten: /landkarte|kartenarbeit|topographie/i,
  'Hefte & Pakete': /arbeitsheft|materialpaket|paket\b/i,
};
const empty = { search: '', subject: '', provider: '', price: '', topic: '', format: '' };

function normalize(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ß', 'ss');
}

function priceType(item: WorksheetLink) {
  if (/^(gratis|kostenlos|free|gratuit)$/i.test(item.priceLabel)) return 'free';
  return /\d/.test(item.priceLabel) ? 'paid' : '';
}

export default function WorksheetExplorer() {
  const { language } = useLanguage();
  const ui = getWorksheetUi(language);
  const [providers, prices, free, paid, reset, prev, next, pageLabel] = labels[language];
  const { items, loading, partial } = useWorksheets(language);
  const [filters, setFilters] = useState(empty);
  const [page, setPage] = useState(1);
  const explorer = useRef<HTMLDivElement>(null);
  const options = useMemo(() => ({
    providers: [...new Set(items.map(item => item.provider))],
    prices: new Set(items.map(priceType)),
  }), [items]);

  function update(change: Partial<typeof empty>) {
    setFilters(current => ({ ...current, ...change }));
    setPage(1);
  }

  const filtered = useMemo(() => {
    const words = normalize(filters.search).split(/\s+/).filter(Boolean);
    return items.filter(item => {
      if (filters.provider && item.provider !== filters.provider) return false;
      if (filters.subject && item.subject !== filters.subject) return false;
      if (filters.price === 'under3' || filters.price === 'from3') {
        const price = parseFloat(item.priceLabel.replace(',', '.'));
        if (!Number.isFinite(price) || (filters.price === 'under3' ? price >= 3 : price < 3)) return false;
      } else if (filters.price && priceType(item) !== filters.price) return false;
      const keywords = [item.title, ...item.topics].join(' ');
      if (filters.topic && !topics[filters.topic as keyof typeof topics].test(keywords)) return false;
      if (filters.format && !formats[filters.format as keyof typeof formats].test(keywords + ' ' + item.description)) return false;
      if (!words.length) return true;
      const text = normalize([keywords, item.description, item.provider].join(' '));
      return words.every(word => text.includes(word));
    });
  }, [filters, items]);

  const pages = Math.ceil(filtered.length / pageSize);
  const start = (page - 1) * pageSize;
  function select(key: keyof typeof empty, label: string, values: Record<string, string>) {
    return (
      <select aria-label={label} value={filters[key]} onChange={event => update({ [key]: event.target.value })}>
        <option value="">{label}</option>
        {Object.entries(values).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
      </select>
    );
  }

  return (
    <div className={styles.explorer} ref={explorer}>
      <div className={styles.filters}>
        <label className={styles.search}>
          <Search size={16} aria-hidden />
          <input type="search" value={filters.search} onChange={event => update({ search: event.target.value })}
            placeholder={ui.search} aria-label={ui.search} />
        </label>
        {select('subject', ui.all, { geographie: ui.geography, biologie: ui.biology })}
        {options.providers.length > 1 && select('provider', providers, Object.fromEntries(options.providers.map(p => [p, p])))}
        {language === 'de'
          ? select('price', prices, { under3: 'Unter 3 €', from3: 'Ab 3 €', ...(options.prices.has('free') ? { free } : {}) })
          : options.prices.size > 1 && select('price', prices, { free, paid })}
        {language === 'de' && <>
          {select('topic', 'Alle Themen', Object.fromEntries(Object.keys(topics).map(t => [t, t])))}
          {select('format', 'Alle Formate', Object.fromEntries(Object.keys(formats).map(f => [f, f])))}
        </>}
      </div>
      <div className={styles.toolbar}>
        <span role="status">{filtered.length} {filtered.length === 1 ? ui.result : ui.results}</span>
        {Object.values(filters).some(Boolean) && (
          <button type="button" onClick={() => update(empty)}><RotateCcw size={14} />{reset}</button>
        )}
        {pages > 1 && <div className={styles.pager}>
          <button type="button" aria-label={prev} disabled={page === 1} onClick={() => setPage(page - 1)}><ChevronLeft size={17} /></button>
          <select aria-label={pageLabel} value={page} onChange={event => setPage(Number(event.target.value))}>
            {Array.from({ length: pages }, (_, i) => <option key={i} value={i + 1}>{i + 1} / {pages}</option>)}
          </select>
          <button type="button" aria-label={next} disabled={page === pages} onClick={() => setPage(page + 1)}><ChevronRight size={17} /></button>
        </div>}
      </div>
      {loading && <p role="status">Materialien von LernArena werden geladen …</p>}
      {partial && <p role="status">Der LernArena-Katalog konnte nicht vollständig geladen werden.</p>}
      {filtered.length ? (
        <section className={styles.grid}>
          {filtered.slice(start, start + pageSize).map(item => <WorksheetLinkCard key={item.id} item={item} />)}
        </section>
      ) : !loading && <div className="info-box-section" role="status">{ui.empty}</div>}
      {pages > 1 && <div className={styles.toolbar}>
        <button type="button" disabled={page === 1} onClick={() => {
          setPage(page - 1);
          explorer.current?.scrollIntoView();
        }}><ChevronLeft size={16} />{prev}</button>
        <span>{page} / {pages}</span>
        <button type="button" disabled={page === pages} onClick={() => {
          setPage(page + 1);
          explorer.current?.scrollIntoView();
        }}>{next}<ChevronRight size={16} /></button>
      </div>}
    </div>
  );
}
