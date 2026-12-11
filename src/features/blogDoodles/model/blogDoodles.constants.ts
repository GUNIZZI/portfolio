import type { DoodleShape, DoodleTone } from '@/shared/ui/doodle/doodle.constants';

interface BlogDoodle {
    shape: DoodleShape;
    tone: DoodleTone;
    /** 자리 · 크기 · 기울기 · 보이는 화면 폭 */
    position: string;
    /** 본문보다 뒤처지는 비율. 음수면 본문보다 빠르게 움직인다 */
    lag: number;
}

/**
 * 본문 옆 여백에 놓는 낙서. 목록과 상세가 함께 쓴다.
 * 글의 수나 본문 길이에 따라 높이가 달라져, 세로는 페이지 높이의 % 로 잰다.
 */
const MARGIN_DOODLES = [
    {
        shape: 'code',
        tone: 'quiet',
        position: 'top-[32%] left-[calc(50%-770px)] w-20 rotate-12 max-2xl:hidden',
        lag: 0.22,
    },
    {
        shape: 'star',
        tone: 'sky',
        position: 'top-[58%] left-[calc(50%-750px)] w-12 -rotate-12 max-2xl:hidden',
        lag: -0.1,
    },
    {
        shape: 'spiral',
        tone: 'quiet',
        position: 'top-[36%] right-[calc(50%-780px)] w-20 rotate-6 max-2xl:hidden',
        lag: 0.18,
    },
    {
        shape: 'drip',
        tone: 'violet',
        position: 'top-[64%] right-[calc(50%-765px)] w-16 -rotate-6 max-2xl:hidden',
        lag: 0.12,
    },
] as const satisfies readonly BlogDoodle[];

/**
 * 머리의 빈 곳에 놓는 낙서. 목록과 상세가 함께 쓴다.
 * 목록은 제목(BLOG)의 오른쪽, 상세는 All Posts 줄의 오른쪽이 비어 있다. 상세의 글 제목이 시작하는 높이보다 위에만 둔다.
 */
const HEAD_DOODLES = [
    {
        shape: 'bolt',
        tone: 'yellow',
        position: 'top-24 left-[min(82%,calc(50%+420px))] w-12 rotate-12 max-md:hidden',
        lag: 0.2,
    },
    {
        shape: 'braces',
        tone: 'quiet',
        position: 'top-30 left-[min(64%,calc(50%+200px))] w-18 -rotate-6 max-lg:hidden',
        lag: 0.1,
    },
    {
        shape: 'splatter',
        tone: 'violet',
        position: 'top-40 left-[min(74%,calc(50%+320px))] w-12 max-lg:hidden',
        lag: 0.14,
    },
] as const satisfies readonly BlogDoodle[];

/**
 * 블로그의 배경에 놓는 낙서의 자리. 목록과 상세가 다르다.
 * 목록은 글 줄이 본문을 채워 머리의 빈 곳과 본문 옆 여백에만 놓는다.
 * 상세는 여기에 본문 패널 뒤를 더한다. 패널 뒤의 낙서는 흐리게만 비친다.
 */
export const BLOG_DOODLES = {
    list: [...HEAD_DOODLES, ...MARGIN_DOODLES],
    detail: [
        ...HEAD_DOODLES,
        // 패널 뒤 — 본문 패널 너머로 흐리게 비친다
        {
            shape: 'tag',
            tone: 'sky',
            position: 'top-[38%] left-[min(60%,calc(50%+124px))] w-28 -rotate-3',
            lag: 0.1,
        },
        {
            shape: 'ring',
            tone: 'violet',
            position: 'top-[56%] left-[max(8%,calc(50%-520px))] w-24',
            lag: 0.14,
        },
        {
            shape: 'bolt',
            tone: 'yellow',
            position: 'top-[74%] left-[min(70%,calc(50%+250px))] w-16 rotate-6',
            lag: 0.16,
        },
        ...MARGIN_DOODLES,
    ],
} as const satisfies Record<string, readonly BlogDoodle[]>;
