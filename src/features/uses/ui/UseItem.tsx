'use client';

import { motion } from 'framer-motion';

import type { UseItemData } from '@/entities/uses/model/uses.types';
import { cn } from '@/shared/util/cn';

import { useItemVariants } from '../model/uses.motions';

interface OwnProps {
    item: UseItemData;
}

/** 도구 하나. 이름 · 종류 · 한 줄 설명 3줄이다. 누를 수 없다 */
export default function UseItem({ item }: OwnProps) {
    return (
        <motion.li
            variants={useItemVariants}
            className={cn(
                // 배치
                'flex flex-col gap-1.5 py-6 first:pt-0 last:pb-0',
                // 구분선. 마지막 항목 아래에는 두지 않는다
                'border-b border-line last:border-b-0',
            )}
        >
            <h3 className="text-lead leading-snug font-bold text-strong md:text-stat">
                {item.name}
            </h3>
            <p className="text-body text-muted-foreground">{item.kind}</p>
            <p className="text-body leading-relaxed text-foreground">{item.note}</p>
        </motion.li>
    );
}
