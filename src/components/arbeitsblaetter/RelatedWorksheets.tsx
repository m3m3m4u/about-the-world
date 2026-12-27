'use client';

import Link from 'next/link';
import { ArrowRight, FileText } from 'lucide-react';
import { useMemo } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import type { WorksheetSubject } from '@/lib/arbeitsblaetter';
import { useWorksheets } from './useWorksheets';
import { getWorksheetUi } from '@/lib/arbeitsblaetter';
import styles from './worksheets.module.css';
import WorksheetLinkCard from './WorksheetLinkCard';

interface RelatedWorksheetsProps {
  topic: string;
  keywords?: string[];
  subject: WorksheetSubject;
  maxItems?: number;
  requireMatch?: boolean;
}

function normalize(value: string) {
  return value.toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export default function RelatedWorksheets({ topic, keywords = [], subject, maxItems = 3, requireMatch = false }: RelatedWorksheetsProps) {
  const { language } = useLanguage();
  const ui = getWorksheetUi(language);
  const { items: catalog } = useWorksheets(language);
  const items = useMemo(() => {
    const terms = Array.from(new Set([topic, ...keywords].map(normalize).filter((term) => term.length > 2)));
    const relevant = catalog
      .filter((item) => item.subject === subject)
      .map((item) => {
        const searchable = normalize(`${item.title} ${item.description} ${item.topics.join(' ')}`);
        const score = terms.reduce((sum, term) => sum + (searchable.includes(term) ? 1 : 0), 0);
        return { item, score };
      })
      .filter(({ score }) => !requireMatch || score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, maxItems)
      .map(({ item }) => item);
    return relevant;
  }, [catalog, keywords, maxItems, requireMatch, subject, topic]);

  if (!items.length) return null;

  return (
    <section style={{ marginTop: 28, paddingTop: 22, borderTop: '1px solid var(--border-light)' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
        <div>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--green-dark)', fontSize: 19, margin: '0 0 4px' }}>
            <FileText size={19} aria-hidden="true" />
            {ui.related(topic)}
          </h2>
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 13 }}>{ui.relatedDescription}</p>
        </div>
        <Link href="/arbeitsblaetter" className="nav-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none' }}>
          {ui.allWorksheets}<ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
      <div className={styles.grid}>
        {items.map((item) => <WorksheetLinkCard key={item.id} item={item} />)}
      </div>
    </section>
  );
}
