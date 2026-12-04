'use client';

import { motion } from 'framer-motion';

import { cn } from '@/shared/util/cn';

import { NOTE_BRUSH_CLASS, WRITER_BRUSHES } from '../model/guestbookWall.constants';
import { writerPaintVariants } from '../model/guestbookWall.motions';

/**
 * 「낙서 남기기」 버튼의 바탕. 보라색 위에 연두색을 칠한 붓 자국이고, 마우스를 올리거나 초점을 주면 보라색이 그 위를 다시 긋는다.
 * 페이지 전환의 붓질과 같은 생김새다. 굵은 몸통 위아래와 양 끝으로 붓털 자국이 삐져나온다.(2026-12-04 사용자 결정)
 * 페이지 전환의 붓질(widgets/pageTransition)은 화면 전체를 덮는 크기와 박자에 맞춘 것이고 feature 가 widget 을 가져올 수 없어, 여기서 따로 그린다.
 * 덧칠하는 획은 버튼(GuestbookWriter)이 내려 주는 상태(rest · paint)를 따른다.
 * 꾸밈이라 스크린 리더는 읽지 않는다.
 */
export default function WriterBrush() {
    return (
        <svg
            viewBox="0 0 200 80"
            preserveAspectRatio="none"
            aria-hidden="true"
            className={cn('absolute inset-0 size-full overflow-visible', NOTE_BRUSH_CLASS)}
        >
            {WRITER_BRUSHES.map((brush) =>
                brush.isOver ? (
                    // 끝이 둥글면 긋기 전에도 점이 남는다. 덧칠하는 획은 끝을 자른다
                    <g key={brush.key} fill="none" className={brush.toneClass}>
                        <motion.path
                            d={brush.d}
                            strokeWidth={brush.width}
                            variants={writerPaintVariants}
                            custom={{ order: brush.order, lag: 1 }}
                        />
                        {brush.bristles.map((bristle) => (
                            <motion.path
                                key={bristle.key}
                                d={bristle.d}
                                strokeWidth={bristle.width}
                                variants={writerPaintVariants}
                                custom={{ order: brush.order, lag: bristle.lag }}
                            />
                        ))}
                    </g>
                ) : (
                    <g
                        key={brush.key}
                        fill="none"
                        strokeLinecap="round"
                        className={brush.toneClass}
                    >
                        <path d={brush.d} strokeWidth={brush.width} />
                        {brush.bristles.map((bristle) => (
                            <path key={bristle.key} d={bristle.d} strokeWidth={bristle.width} />
                        ))}
                    </g>
                ),
            )}
        </svg>
    );
}
