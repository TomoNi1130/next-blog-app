import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  cacheComponents: false,
  images: { remotePatterns: [{ protocol: 'https', hostname: 'images.microcms-assets.io' }, { protocol: 'https', hostname: 'w1980.blob.core.windows.net' }, { protocol: 'https', hostname: 'placehold.jp' }] },
};
export default nextConfig;
