import 'server-only';

import { FieldValue, Timestamp } from 'firebase-admin/firestore';

import { getFirestoreDb } from '@/shared/util/firebaseAdmin';

import { POST_COLLECTION } from '../model/post.constants';
import { type PostContentType, type PostDraftType, PostSchema } from '../model/post.schemas';
import type { PostResponse } from '../model/post.types';

export interface PostRepository {
    /**
     * 글 전체를 읽고 스키마로 검증한다
     * @returns 저장소가 주는 순서의 목록. 정렬하지 않는다
     * @throws 스키마에 맞지 않는 문서가 있을 때
     * @see {@link PostResponse} - 글 한 건
     */
    getPostList(): Promise<PostResponse[]>;

    /**
     * 글 1건을 등록한다. id 는 저장소가 발급하고, 등록 · 저장 시각은 서버가 기록한다
     * @param draft - 스키마로 검증하고 본문을 정제한 내용
     * @param isPublished - 공개 화면에 보일 것인가. 등록 API 는 언제나 거짓을 넘긴다
     * @returns 발급한 id
     */
    createPost(draft: PostDraftType, isPublished: boolean): Promise<string>;

    /**
     * 글 1건의 내용을 바꾼다. 등록 시각은 남긴다
     * @param id - 고칠 글의 id
     * @param content - 스키마로 검증하고 본문을 정제한 내용
     * @returns 그 id 의 글이 없으면 false
     */
    updatePost(id: string, content: PostContentType): Promise<boolean>;

    /**
     * 글 1건의 공개 여부를 바꾼다
     * @param id - 바꿀 글의 id
     * @param isPublished - 공개 화면에 보일 것인가
     * @returns 그 id 의 글이 없으면 false
     */
    updatePostPublished(id: string, isPublished: boolean): Promise<boolean>;

    /**
     * 글 1건의 문서를 지운다
     * @param id - 지울 글의 id
     * @returns 그 id 의 글이 없으면 false
     */
    deletePost(id: string): Promise<boolean>;
}

/** 저장한 시각을 직렬화할 수 있는 문자열로 바꾼다. 캐시에는 Timestamp 를 담을 수 없다 */
function toIsoString(value: unknown): string | null {
    return value instanceof Timestamp ? value.toDate().toISOString() : null;
}

function getCollection() {
    return getFirestoreDb().collection(POST_COLLECTION);
}

function toPostResponse(id: string, data: FirebaseFirestore.DocumentData): PostResponse {
    return {
        ...PostSchema.parse(data),
        id,
        createdAt: toIsoString(data['createdAt']),
        updatedAt: toIsoString(data['updatedAt']),
    };
}

/**
 * 문서가 있을 때만 바꾼다. 읽고 쓰는 사이에 지워진 문서를 다시 만들지 않는다
 * @returns 그 id 의 문서가 없으면 false
 */
async function updateIfExists(id: string, data: FirebaseFirestore.UpdateData<object>) {
    const doc = getCollection().doc(id);
    return getFirestoreDb().runTransaction(async (transaction) => {
        const snapshot = await transaction.get(doc);
        if (!snapshot.exists) {
            return false;
        }
        transaction.update(doc, { ...data, updatedAt: FieldValue.serverTimestamp() });
        return true;
    });
}

export const postRepository: PostRepository = {
    async getPostList() {
        const snapshot = await getCollection().get();
        return snapshot.docs.map((doc) => toPostResponse(doc.id, doc.data()));
    },

    async createPost(draft, isPublished) {
        const now = FieldValue.serverTimestamp();
        const doc = await getCollection().add({
            ...draft,
            published: isPublished,
            createdAt: now,
            updatedAt: now,
        });
        return doc.id;
    },

    updatePost(id, content) {
        return updateIfExists(id, { ...content });
    },

    updatePostPublished(id, isPublished) {
        return updateIfExists(id, { published: isPublished });
    },

    async deletePost(id) {
        const doc = getCollection().doc(id);
        return getFirestoreDb().runTransaction(async (transaction) => {
            const snapshot = await transaction.get(doc);
            if (!snapshot.exists) {
                return false;
            }
            transaction.delete(doc);
            return true;
        });
    },
};
