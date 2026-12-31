import { Suspense } from 'react';

import { ToastProvider } from '@/shared/ui/toast/ToastProvider';
import { getMessages } from '@/shared/util/getMessages';

import { POST_DETAIL_MESSAGES } from '../model/postDetail.messages';
import PostLike from './PostLike';
import PostLikeButtonView from './PostLikeButtonView';
import PostShare from './PostShare';

interface OwnProps {
    /** 글의 id */
    postId: string;
    /** 글의 제목. 기기 공유 시트에 넘긴다 */
    title: string;
    /** 공유하는 주소. 서버가 만든 글의 절대 주소다 */
    shareUrl: string;
}

/**
 * 공유 · 좋아요 줄. 본문의 아래, 이전 글 · 다음 글의 위에 둔다. 어느 폭에서나 한 줄이다.
 * 왼쪽은 좋아요, 오른쪽 끝은 공유 버튼이다. 좋아요 버튼이 없어도 공유 버튼은 오른쪽 끝에 남는다.
 * 좋아요의 수는 줄 안에서 따로 읽는다. 읽는 동안에는 수가 없는 비활성 버튼을 둔다.
 * 토스트는 이 줄만 써서 여기에 둔다.(docs/plan/blog/README.md 「공유 · 좋아요 줄」)
 */
export default async function PostActionBar({ postId, title, shareUrl }: OwnProps) {
    const messages = await getMessages(POST_DETAIL_MESSAGES);
    // 브라우저에 실리는 공개 값이다. 서버에서 읽어 넘긴다.(src/_app/SiteAnalytics.tsx 와 같은 방식)
    const kakaoKey = process.env['NEXT_PUBLIC_KAKAO_JS_KEY'];

    return (
        // 버튼의 수가 달라져도 줄의 높이는 44px 그대로다
        <div role="group" aria-label={messages.group} className="flex min-h-11 items-center gap-2">
            <ToastProvider>
                <Suspense fallback={<PostLikeButtonView count={null} isDisabled />}>
                    <PostLike id={postId} />
                </Suspense>
                <PostShare url={shareUrl} title={title} kakaoKey={kakaoKey} />
            </ToastProvider>
        </div>
    );
}
