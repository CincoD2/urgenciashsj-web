import type { NextConfig } from 'next';
import createMDX from '@next/mdx';

const withMDX = createMDX({
  extension: /\.mdx?$/,
  options: {
    remarkPlugins: ['remark-gfm', 'remark-frontmatter', 'remark-mdx-frontmatter'],
  },
});

const nextConfig: NextConfig = {
  pageExtensions: ['ts', 'tsx', 'md', 'mdx'],
  outputFileTracingIncludes: {
    '/api/horarios/2027/mail': ['./public/horarios/2027/*.ics'],
    '/api/parte-jefatura': ['./node_modules/@sparticuz/chromium/bin/**'],
    '/api/parte-jefatura/mail': ['./node_modules/@sparticuz/chromium/bin/**'],
  },
  async redirects() {
    return [
      {
        source: '/triaje/:path*',
        destination: '/escalas/triaje-manchester',
        permanent: true,
      },
      {
        source: '/dietas',
        destination: '/macros',
        permanent: true,
      },
      {
        source: '/calculadoras/depurador-ttos',
        destination: '/escalas/depuradorTtos',
        permanent: true,
      },
      {
        source: '/escalas/orion-unificado',
        destination: '/escalas/OrionSF',
        permanent: true,
      },
    ];
  },
};

export default withMDX(nextConfig);
