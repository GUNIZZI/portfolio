import { DOODLE_SHAPES, type DoodleShape } from '@/shared/ui/doodle/doodle.constants';
import { cn } from '@/shared/util/cn';

interface DoodleParts {
    d: string;
    drips?: string;
    dots?: readonly (readonly [number, number, number])[];
}

interface OwnProps {
    shape: DoodleShape;
    /** 놓이는 쪽과 기울기 */
    className?: string;
}

/**
 * 낙서의 글 곁에 붙는 작은 그림. 배경 낙서와 같은 모양을 쓴다.(src/shared/ui/doodle/doodle.constants.ts)
 * 색은 글의 색을 따르고, 크기는 글자 크기를 따른다. 붓 질감은 글을 감싼 요소의 필터가 함께 입힌다.
 * 배경 낙서(Doodle)는 Backdrop 안에서 자리를 직접 잡고 스크롤 시차를 받는 부품이라, 글 곁에 놓는 것은 따로 그린다.
 * 꾸밈이라 스크린 리더는 읽지 않는다.
 */
export default function NoteDoodle({ shape, className }: OwnProps) {
    const parts: DoodleParts = DOODLE_SHAPES[shape];

    return (
        <svg
            viewBox="0 0 48 48"
            aria-hidden="true"
            className={cn('block size-[0.85em] shrink-0 overflow-visible', className)}
        >
            <g fill="none" strokeLinecap="round" strokeLinejoin="round" className="stroke-current">
                <path d={parts.d} strokeWidth="5.5" />
                {parts.drips ? <path d={parts.drips} strokeWidth="2.6" /> : null}
                {parts.dots?.map(([cx, cy, r]) => (
                    <circle
                        key={`${cx}-${cy}`}
                        cx={cx}
                        cy={cy}
                        r={r}
                        stroke="none"
                        className="fill-current"
                    />
                ))}
            </g>
        </svg>
    );
}
