import { cn } from '@/shared/util/cn';

interface OwnProps {
    /** 보조 기술이 읽는 말. 화면에는 N 만 보인다 */
    label?: string;
    className?: string;
}

/**
 * 신규 표시. 동그란 면에 N 을 적는다. 관리 화면의 로그와 댓글이 쓴다.(2026-12-29 사용자 결정)
 * 신규인지는 쓰는 쪽이 가린다. 이 컴포넌트는 그리기만 한다.
 */
export default function NewBadge({ label = '신규', className }: OwnProps) {
    return (
        <span
            title={label}
            className={cn(
                'inline-flex size-4 shrink-0 items-center justify-center rounded-full',
                'bg-badge text-2xs leading-none font-bold text-strong',
                className,
            )}
        >
            <span aria-hidden="true">N</span>
            <span className="sr-only">{label}</span>
        </span>
    );
}
