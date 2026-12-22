import type { Variants } from 'framer-motion';

import { DURATION, EASE, STAGGER } from '@/style/tokens/motion';

/** 항목 목록. 안쪽 항목을 위에서부터 차례로 시작시킨다 */
export const useListVariants: Variants = {
    hidden: {},
    shown: { transition: { staggerChildren: STAGGER.base } },
};

/** 항목 하나. 아래에서 올라오며 드러난다 */
export const useItemVariants: Variants = {
    hidden: { opacity: 0, y: 24 },
    shown: { opacity: 1, y: 0, transition: { duration: DURATION.base, ease: EASE.enter } },
};
