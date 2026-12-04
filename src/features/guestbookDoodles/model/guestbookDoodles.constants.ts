import type { DoodleShape, DoodleTone } from '@/shared/ui/doodle/doodle.constants';

interface GuestbookDoodle {
    shape: DoodleShape;
    tone: DoodleTone;
    /** 자리 · 크기 · 기울기 · 보이는 화면 폭 */
    position: string;
    /** 본문보다 뒤처지는 비율. 음수면 본문보다 빠르게 움직인다 */
    lag: number;
}

/**
 * 「방명록」 배경에 놓는 낙서의 자리.
 * 낙서 벽이 본문을 글씨로 채우는 페이지라 배경은 적게 둔다. 제목 옆의 빈 곳과 본문 밖의 여백에만 놓는다.
 */
export const GUESTBOOK_DOODLES = [
    // 머리 — 제목 오른쪽의 빈 곳
    {
        shape: 'crown',
        tone: 'yellow',
        position: 'top-28 left-[min(78%,calc(50%+380px))] w-14 rotate-12 max-md:hidden',
        lag: 0.2,
    },
    {
        shape: 'tag',
        tone: 'quiet',
        position: 'top-36 left-[min(60%,calc(50%+160px))] w-20 -rotate-6 max-lg:hidden',
        lag: 0.1,
    },

    // 본문 옆 여백
    {
        shape: 'drip',
        tone: 'sky',
        position: 'top-[30%] left-[calc(50%-770px)] w-18 rotate-6 max-2xl:hidden',
        lag: 0.16,
    },
    {
        shape: 'spiral',
        tone: 'quiet',
        position: 'top-[62%] left-[calc(50%-765px)] w-20 -rotate-12 max-2xl:hidden',
        lag: -0.1,
    },
    {
        shape: 'splatter',
        tone: 'violet',
        position: 'top-[24%] right-[calc(50%-770px)] w-16 max-2xl:hidden',
        lag: 0.12,
    },
    {
        shape: 'star',
        tone: 'quiet',
        position: 'top-[70%] right-[calc(50%-770px)] w-18 rotate-12 max-2xl:hidden',
        lag: 0.14,
    },
] as const satisfies readonly GuestbookDoodle[];
