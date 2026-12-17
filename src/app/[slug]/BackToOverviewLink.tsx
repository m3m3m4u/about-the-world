'use client';

import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';

export function BackToOverviewLink() {
  const { t } = useLanguage();

  return (
    <div style={{ marginBottom: 20 }}>
      <Link href="/" className="nav-btn active" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}>
        ← {t.backToOverview}
      </Link>
    </div>
  );
}
