import type { ProjectNeighborData } from '@/entities/project/model/project.types';
import Icon from '@/shared/ui/icon/Icon';
import LocaleLink from '@/shared/ui/localeLink/LocaleLink';
import { cn } from '@/shared/util/cn';
import { getMessages } from '@/shared/util/getMessages';
import { CONTENT_LANG } from '@/config/locale';

import { PROJECT_DETAIL_MESSAGES } from '../model/projectDetail.messages';

interface OwnProps {
    prev: ProjectNeighborData | null;
    next: ProjectNeighborData | null;
}

const CARD_CLASS = cn(
    // 배치와 모양
    'flex min-h-20 min-w-0 flex-[1_1_240px] flex-col justify-center gap-1 rounded-card border border-border-card bg-card px-5 py-4',
    // hover
    'hover:border-brand',
    // 모션
    'transition-colors duration-fast ease-move',
);

/** 상세 아래에서 옆 작업으로 가는 링크. 첫 작업에는 이전이, 마지막 작업에는 다음이 없다 */
export default async function ProjectPager({ prev, next }: OwnProps) {
    const messages = await getMessages(PROJECT_DETAIL_MESSAGES);
    if (!prev && !next) return null;

    return (
        <nav aria-label={messages.pager} className="flex flex-wrap gap-4">
            {prev ? (
                <LocaleLink href={prev.href} className={CARD_CLASS}>
                    <span className="flex items-center gap-1.5 text-caption text-muted-foreground">
                        <Icon name="arrowRight" size={14} strokeWidth={2} className="rotate-180" />
                        {messages.prev}
                    </span>
                    <span lang={CONTENT_LANG} className="text-body font-bold">
                        {prev.title}
                    </span>
                </LocaleLink>
            ) : (
                // 다음 프로젝트가 오른쪽에 놓이도록 자리를 비워 둔다
                <span aria-hidden="true" className="flex-[1_1_240px] max-md:hidden" />
            )}
            {next ? (
                <LocaleLink href={next.href} className={cn(CARD_CLASS, 'items-end text-right')}>
                    <span className="flex items-center gap-1.5 text-caption text-muted-foreground">
                        {messages.next}
                        <Icon name="arrowRight" size={14} strokeWidth={2} />
                    </span>
                    <span lang={CONTENT_LANG} className="text-body font-bold">
                        {next.title}
                    </span>
                </LocaleLink>
            ) : null}
        </nav>
    );
}
