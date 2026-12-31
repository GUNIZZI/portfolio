import type { Metadata } from 'next';

// 프로젝트 목록과 상세는 검색 색인에서 뺀다. 링크는 따라가게 둔다 (2026-12-23 사용자 결정)
// robots.txt 로는 막지 않는다. 막으면 크롤러가 이 표시를 읽지 못한다 (src/app/robots.ts)
export const metadata: Metadata = {
    robots: { index: false },
};

export default function ProjectLayout({ children }: LayoutProps<'/[lang]/project'>) {
    return children;
}
