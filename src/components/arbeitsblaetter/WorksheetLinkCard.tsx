import { ExternalLink } from 'lucide-react';
import { getWorksheetUi, type WorksheetLink } from '@/lib/arbeitsblaetter';
import styles from './worksheets.module.css';

export default function WorksheetLinkCard({ item }: { item: WorksheetLink }) {
  const ui = getWorksheetUi(item.language);
  return (
    <article lang={item.language} className={styles.card}>
      <div className={styles.meta}>
        <span>{item.subject === 'geographie' ? ui.geography : ui.biology}</span>
        {item.provider} · {ui.languageName}
      </div>
      <h3>
        <a href={item.url} target="_blank" rel="noopener noreferrer sponsored" title={ui.open}>
          {item.title}<ExternalLink size={13} aria-hidden />
        </a>
      </h3>
      <p title={item.description}>{item.description}</p>
      <div className={styles.meta}>
        <strong>{item.priceLabel}</strong>
        {item.pagesOrItems}
        <span className={styles.open}>{ui.open} ↗</span>
      </div>
    </article>
  );
}
