import Loader from '@/shared/ui/loader/Loader';

/** 댓글을 읽는 동안 영역의 자리에 두는 로더. 본문은 그대로 보인다 */
export default function CommentThreadFallback() {
    return (
        <div className="mx-auto flex max-w-page justify-center px-gutter pb-16">
            <Loader size="md" />
        </div>
    );
}
