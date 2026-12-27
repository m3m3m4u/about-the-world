'use client';

import { useMemo, useState } from 'react';
import { WORKSHEETS, WorksheetSubject } from '@/lib/arbeitsblaetter';
import { getWorksheetUi } from '@/lib/arbeitsblaetter';
import { useLanguage } from '@/context/LanguageContext';
import WorksheetLinkCard from './WorksheetLinkCard';

export default function WorksheetExplorer() {
  const { language } = useLanguage();
  const ui = getWorksheetUi(language);
  const [subject, setSubject] = useState<WorksheetSubject | 'all'>('all');
  const [search, setSearch] = useState('');
  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return WORKSHEETS.filter((item) => {
      if (item.language !== language) return false;
      if (subject !== 'all' && item.subject !== subject) return false;
      if (!query) return true;
      return `${item.title} ${item.description} ${item.provider} ${item.topics.join(' ')}`.toLocaleLowerCase().includes(query);
    });
  }, [search, subject, language]);

  return (
    <div>
      <div className="buchtipps-filter-card">
        <div className="buchtipps-search-row">
          <label className="buchtipps-search-wrapper">
            <span aria-hidden="true" style={{ color: 'var(--green-primary)', marginRight: 8 }}>⌕</span>
            <input
              className="buchtipps-search-input"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={ui.search}
              aria-label={ui.search}
            />
          </label>
          <div className="buchtipps-count-pill">{filtered.length} {ui.results}</div>
        </div>
        <div className="buchtipps-categories-row">
          <button type="button" className={`buchtipps-category-btn ${subject === 'all' ? 'active' : ''}`} onClick={() => setSubject('all')}>{ui.all}</button>
          <button type="button" className={`buchtipps-category-btn ${subject === 'geographie' ? 'active' : ''}`} onClick={() => setSubject('geographie')}>{ui.geography}</button>
          <button type="button" className={`buchtipps-category-btn ${subject === 'biologie' ? 'active' : ''}`} onClick={() => setSubject('biologie')}>{ui.biology}</button>
        </div>
      </div>
      {filtered.length ? (
        <section className="buchtipps-grid">
          {filtered.map((item) => <WorksheetLinkCard key={item.id} item={item} />)}
        </section>
      ) : (
        <div className="info-box-section" role="status">{ui.empty}</div>
      )}
    </div>
  );
}
