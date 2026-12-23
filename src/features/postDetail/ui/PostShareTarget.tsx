import { type ReactNode, useId } from 'react';

import { Button } from '@/shared/ui/button/button';
import { cn } from '@/shared/util/cn';

interface OwnProps {
    /** 아이콘 아래의 이름표. 버튼의 이름이 된다 */
    label: string;
    /** 버튼 안의 아이콘. aria-hidden 이어야 한다 */
    icon: ReactNode;
    /** 새 탭으로 여는 공유 화면의 주소. 주면 버튼 대신 링크로 그린다 */
    href?: string;
    isDisabled?: boolean;
    hndlClick: () => void;
}

/** 아이콘만 있는 버튼. 면은 44px 원이다 */
const ICON_BUTTON_CLASS = 'size-11 items-center justify-center px-0';

/**
 * 공유 모달의 수단 1개. 44px 원형 버튼과 그 아래의 이름표다.
 * 버튼의 이름은 이름표를 가리켜 적는다. 이름표는 스크린 리더에서 가려 두 번 읽히지 않게 한다.
 * (docs/plan/blog/README.md 「공유」 · 검토 필요 사항 46번)
 */
export default function PostShareTarget({
    label,
    icon,
    href,
    isDisabled = false,
    hndlClick,
}: OwnProps) {
    const labelId = useId();

    return (
        // 폭을 같게 둔다. 이름표의 길이가 달라도 버튼의 간격이 고르다
        <li className="flex w-16 flex-col items-center gap-2">
            {href ? (
                <Button
                    asChild
                    variant="outlineSlim"
                    size="md"
                    aria-labelledby={labelId}
                    className={ICON_BUTTON_CLASS}
                >
                    {/* 새 탭이 열리지 않아도 알리지 않는다.(docs/plan/blog/README.md 검토 필요 사항 48번) */}
                    <a href={href} target="_blank" rel="noopener" onClick={hndlClick}>
                        {icon}
                    </a>
                </Button>
            ) : (
                <Button
                    variant="outlineSlim"
                    size="md"
                    aria-labelledby={labelId}
                    className={ICON_BUTTON_CLASS}
                    disabled={isDisabled}
                    onClick={hndlClick}
                >
                    {icon}
                </Button>
            )}
            <span
                id={labelId}
                aria-hidden="true"
                // 비활성인 버튼과 함께 흐려진다
                className={cn(
                    'text-center text-caption text-muted-foreground',
                    isDisabled && 'opacity-disabled',
                )}
            >
                {label}
            </span>
        </li>
    );
}
