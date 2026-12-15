import type { NextConfig } from 'next';
import fs from 'node:fs';
import path from 'node:path';

const mergeMap = JSON.parse(
  fs.readFileSync(
    path.join(process.cwd(), 'src', 'data', 'editorial-merge-map.json'),
    'utf8',
  ),
) as Record<string, string>;

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  async redirects() {
    return Object.entries(mergeMap).map(([from, to]) => ({
      source: `/customs/${from}`,
      destination: `/customs/${to}`,
      permanent: true,
    }));
  },
  outputFileTracingExcludes: {
    '/*': [
      './public/data/rekihaku-glossary/**/*',
      './public/data/rekihaku-zokushin/**/*',
      './editorial-inbox/**/*',
    ],
  },
  async headers() {
    return [
      {
        source: '/data/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
