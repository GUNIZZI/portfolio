'use client';

import { Children, type ReactNode } from 'react';

import { motion } from 'framer-motion';

import { postGridItemVariants, postGridVariants } from '../model/featuredPosts.motions';

interface OwnProps {
    children: ReactNode;
    className?: string;
}

/** 화면에 처음 들어올 때 카드를 아래에서 차례로 올리는 격자. 한 번만 실행한다 */
export default function FeaturedPostGrid({ children, className }: OwnProps) {
    return (
        <motion.ul
            variants={postGridVariants}
            initial="hidden"
            whileInView="shown"
            viewport={{ once: true, amount: 0.2 }}
            className={className}
        >
            {Children.map(children, (child) => (
                <motion.li variants={postGridItemVariants} className="flex">
                    {child}
                </motion.li>
            ))}
        </motion.ul>
    );
}
