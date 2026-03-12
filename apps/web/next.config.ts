import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@xenith/shared-types', '@xenith/shared-utils'],
};

export default nextConfig;
