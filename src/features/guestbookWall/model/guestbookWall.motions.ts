import type { Variants } from 'framer-motion';

import { DURATION, EASE, STAGGER } from '@/style/tokens/motion';

/**
 * 방금 남긴 낙서가 2번 커졌다 돌아온다. 벽에서 내 글이 어디 들어왔는지 알린다.
 * 글이 드러난 뒤에 시작하고, 되풀이하지 않는다.(2026-12-02 사용자 결정)
 */
export const noteFlashVariants: Variants = {
    idle: { scale: 1 },
    flash: {
        scale: [1, 1.18, 1, 1.18, 1],
        transition: { duration: DURATION.slower, ease: EASE.move, delay: DURATION.slow },
    },
};

/**
 * 낙서의 글이 붓으로 긋듯 왼쪽부터 드러난다. 가리는 창을 오른쪽으로 넓힌다.
 * 붓글씨는 획이 글자 칸 밖으로 나가서, 다 드러난 창은 글자 칸보다 넓게 둔다.
 * (docs/plan/guestbook/README.md 「모션」)
 */
export const noteInkVariants: Variants = {
    hidden: { clipPath: 'inset(-30% 100% -30% -10%)' },
    shown: {
        clipPath: 'inset(-30% -10% -30% -10%)',
        transition: { duration: DURATION.slow, ease: EASE.enter },
    },
};

/**
 * 「더 보기」 의 글이 좌우로 천천히 까딱이기를 되풀이한다. 벽의 낙서는 가만히 있어, 움직이는 글이 누르는 것임을 알린다.
 * 동작 줄이기에서는 움직이지 않는다.(2026-12-04 사용자 결정)
 */
export const moreRockVariants: Variants = {
    rock: {
        rotate: [-4, 2],
        transition: {
            duration: DURATION.slower,
            ease: EASE.move,
            repeat: Infinity,
            repeatType: 'mirror',
        },
    },
};

/** 「더 보기」 의 화살표가 가리키는 쪽(아래)으로 콕콕 내려가기를 되풀이한다 */
export const moreArrowVariants: Variants = {
    rock: {
        y: [0, 10],
        transition: {
            duration: DURATION.base,
            ease: EASE.move,
            repeat: Infinity,
            repeatType: 'mirror',
        },
    },
};

/** 덧칠하는 획의 선 하나가 언제 출발하는가 */
export interface WriterPaintCustom {
    /** 덧칠하는 획 가운데 몇 번째인가 */
    order: number;
    /** 같은 획 안에서 늦는 정도(0~1). 몸통은 1 이라 붓털이 먼저 나가고 몸통이 뒤따른다 */
    lag: number;
}

/**
 * 「낙서 남기기」 버튼에 마우스를 올리거나 초점을 주면 보라색 붓질이 연두색 위를 다시 긋는다.
 * 페이지 전환의 붓질과 같은 방식이다. 선을 처음부터 끝까지 그리고(pathLength), 획은 차례로, 붓털은 조금씩 어긋나게 출발한다.
 * 벗어나면 그은 길을 되짚어 빠르게 지운다. 동작 줄이기에서는 긋는 과정 없이 바로 바뀐다.(2026-12-04 사용자 결정)
 */
export const writerPaintVariants: Variants = {
    rest: { pathLength: 0, transition: { duration: DURATION.fast, ease: EASE.exit } },
    paint: ({ order, lag }: WriterPaintCustom) => ({
        pathLength: 1,
        transition: {
            duration: DURATION.base,
            ease: EASE.move,
            delay: order * STAGGER.loose + lag * STAGGER.base,
        },
    }),
};
