import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  allowedDevOrigins: ['192.168.68.54'],
  cacheComponents: false,
  experimental: { useTypeScriptCli: false },
  images: { remotePatterns: [{ protocol: 'https', hostname: 'images.microcms-assets.io' }, { protocol: 'https', hostname: 'w1980.blob.core.windows.net' }, { protocol: 'https', hostname: 'placehold.jp' }] },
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
