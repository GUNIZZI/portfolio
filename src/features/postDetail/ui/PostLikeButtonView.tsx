'use client';

import { Button } from '@/shared/ui/button/button';
import Icon from '@/shared/ui/icon/Icon';
import { cn } from '@/shared/util/cn';
import { useMessages } from '@/shared/util/useLocale';

import { POST_DETAIL_MESSAGES } from '../model/postDetail.messages';

interface OwnProps {
    /** 좋아요의 수. 아직 읽지 못했으면 null 이고 수를 적지 않는다 */
    count: number | null;
    /** 이 브라우저에서 누른 글인가 */
    isLiked?: boolean;
    /** 누를 수 없는가. 누른 표시를 읽기 전, 저장소를 쓸 수 없을 때, 수를 읽는 동안이다 */
    isDisabled?: boolean;
    /** 서버에 보내는 중인가 */
    isLoading?: boolean;
    onClick?: () => void;
}

/**
 * 좋아요 버튼의 모양. 하트와 수다. 수는 0 도 적는다.
 * 수를 읽는 동안의 자리와 읽은 뒤의 버튼이 함께 쓴다.(docs/plan/blog/README.md 「좋아요」)
 * 누른 글은 하트를 primary 로 채운다. 색만으로 전하지 않게 모양(채움)도 함께 바뀐다
 */
export default function PostLikeButtonView({
    count,
    isLiked = false,
    isDisabled = false,
    isLoading = false,
    onClick,
}: OwnProps) {
    const messages = useMessages(POST_DETAIL_MESSAGES);
    return (
        <Button
            variant="outlineSlim"
            size="md"
            aria-pressed={isLiked}
            aria-label={count === null ? messages.like : messages.likeWithCount(count)}
            disabled={isDisabled}
            isLoading={isLoading}
            className="items-center tabular-nums"
            onClick={onClick}
        >
            <Icon
                name="heart"
                size={20}
                className={cn(
                    'transition-colors duration-fast ease-move',
                    isLiked && 'fill-primary text-primary',
                )}
            />
            {count}
        </Button>
    );
}
