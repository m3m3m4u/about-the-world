'use client';

import { ExternalLink, FileText } from 'lucide-react';
import { WorksheetLink } from '@/lib/arbeitsblaetter';
import { getWorksheetUi } from '@/lib/arbeitsblaetter';
import { useLanguage } from '@/context/LanguageContext';

const LANGUAGE_LABELS: Record<WorksheetLink['language'], string> = {
  de: 'Deutsch',
  en: 'English',
  es: 'Español',
  fr: 'Français',
  it: 'Italiano',
};

export default function WorksheetLinkCard({ item }: { item: WorksheetLink }) {
  const { language } = useLanguage();
  const ui = getWorksheetUi(language);

  return (
    <article className="buchtipp-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <span
            aria-hidden="true"
            style={{
              display: 'grid',
              placeItems: 'center',
              width: 36,
              height: 36,
              flexShrink: 0,
              color: 'var(--green-dark)',
              background: 'var(--green-light)',
              border: '1px solid var(--green-border)',
              borderRadius: 7,
            }}
          >
            <FileText size={18} />
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <span className="buchtipp-topic-tag">{item.subject === 'geographie' ? ui.geography : ui.biology}</span>
            <span className="buchtipp-topic-tag">{LANGUAGE_LABELS[item.language]}</span>
          </div>
        </div>
        <h3 className="buchtipp-title" style={{ margin: '0 0 8px' }}>{item.title}</h3>
        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 13, lineHeight: 1.55 }}>
          {item.description}
        </p>
        <div className="buchtipp-topics" style={{ marginTop: 12 }}>
          {item.topics.map((topic) => <span key={topic} className="buchtipp-topic-tag">{topic}</span>)}
        </div>
        {item.pagesOrItems && <p style={{ margin: '10px 0 0', color: 'var(--text-muted)', fontSize: 12 }}>{item.pagesOrItems}</p>}
      </div>
      <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border-light)', paddingTop: 12 }}>
        <p style={{ margin: '0 0 10px', color: 'var(--text-muted)', fontSize: 12 }}>
          {ui.provider}: <strong>{item.provider}</strong>
          <br />
          {item.author || (item.provider === 'Teachers Pay Teachers' ? 'YoshiHeartArt' : 'eduki-Anbieter')}
          {' · '}{ui.price}: <strong>{item.priceLabel}</strong>
        </p>
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="buchtipp-amazon-btn"
          style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7, textDecoration: 'none' }}
        >
          <span>{ui.open}</span>
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}
