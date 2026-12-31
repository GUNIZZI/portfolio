import { connection } from 'next/server';

import type { CommentTarget } from '@/entities/comment/model/comment.constants';
import type { CommentThreadData } from '@/entities/comment/model/comment.types';
import { getCommentThread } from '@/entities/comment/services/comment.services';
import { ConfirmDialogProvider } from '@/shared/ui/alertDialog/ConfirmDialogProvider';
import { ToastProvider } from '@/shared/ui/toast/ToastProvider';
import { getMessages } from '@/shared/util/getMessages';

import { COMMENT_THREAD_MESSAGES } from '../model/commentThread.messages';
import CommentBoard from './CommentBoard';
import CommentLoadError from './CommentLoadError';

/** 영역의 제목이 쓰는 id. 한 화면에 댓글 영역은 하나다 */
const TITLE_ID = 'comment-thread-title';

interface OwnProps {
    /** 대상의 종류 */
    targetType: CommentTarget;
    /** 대상의 id */
    targetId: string;
}

/**
 * 조회에 실패하면 null 을 반환한다. 조회에 실패한 화면은 사전 렌더링하지 않는다.
 * 미리 그려 두면 저장소가 돌아온 뒤에도 오류 화면이 남는다
 */
async function loadThread(
    targetType: CommentTarget,
    targetId: string,
): Promise<CommentThreadData | null> {
    try {
        return await getCommentThread(targetType, targetId);
    } catch (error) {
        console.error(error);
        // 요청마다 다시 읽게 한다
        await connection();
        return null;
    }
}

/**
 * 댓글 영역. 글 상세와 작업 상세의 본문 아래에 둔다. 위에서부터 제목 · 입력 폼 · 목록이다.
 * 본문과 따로 읽으므로 Suspense 안에 둔다.(docs/plan/comment/README.md 「구성」)
 * 토스트와 확인 창은 이 영역만 써서 여기에 둔다
 */
export default async function CommentThread({ targetType, targetId }: OwnProps) {
    const messages = await getMessages(COMMENT_THREAD_MESSAGES);
    const thread = await loadThread(targetType, targetId);

    return (
        <section
            aria-labelledby={TITLE_ID}
            className="mx-auto flex max-w-page flex-col gap-6 px-gutter pb-16"
        >
            <h2 id={TITLE_ID} className="flex gap-1 text-lead font-bold text-strong">
                {messages.title}
                {thread ? (
                    <span className="font-normal text-muted-foreground">({thread.count})</span>
                ) : null}
            </h2>
            <ToastProvider>
                <ConfirmDialogProvider>
                    {thread ? (
                        <CommentBoard
                            targetType={targetType}
                            targetId={targetId}
                            comments={thread.comments}
                        />
                    ) : (
                        <CommentLoadError />
                    )}
                </ConfirmDialogProvider>
            </ToastProvider>
        </section>
    );
}
