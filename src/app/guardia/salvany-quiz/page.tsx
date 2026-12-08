import type { Metadata } from 'next';
import { QUIZ_KEYWORDS, QUIZ_PATH, QUIZ_SEO_DESCRIPTION, QUIZ_SEO_TITLE } from '@/lib/salvany/seo';
import QuizClient from './QuizClient';
import QuizInfo from './QuizInfo';

export const metadata: Metadata = {
  title: QUIZ_SEO_TITLE,
  description: QUIZ_SEO_DESCRIPTION,
  keywords: QUIZ_KEYWORDS,
  alternates: { canonical: QUIZ_PATH },
  robots: { index: true, follow: true, 'max-snippet': -1, 'max-image-preview': 'large' },
  openGraph: {
    title: QUIZ_SEO_TITLE, description: QUIZ_SEO_DESCRIPTION, url: QUIZ_PATH,
    type: 'website', locale: 'es_ES', siteName: 'urgenciashsj.es',
  },
  twitter: { card: 'summary_large_image', title: QUIZ_SEO_TITLE, description: QUIZ_SEO_DESCRIPTION },
};

export default function SalvanyQuizPage() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.urgenciashsj.es';
  const url = new URL(QUIZ_PATH, baseUrl).href;
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage', '@id': `${url}#webpage`, url,
        name: QUIZ_SEO_TITLE, description: QUIZ_SEO_DESCRIPTION, inLanguage: 'es',
        mainEntity: { '@id': `${url}#application` }, breadcrumb: { '@id': `${url}#breadcrumb` },
      },
      {
        '@type': ['WebApplication', 'LearningResource'], '@id': `${url}#application`,
        name: 'Salvany Quiz', alternateName: ['Trivial MIR', 'Trivial médico Salvany Quiz'],
        url, description: QUIZ_SEO_DESCRIPTION, inLanguage: 'es',
        applicationCategory: 'GameApplication', operatingSystem: 'Any',
        browserRequirements: 'Navegador web con JavaScript.',
        learningResourceType: 'Quiz', educationalUse: ['Autoevaluación', 'Repaso', 'Práctica'],
        educationalLevel: ['Educación superior', 'Formación médica especializada'],
        about: { '@type': 'Thing', name: 'Examen MIR y conocimientos de medicina' },
        keywords: QUIZ_KEYWORDS.join(', '), isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' },
        image: `${url}/opengraph-image`,
        provider: { '@type': 'Organization', name: 'urgenciashsj.es', url: baseUrl },
        featureList: ['Más de 6.000 preguntas MIR de 2000 a 2026', 'Trivial médico para 2–6 equipos', 'Práctica individual por especialidades', 'Preguntas MIR con imágenes ampliables', 'Test de 10, 20 o 50 preguntas y práctica sin límite'],
      },
      {
        '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Inicio', item: new URL('/', baseUrl).href },
          { '@type': 'ListItem', position: 2, name: 'Guardia', item: new URL('/guardia', baseUrl).href },
          { '@type': 'ListItem', position: 3, name: 'Salvany Quiz', item: url },
        ],
      },
    ],
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
    <QuizClient info={<QuizInfo />} />
  </>;
}
