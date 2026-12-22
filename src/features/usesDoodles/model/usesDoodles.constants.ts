import type { DoodleShape, DoodleTone } from '@/shared/ui/doodle/doodle.constants';

interface UsesDoodle {
    shape: DoodleShape;
    tone: DoodleTone;
    /** 자리 · 크기 · 기울기 · 보이는 화면 폭 */
    position: string;
    /** 본문보다 뒤처지는 비율. 음수면 본문보다 빠르게 움직인다 */
    lag: number;
}

/**
 * 「사용 도구」 배경에 놓는 낙서의 자리.
 * 머리의 빈 곳은 위에서 px 로, 본문 옆 여백과 목록의 오른쪽 끝은 가운데에서 잰다.
 * 묶음은 화면 폭과 항목 수에 따라 높이가 달라 페이지 높이의 % 로 잰다.
 * 소개 페이지처럼 적게 둔다. 패널이 없어 낙서가 글 바로 뒤에 놓이므로 본문 폭 안에는 바랜 색만 쓴다.
 */
export const USES_DOODLES = [
    // 머리 — 제목 오른쪽의 빈 곳
    {
        shape: 'bolt',
        tone: 'yellow',
        position: 'top-28 left-[min(78%,calc(50%+380px))] w-12 rotate-12 max-md:hidden',
        lag: 0.2,
    },
    {
        shape: 'spiral',
        tone: 'quiet',
        position: 'top-44 left-[min(62%,calc(50%+180px))] w-12 -rotate-6 max-md:hidden',
        lag: 0.1,
    },

    // 본문 옆 여백
    {
        shape: 'drip',
        tone: 'violet',
        position: 'top-[24%] left-[calc(50%-765px)] w-18 -rotate-6 max-2xl:hidden',
        lag: 0.18,
    },
    {
        shape: 'code',
        tone: 'quiet',
        position: 'top-[60%] left-[calc(50%-770px)] w-20 rotate-12 max-2xl:hidden',
        lag: -0.1,
    },
    {
        shape: 'splatter',
        tone: 'sky',
        position: 'top-[40%] right-[calc(50%-765px)] w-16 max-2xl:hidden',
        lag: 0.12,
    },
    {
        shape: 'cross',
        tone: 'quiet',
        position: 'top-[76%] right-[calc(50%-770px)] w-16 rotate-6 max-2xl:hidden',
        lag: 0.16,
    },

    // 목록의 오른쪽 끝 — 항목의 글은 왼쪽에 붙어 짧게 끝난다
    {
        shape: 'ring',
        tone: 'quiet',
        position: 'top-[30%] left-[min(88%,calc(50%+500px))] w-14 max-lg:hidden',
        lag: 0.1,
    },
    {
        shape: 'braces',
        tone: 'quiet',
        position: 'top-[64%] left-[min(88%,calc(50%+500px))] w-14 rotate-6 max-lg:hidden',
        lag: 0.14,
    },
] as const satisfies readonly UsesDoodle[];
