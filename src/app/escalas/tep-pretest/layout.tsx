import type { Metadata } from 'next';
import { getScaleMetaBySlug } from '@/lib/escalasMeta';

const pagePath = '/escalas/tep-pretest';
const title = 'TEP: Wells, PERC, Ginebra y YEARS | Evaluación clínica';
const description = 'Evalúa la sospecha de tromboembolismo pulmonar con Wells, PERC, Ginebra y YEARS. Asistente con dímero D ajustado por edad e informe copiable, en castellano.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: pagePath },
  keywords: getScaleMetaBySlug('tep-pretest')?.keywords,
  robots: { index: true, follow: true, 'max-snippet': -1, 'max-image-preview': 'large' },
  openGraph: { title, description, url: pagePath, type: 'website', locale: 'es_ES', images: ['/logourg.png'] },
  twitter: { card: 'summary', title, description, images: ['/logourg.png'] },
};

export default function TepPretestLayout({ children }: { children: React.ReactNode }) {
  const url = new URL(pagePath, process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.urgenciashsj.es').href;
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'MedicalWebPage',
    '@id': `${url}#webpage`,
    url,
    name: title,
    description,
    inLanguage: 'es',
    about: { '@type': 'MedicalCondition', name: 'Tromboembolismo pulmonar' },
    citation: 'https://www.ahajournals.org/doi/10.1161/CIR.0000000000001415',
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
    {children}
  </>;
}
