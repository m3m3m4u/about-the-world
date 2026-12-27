import type { Metadata } from 'next';
import ArbeitsblaetterPageClient from '@/components/arbeitsblaetter/ArbeitsblaetterPageClient';

export const metadata: Metadata = {
  title: 'Arbeitsblätter & Unterrichtsmaterial für Geographie und Biologie',
  description: 'Kuratierte Arbeitsblätter und Unterrichtsmaterialien zu Geographie, Ländern der Erde, Tieren und Pflanzen.',
  alternates: { canonical: '/arbeitsblaetter' },
};

export default function ArbeitsblaetterPage() {
  return <ArbeitsblaetterPageClient />;
}
