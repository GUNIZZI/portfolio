import type { CommentTarget } from '@/entities/comment/model/comment.constants';
import type { CommentAdminThreadData } from '@/entities/comment/model/comment.types';
import { getCommentAdminThread } from '@/entities/comment/services/comment.services';
import Panel from '@/shared/ui/panel/Panel';

import { MANAGER_MESSAGE } from '../model/commentManager.constants';
import CommentAdminItem from './CommentAdminItem';

/** 구역의 제목이 쓰는 id. 한 화면에 댓글 구역은 하나다 */
const TITLE_ID = 'comment-manager-title';

interface OwnProps {
    /** 대상의 종류 */
    targetType: CommentTarget;
    /** 대상의 id */
    targetId: string;
}

/** 조회에 실패하면 null 을 반환한다. 화면은 구역 안에만 오류를 그리고 위의 폼은 그대로 둔다 */
async function loadThread(
    targetType: CommentTarget,
    targetId: string,
): Promise<CommentAdminThreadData | null> {
    try {
        return await getCommentAdminThread(targetType, targetId);
    } catch (error) {
        console.error(error);
        return null;
    }
}

/**
 * 관리 화면의 댓글 구역(S-03). 글 수정과 프로젝트 수정의 폼 아래에 둔다.
 * 그 대상의 댓글을 공개 · 보류 · 숨김 모두 답글 구조 그대로 보여 준다. 캐시하지 않고 지금의 상태를 읽는다.
 * (docs/plan/comment/README.md 「댓글 관리」)
 */
export default async function CommentSection({ targetType, targetId }: OwnProps) {
    const thread = await loadThread(targetType, targetId);

    return (
        <section aria-labelledby={TITLE_ID} className="flex flex-col gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 id={TITLE_ID} className="text-lead font-bold text-strong">
                    {MANAGER_MESSAGE.TITLE}
                </h2>
                {thread ? (
                    <p className="text-xs text-muted-foreground tabular-nums">
                        전체 <strong className="font-semibold text-strong">{thread.total}</strong>건
                        · 보류 <strong className="font-semibold text-strong">{thread.held}</strong>
                        건 · 숨김{' '}
                        <strong className="font-semibold text-strong">{thread.hidden}</strong>건
                    </p>
                ) : null}
            </div>
            <Panel className="px-5 py-2">
                {thread === null ? (
                    <p role="alert" className="py-6 text-body text-foreground">
                        {MANAGER_MESSAGE.LOAD_FAILED}
                    </p>
                ) : null}
                {thread?.comments.length === 0 ? (
                    <p className="py-6 text-body text-muted-foreground">{MANAGER_MESSAGE.EMPTY}</p>
                ) : null}
                {thread && thread.comments.length > 0 ? (
                    <ul className="flex flex-col">
                        {thread.comments.map((comment) => (
                            <CommentAdminItem key={comment.id} comment={comment} />
                        ))}
                    </ul>
                ) : null}
            </Panel>
        </section>
    );
}
