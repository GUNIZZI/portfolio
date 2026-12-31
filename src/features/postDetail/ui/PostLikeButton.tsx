'use client';

import { useState, useSyncExternalStore } from 'react';

import { setPostLikeAction } from '@/entities/post/actions/post.actions';
import { POST_SAVE_STATUS } from '@/entities/post/model/post.types';
import { useToast } from '@/shared/ui/toast/ToastProvider';
import { useMessages } from '@/shared/util/useLocale';

import { POST_DETAIL_MESSAGES } from '../model/postDetail.messages';
import {
    readLikedPost,
    subscribeLikedPost,
    toLikedIdList,
    writeLikedPost,
} from '../model/postDetail.utils';
import PostLikeButtonView from './PostLikeButtonView';

interface OwnProps {
    /** 글의 id */
    id: string;
    /** 서버가 읽은 좋아요의 수 */
    count: number;
}

/** 미리 그린 화면과 하이드레이션에서는 누른 표시를 아직 읽지 않았다 */
function readServerSnapshot(): undefined {
    return undefined;
}

/**
 * 좋아요 버튼. 누른 표시는 브라우저의 localStorage 에만 두고 서버는 수만 바꾼다.
 * 미리 그린 화면에서는 누르지 않은 모양이고 비활성이다. 브라우저에서 표시를 읽은 뒤에 활성으로 바뀐다.
 * 저장소를 쓸 수 없으면 비활성으로 남는다.(docs/plan/blog/README.md 「좋아요」)
 */
export default function PostLikeButton({ id, count }: OwnProps) {
    const messages = useMessages(POST_DETAIL_MESSAGES);
    // undefined 는 읽기 전, null 은 저장소를 쓸 수 없음, 문자열은 저장된 값이다
    const snapshot = useSyncExternalStore(subscribeLikedPost, readLikedPost, readServerSnapshot);
    // 서버가 돌려준 수. 액션이 캐시를 지워 화면이 다시 그려져도 이 값을 적는다
    const [savedCount, setSavedCount] = useState<number | null>(null);
    const [isSending, setIsSending] = useState(false);
    const toast = useToast();

    const isUsable = typeof snapshot === 'string';
    const isLiked = isUsable && toLikedIdList(snapshot).includes(id);

    async function hndlClick() {
        // 요청 직전에 다시 읽는다. 다른 탭에서 누른 글이면 취소로 처리한다
        const raw = readLikedPost();
        if (raw === null) return;
        const isNextLiked = !toLikedIdList(raw).includes(id);

        setIsSending(true);
        try {
            const result = await setPostLikeAction(id, isNextLiked);
            if (result.status === POST_SAVE_STATUS.SAVED) {
                writeLikedPost(id, isNextLiked);
                setSavedCount(result.count);
            } else {
                toast.error(messages.likeFailed);
            }
        } catch {
            // 응답을 받지 못했다. 같은 요청을 다시 보내지 않는다
            toast.error(messages.likeFailed);
        } finally {
            setIsSending(false);
        }
    }

    return (
        <PostLikeButtonView
            count={savedCount ?? count}
            isLiked={isLiked}
            isDisabled={!isUsable}
            isLoading={isSending}
            onClick={() => {
                void hndlClick();
            }}
        />
    );
}
