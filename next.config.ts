import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
    /* config options here */
    cacheComponents: true,
    partialPrefetching: true,
    experimental: {
        // 루트 레이아웃이 언어 라우트와 관리 화면에 하나씩 있어, 없는 주소의 화면을 레이아웃 없이 따로 내보낸다.
        // (src/app/global-not-found.tsx)
        globalNotFound: true,
    },
    images: {
        // 프로젝트와 블로그의 이미지를 두는 이미지 저장소(Vercel Blob)다. 앞에 저장소의 id 가 붙는다.
        // (src/shared/util/image.ts 의 IMAGE_HOST_SUFFIX)
        remotePatterns: [{ protocol: 'https', hostname: '*.public.blob.vercel-storage.com' }],
    },
    // 기획 뷰어는 포트폴리오의 본문이 아니라 부속 자료라 검색 색인에서 뺀다.
    // (docs/plan/README.md 1번, 2026-11-26 사용자 결정)
    headers: () => [
        {
            source: '/plan/:path*',
            headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
        },
    ],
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
