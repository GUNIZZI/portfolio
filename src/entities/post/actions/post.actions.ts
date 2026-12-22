'use server';

import { updateTag } from 'next/cache';

import { requireSession } from '@/entities/session/services/session.services';

import { POST_CACHE_TAG } from '../model/post.constants';
import { POST_SAVE_STATUS, type PostSaveStatus } from '../model/post.types';
import {
    createPostFromForm,
    deletePost,
    discardPostImage,
    setPostFeatured,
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
 * 글 1건을 지운다. 되돌릴 수 없다
 * @param id - 지울 글의 id
 */
export async function deletePostAction(id: string): Promise<PostSaveStatus> {
    return runChange(() => deletePost(id));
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
