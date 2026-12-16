import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // S03: 필요한 파일만 .next/standalone에 모아 작은 컨테이너 이미지를 만듭니다.
  output: 'standalone',
};

export default nextConfig;
