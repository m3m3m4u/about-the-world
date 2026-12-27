'use client';

import Link from 'next/link';
import { FileText } from 'lucide-react';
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
      <section className="math-intro-banner">
        <div className="math-intro-content">
          <h1 className="math-page-title">{ui.title}</h1>
          <p className="math-page-desc">{ui.description}</p>
        </div>
        <div className="math-mascot" aria-hidden="true" style={{ display: 'grid', placeItems: 'center' }}>
          <FileText size={58} color="var(--green-primary)" />
        </div>
      </section>
      <WorksheetExplorer />
      <section style={{ marginTop: 24 }} aria-labelledby="worksheet-provider-links">
        <h2 id="worksheet-provider-links" style={{ color: 'var(--green-dark)', fontSize: 19, margin: '0 0 6px' }}>{ui.moreFromSources}</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: 13, margin: '0 0 12px' }}>{ui.sourceNote}</p>
        <div className="buchtipps-grid">
          <article className="buchtipp-card">
            <h3 className="buchtipp-title">eduki · About the World (Konto 1430402)</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Dasselbe musEducation.org-Konto in vier Sprachen:</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <a className="buchtipp-amazon-btn" href="https://eduki.com/de/autor/1430402/about-the-world-org" target="_blank" rel="noopener noreferrer sponsored" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>Deutsch ↗</a>
              <a className="buchtipp-amazon-btn" href="https://eduki.com/es/autor/1430402/about-the-world-org" target="_blank" rel="noopener noreferrer sponsored" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>Español ↗</a>
              <a className="buchtipp-amazon-btn" href="https://eduki.com/fr/auteur/1430402/about-the-world-org" target="_blank" rel="noopener noreferrer sponsored" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>Français ↗</a>
              <a className="buchtipp-amazon-btn" href="https://eduki.com/it/autore/1430402/about-the-world-org" target="_blank" rel="noopener noreferrer sponsored" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>Italiano ↗</a>
            </div>
          </article>
          <article className="buchtipp-card">
            <h3 className="buchtipp-title">Teachers Pay Teachers · YoshiHeartArt</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Weitere Länder-, Tier- und Pflanzenmaterialien des Anbieters.</p>
            <a className="buchtipp-amazon-btn" href="https://www.teacherspayteachers.com/store/yoshiheartart" target="_blank" rel="noopener noreferrer sponsored" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>TpT-Shop öffnen ↗</a>
          </article>
          <article className="buchtipp-card">
            <h3 className="buchtipp-title">Animals of the World · TpT</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Themenseite mit weiteren Tier-Arbeitsblättern von YoshiHeartArt.</p>
            <a className="buchtipp-amazon-btn" href="https://www.teacherspayteachers.com/store/yoshiheartart/category-animals-of-the-world-1295722" target="_blank" rel="noopener noreferrer sponsored" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>Tiermaterialien ansehen ↗</a>
          </article>
          <article className="buchtipp-card">
            <h3 className="buchtipp-title">Asian Studies · TpT</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Länder-Arbeitsblätter zu Asien, unter anderem zu Indonesien und Jordanien.</p>
            <a className="buchtipp-amazon-btn" href="https://www.teacherspayteachers.com/store/yoshiheartart/social-studies/asian-studies" target="_blank" rel="noopener noreferrer sponsored" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>Asienmaterialien ansehen ↗</a>
          </article>
        </div>
      </section>
    </SiteLayout>
  );
}
