'use client';

import type { ColophonRole } from '@/entities/colophon/model/colophon.constants';
import { COLOPHON_ENTITY_MESSAGES } from '@/entities/colophon/model/colophon.messages';
import { cn } from '@/shared/util/cn';
import { useMessages } from '@/shared/util/useLocale';

import { COLOPHON_ROLE_DOT_CLASS } from '../model/colophon.constants';

interface OwnProps {
    role: ColophonRole;
}

/**
 * 그 일을 한 쪽을 적는 표시. 점의 색은 장식이고, 누구인지는 글자가 알린다.
 * 서버에서 그리는 표와 클라이언트의 과정 그림이 함께 써서 클라이언트 컴포넌트다
 */
export default function RoleBadge({ role }: OwnProps) {
    const { roleName } = useMessages(COLOPHON_ENTITY_MESSAGES);

    return (
        <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-chip px-2.5 py-1 text-2xs font-semibold text-foreground">
            <span
                aria-hidden="true"
                className={cn('size-1.5 rounded-full', COLOPHON_ROLE_DOT_CLASS[role])}
            />
            {roleName[role]}
        </span>
    );
}
