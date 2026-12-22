'use client';

import { motion } from 'framer-motion';

import type { UseItemData } from '@/entities/uses/model/uses.types';

import { useListVariants } from '../model/uses.motions';
import UseItem from './UseItem';

interface OwnProps {
    /** 묶음의 항목. 받은 순서대로 그린다 */
    items: UseItemData[];
}

/** 항목 목록. 화면에 처음 들어올 때 항목이 위에서부터 하나씩 올라온다. 한 번만 실행한다 */
export default function UseList({ items }: OwnProps) {
    return (
        <motion.ul
            variants={useListVariants}
            initial="hidden"
            whileInView="shown"
            viewport={{ once: true, amount: 0.2 }}
            className="flex min-w-0 flex-col"
        >
            {items.map((item, index) => (
                // 자리를 key 로 쓴다. 항목에 고유한 값이 없고, 임시 값은 이름이 겹칠 수 있다
                <UseItem key={index} item={item} />
            ))}
        </motion.ul>
    );
}
