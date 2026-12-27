'use client';

import Link from 'next/link';
import styles from './worksheets.module.css';
import { SiteLayout } from '@/components/SiteLayout';
import { useLanguage } from '@/context/LanguageContext';
import { getWorksheetUi } from '@/lib/arbeitsblaetter';
import WorksheetExplorer from './WorksheetExplorer';

export default function ArbeitsblaetterPageClient() {
  const { language } = useLanguage();
  const ui = getWorksheetUi(language);
  return (
    <SiteLayout activeSection="arbeitsblaetter">
      <nav className="breadcrumb-nav" aria-label="Breadcrumb">
        <Link href="/">{language === 'de' ? 'Startseite' : language === 'fr' ? 'Accueil' : language === 'es' ? 'Inicio' : language === 'it' ? 'Home' : 'Home'}</Link>
        <span>/</span>
        <strong>{ui.title}</strong>
      </nav>
      <header>
        <h1 className="math-page-title">{ui.title}</h1>
        <p className="math-page-desc">{ui.description}</p>
      </header>
      <WorksheetExplorer key={language} />
      <details className={styles.sources}>
        <summary>{ui.moreFromSources}</summary>
        <div className={styles.links}>
          {language === 'de' && <a href="https://www.lernarena.org/shop" target="_blank" rel="noopener noreferrer sponsored">LernArena.org ↗</a>}
          <a href="https://eduki.com/de/autor/1430402/about-the-world-org" target="_blank" rel="noopener noreferrer sponsored">eduki · Deutsch ↗</a>
          <a href="https://eduki.com/es/autor/1430402/about-the-world-org" target="_blank" rel="noopener noreferrer sponsored">eduki · Español ↗</a>
          <a href="https://eduki.com/fr/auteur/1430402/about-the-world-org" target="_blank" rel="noopener noreferrer sponsored">eduki · Français ↗</a>
          <a href="https://eduki.com/it/autore/1430402/about-the-world-org" target="_blank" rel="noopener noreferrer sponsored">eduki · Italiano ↗</a>
          <a href="https://www.teacherspayteachers.com/store/yoshiheartart" target="_blank" rel="noopener noreferrer sponsored">TpT · YoshiHeartArt ↗</a>
          <a href="https://www.teacherspayteachers.com/store/yoshiheartart/category-animals-of-the-world-1295722" target="_blank" rel="noopener noreferrer sponsored">TpT · {ui.animalResources} ↗</a>
          <a href="https://www.teacherspayteachers.com/store/yoshiheartart/social-studies/asian-studies" target="_blank" rel="noopener noreferrer sponsored">TpT · {ui.asiaResources} ↗</a>
        </div>
      </details>
    </SiteLayout>
  );
}
