'use client';

import React from 'react';
import Link from 'next/link';
import { SiteLayout } from '@/components/SiteLayout';
import { BiologySection } from '@/components/BiologySection';
import { useLanguage } from '@/context/LanguageContext';
import { ArrowLeft } from 'lucide-react';
import RelatedWorksheets from '@/components/arbeitsblaetter/RelatedWorksheets';

export default function BiologyPage() {
  const { t } = useLanguage();

  return (
    <SiteLayout activeSection="biology">
      <div style={{ marginBottom: 20 }}>
        <Link
          href="/"
          className="nav-btn active"
          style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <ArrowLeft style={{ width: 15, height: 15 }} />
          <span>{t.backToOverview}</span>
        </Link>
      </div>

      <BiologySection />
      <RelatedWorksheets subject="biologie" topic={t.biologyTitle} keywords={['Tiere', 'Pflanzen', 'Säugetiere', 'Insekten', 'Biology']} />
    </SiteLayout>
  );
}
