'use client';

import { ExternalLink, FileText } from 'lucide-react';
import { WorksheetLink } from '@/lib/arbeitsblaetter';
import { getWorksheetUi } from '@/lib/arbeitsblaetter';
import { useLanguage } from '@/context/LanguageContext';

export default function WorksheetLinkCard({ item }: { item: WorksheetLink }) {
  const { language } = useLanguage();
  const ui = getWorksheetUi(language);

  return (
    <article className="buchtipp-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 14 }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <span
            aria-hidden="true"
            style={{
              display: 'grid',
              placeItems: 'center',
              width: 28,
              height: 28,
              flexShrink: 0,
              color: 'var(--green-dark)',
              background: 'var(--green-light)',
              border: '1px solid var(--green-border)',
              borderRadius: 7,
            }}
          >
            <FileText size={15} />
          </span>
          <span className="buchtipp-topic-tag">{item.subject === 'geographie' ? ui.geography : ui.biology}</span>
        </div>
        <h3 className="buchtipp-title" style={{ margin: '0 0 4px', fontSize: 15 }}>{item.title}</h3>
        <p
          style={{
            margin: 0,
            color: 'var(--text-muted)',
            fontSize: 12,
            lineHeight: 1.45,
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {item.description}
        </p>
        {item.pagesOrItems && <p style={{ margin: '6px 0 0', color: 'var(--text-muted)', fontSize: 11 }}>{item.pagesOrItems}</p>}
      </div>
      <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border-light)', paddingTop: 8 }}>
        <p style={{ margin: '0 0 8px', color: 'var(--text-muted)', fontSize: 11 }}>
          <strong>{item.provider}</strong> · {item.priceLabel}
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
