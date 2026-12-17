import Link from 'next/link';
import { SiteLayout } from '@/components/SiteLayout';
import { NahostSection } from '@/components/NahostSection';
import { CountriesSection } from '@/components/CountriesSection';
import { USStatesSection } from '@/components/USStatesSection';
import { TopicView } from '@/components/TopicView';
import { H5PPlayer } from '@/components/H5PPlayer';
import { getExerciseByPackageSlug, getRenamedExerciseUrl, resolveExercisePackageSlug } from '@/lib/exercise-catalog';
import type { ModuleItem } from '@/types';
import mappingData from '@/data/slug_and_id_map.json';
import { notFound, permanentRedirect } from 'next/navigation';
import { AlertCircle } from 'lucide-react';
import { BackToOverviewLink } from './BackToOverviewLink';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function DynamicSlugPage({ params }: PageProps) {
  const { slug: rawSlug = '' } = await params;
  const slug = rawSlug.toLowerCase();

  if (slug.includes('.')) {
    notFound();
  }

  // 1. Check topic & chapter aliases (e.g. /the-middle-east-conflict, /pays-du-monde-h5p, /geschichte-israels-und-palaestinas)
  const alias = (mappingData.topic_aliases as Record<string, { topic: string; chapter?: string }>)[slug];
  if (alias) {
    if (alias.topic === 'middle-east') {
      return (
        <SiteLayout activeSection="middle-east">
          <BackToOverviewLink />
          <NahostSection initialChapterId={alias.chapter} />
        </SiteLayout>
      );
    }
    if (alias.topic === 'countries') {
      return (
        <SiteLayout activeSection="countries">
          <BackToOverviewLink />
          <CountriesSection />
        </SiteLayout>
      );
    }
    if (alias.topic === 'us-states') {
      return (
        <SiteLayout activeSection="us-states">
          <BackToOverviewLink />
          <USStatesSection />
        </SiteLayout>
      );
    }
    if (alias.topic === 'presidents') {
      return (
        <SiteLayout activeSection="presidents">
          <BackToOverviewLink />
          <TopicView sectionId="presidents" />
        </SiteLayout>
      );
    }
    if (alias.topic === 'geography') {
      return (
        <SiteLayout activeSection="geography">
          <BackToOverviewLink />
          <TopicView sectionId="geography" />
        </SiteLayout>
      );
    }
  }

  const targetPackageSlug = resolveExercisePackageSlug(slug);
  const pageInfo = (mappingData.slug_to_page as Record<string, { title?: string }>)[slug];
  if (targetPackageSlug) {
    const renamedUrl = getRenamedExerciseUrl(targetPackageSlug);
    if (renamedUrl && slug === targetPackageSlug) {
      permanentRedirect(renamedUrl);
    }

    const exercise = pageInfo?.title ? null : await getExerciseByPackageSlug(targetPackageSlug);
    const packageTitle = exercise && exercise.title !== targetPackageSlug ? exercise.title : undefined;
    const formattedTitle = pageInfo?.title || packageTitle || targetPackageSlug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    const moduleItem: ModuleItem = {
      id: `h5p-${targetPackageSlug}`,
      slug: targetPackageSlug,
      title: {
        de: formattedTitle,
        en: formattedTitle,
        fr: formattedTitle,
        es: formattedTitle,
        it: formattedTitle,
      },
      type: 'CoursePresentation',
    };

    return (
      <SiteLayout>
        <BackToOverviewLink />

        <div className="section-block" style={{ margin: 0 }}>
          <H5PPlayer module={moduleItem} />
        </div>
      </SiteLayout>
    );
  }

  // Not found fallback for unchanged legacy URLs.
  return (
    <SiteLayout>
      <BackToOverviewLink />

      <div className="info-box-section" style={{ textAlign: 'center', padding: '48px 24px' }}>
        <div style={{
          width: 52,
          height: 52,
          borderRadius: '50%',
          background: 'var(--green-light)',
          color: 'var(--green-dark)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 16px auto'
        }}>
          <AlertCircle style={{ width: 28, height: 28 }} />
        </div>
        <h2 style={{ fontSize: '20px', color: 'var(--green-dark)', marginBottom: 8 }}>
          Seite oder Übung nicht gefunden
        </h2>
        <p style={{ fontSize: '14px', color: 'var(--text-muted)', maxWidth: 480, margin: '0 auto 20px auto', lineHeight: 1.6 }}>
          Die aufgerufene Adresse <code>/{rawSlug}</code> konnte keinem Inhalt zugeordnet werden.
        </p>
        <Link
          href="/"
          className="nav-btn active"
          style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', padding: '10px 18px', fontWeight: 700 }}
        >
          Zur Startseite zurückkehren
        </Link>
      </div>
    </SiteLayout>
  );
}
