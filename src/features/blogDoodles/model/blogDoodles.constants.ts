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
 * 블로그 목록의 배경에 놓는 낙서의 자리.
 * 글 줄이 본문을 채우는 페이지라 제목 오른쪽의 빈 곳과 본문 옆 여백에만 놓는다.
 * 글의 수에 따라 높이가 달라져, 여백의 세로는 페이지 높이의 % 로 잰다.
 */
export const BLOG_DOODLES = [
    // 머리 — 제목 오른쪽의 빈 곳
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
        position: 'top-44 left-[min(74%,calc(50%+320px))] w-12 max-lg:hidden',
        lag: 0.14,
    },

    // 본문 옆 여백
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
