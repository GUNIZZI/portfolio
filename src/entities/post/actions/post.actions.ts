'use server';

import { updateTag } from 'next/cache';

import { requireSession } from '@/entities/session/services/session.services';

import {
    POST_CACHE_TAG,
    POST_LIKE_COUNT_CACHE_TAG,
    toPostLikeCacheTag,
} from '../model/post.constants';
import { POST_SAVE_STATUS, type PostLikeResult, type PostSaveStatus } from '../model/post.types';
import {
    createPostFromForm,
    deletePost,
    discardPostImage,
    setPostFeatured,
    setPostLike,
    setPostPublished,
    updatePost,
} from '../services/post.services';

/**
 * 세션을 다시 검사하고 변경 1건을 실행한다. 저장소가 바뀌었으면 블로그의 캐시를 지운다
 * @param change - 실행할 변경. 저장에 실패하면 예외를 던진다
 */
async function runChange(change: () => Promise<PostSaveStatus>): Promise<PostSaveStatus> {
    await requireSession();

    let status: PostSaveStatus;
    try {
        status = await change();
    } catch (error) {
        console.error(error);
        return POST_SAVE_STATUS.FAILED;
    }
    if (status === POST_SAVE_STATUS.SAVED) {
        updateTag(POST_CACHE_TAG);
    }
    return status;
}

/**
 * 글 1건을 등록한다
 * @param content - 폼이 보낸 내용. 서버에서 다시 검증하므로 타입을 믿지 않는다
 */
export async function createPostAction(content: unknown): Promise<PostSaveStatus> {
    return runChange(() => createPostFromForm(content));
}

/**
 * 글 1건을 고친다
 * @param id - 고칠 글의 id
 * @param content - 폼이 보낸 내용. 서버에서 다시 검증하므로 타입을 믿지 않는다
 */
export async function updatePostAction(id: string, content: unknown): Promise<PostSaveStatus> {
    return runChange(() => updatePost(id, content));
}

/**
 * 글 1건의 공개 여부를 바꾼다
 * @param id - 바꿀 글의 id
 * @param isPublished - 공개 화면에 보일 것인가
 */
export async function setPostPublishedAction(
    id: string,
    isPublished: boolean,
): Promise<PostSaveStatus> {
    return runChange(() => setPostPublished(id, isPublished));
}

/**
 * 글 1건의 홈 노출을 바꾼다
 * @param id - 바꿀 글의 id
 * @param isFeatured - 홈의 기술 글에 보일 것인가
 */
export async function setPostFeaturedAction(
    id: string,
    isFeatured: boolean,
): Promise<PostSaveStatus> {
    return runChange(() => setPostFeatured(id, isFeatured));
}

/**
 * 글 1건을 지운다. 되돌릴 수 없다. 지웠으면 그 글의 좋아요 수의 캐시도 지운다.
 * 글 전체의 수의 캐시는 지우지 않는다. 지운 글은 목록에 나오지 않는다
 * @param id - 지울 글의 id
 */
export async function deletePostAction(id: string): Promise<PostSaveStatus> {
    const status = await runChange(() => deletePost(id));
    if (status === POST_SAVE_STATUS.SAVED) {
        updateTag(toPostLikeCacheTag(id));
    }
    return status;
}

/**
 * 글 1건의 좋아요 수를 1 올리거나 내린다. 세션을 검사하지 않는다. 로그인 없이 누구나 부른다.
 * 수를 바꿨으면 그 글의 좋아요 수의 캐시와 목록 화면이 읽는 글 전체의 수의 캐시를 지운다. 블로그의 캐시는 지우지 않는다.
 * 방문자의 IP 는 읽지 않는다.(docs/plan/blog/README.md 「좋아요」 · 「데이터」)
 * @param id - 글의 id. 서버에서 다시 검증하므로 타입을 믿지 않는다
 * @param isLiked - 누르면 참, 취소하면 거짓. 서버에서 다시 검증하므로 타입을 믿지 않는다
 * @returns SAVED 면 바뀐 뒤의 수를 함께 낸다
 */
export async function setPostLikeAction(id: unknown, isLiked: unknown): Promise<PostLikeResult> {
    let result: PostLikeResult;
    try {
        result = await setPostLike(id, isLiked);
    } catch (error) {
        console.error(error);
        return { status: POST_SAVE_STATUS.FAILED };
    }
    if (result.status === POST_SAVE_STATUS.SAVED && typeof id === 'string') {
        updateTag(toPostLikeCacheTag(id));
        updateTag(POST_LIKE_COUNT_CACHE_TAG);
    }
    return result;
}

/**
 * 올려 두고 저장하지 않은 본문의 이미지 파일을 지운다. 글의 내용은 바뀌지 않아 캐시를 지우지 않는다
 * @param src - 지울 파일의 주소. 서버에서 다시 검증하므로 타입을 믿지 않는다
 */
export async function discardPostImageAction(src: unknown): Promise<PostSaveStatus> {
    await requireSession();
    try {
        return await discardPostImage(src);
    } catch (error) {
        console.error(error);
        return POST_SAVE_STATUS.FAILED;
    }
}
