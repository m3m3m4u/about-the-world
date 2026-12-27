import { useEffect, useMemo, useState } from 'react';
import { WORKSHEETS, type WorksheetLink } from '@/lib/arbeitsblaetter';

type Catalog = { items: WorksheetLink[]; partial: boolean };

export function useWorksheets(language: string) {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  useEffect(() => {
    if (language !== 'de') return;
    const controller = new AbortController();
    fetch('/api/lernarena/materials', { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error('LernArena unavailable');
        const data = await response.json();
        if (!Array.isArray(data.items)) throw new Error('Invalid catalog');
        if (!controller.signal.aborted) setCatalog(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setCatalog({ items: [], partial: true });
      });
    return () => controller.abort();
  }, [language]);

  const items = useMemo(() => {
    const local = WORKSHEETS.filter(item => item.language === language);
    if (language !== 'de' || !catalog?.items.length) return local;
    return [...local.slice(0, 3), ...catalog.items.slice(0, 3), ...local.slice(3), ...catalog.items.slice(3)];
  }, [language, catalog]);

  return { items, loading: language === 'de' && !catalog, partial: language === 'de' && catalog?.partial };
}
