import 'server-only';

import { del, put } from '@vercel/blob';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';

import { getFirestoreDb } from '@/shared/util/firebaseAdmin';
import { IMAGE_RULE } from '@/shared/util/image';

import { POST_COLLECTION, POST_LIKE_COLLECTION } from '../model/post.constants';
import {
    type PostContentType,
    type PostDraftType,
    type PostFlagsType,
    PostLikeSchema,
    PostSchema,
} from '../model/post.schemas';
import type { PostResponse } from '../model/post.types';

/** 이미지 저장소가 브라우저에 돌려주는 응답. 올릴 때 쓰는 토큰이 들어 있다 */
export type PostImageUploadResponse = Awaited<ReturnType<typeof handleUpload>>;

export interface PostRepository {
    /**
     * 글 전체를 읽고 스키마로 검증한다
     * @returns 저장소가 주는 순서의 목록. 정렬하지 않는다
     * @throws 스키마에 맞지 않는 문서가 있을 때
     * @see {@link PostResponse} - 글 한 건
     */
    getPostList(): Promise<PostResponse[]>;

    /**
     * 글 1건을 읽는다
     * @param id - 읽을 글의 id
     * @returns 그 id 의 글이 없으면 null
     */
    getPost(id: string): Promise<PostResponse | null>;

    /**
     * 글 1건을 등록한다. id 는 저장소가 발급하고, 등록 · 저장 시각은 서버가 기록한다
     * @param draft - 스키마로 검증하고 본문을 정제한 내용
     * @param flags - 공개 여부와 홈 노출. 등록 API 는 언제나 둘 다 거짓을 넘긴다
     * @returns 발급한 id
     */
    createPost(draft: PostDraftType, flags: PostFlagsType): Promise<string>;

    /**
     * 글 1건의 내용을 바꾼다. 등록 시각은 남긴다
     * @param id - 고칠 글의 id
     * @param content - 스키마로 검증하고 본문을 정제한 내용. 공개 여부와 홈 노출이 없으면 둘은 그대로 둔다
     * @returns 그 id 의 글이 없으면 false
     */
    updatePost(id: string, content: PostDraftType | PostContentType): Promise<boolean>;

    /**
     * 글 1건의 공개 여부나 홈 노출을 바꾼다
     * @param id - 바꿀 글의 id
     * @param flags - 바꿀 값. 빠진 값은 그대로 둔다
     * @returns 그 id 의 글이 없으면 false
     */
    updatePostFlags(id: string, flags: Partial<PostFlagsType>): Promise<boolean>;

    /**
     * 글 1건의 문서를 지운다. 같은 트랜잭션에서 그 글의 좋아요 수도 지운다.
     * 따로 지우면 지우는 사이에 온 좋아요 요청이 수의 문서를 다시 만든다
     * @param id - 지울 글의 id
     * @returns 그 id 의 글이 없으면 false
     */
    deletePost(id: string): Promise<boolean>;

    /**
     * 글 1건의 좋아요 수를 읽는다. 글이 있는지와 공개 여부는 보지 않는다
     * @param id - 글의 id
     * @returns 수의 문서가 없으면 0
     */
    getLikeCount(id: string): Promise<number>;

    /**
     * 좋아요 수의 문서 전체를 한 번에 읽는다. 글이 있는지와 공개 여부는 보지 않는다
     * @returns 글의 id 가 키인 수. 수의 문서가 없는 글은 싣지 않는다
     */
    getLikeCounts(): Promise<Record<string, number>>;

    /**
     * 글 1건의 좋아요 수를 바꾼다. 트랜잭션 안에서 글의 공개 여부와 지금의 수를 읽고, 공개한 글일 때만 쓴다
     * @param id - 글의 id
     * @param decide - 지금의 수를 받아 바꿀 수를 내는 함수. 충돌하면 다시 불릴 수 있어 순수 함수여야 한다
     * @returns 바뀐 뒤의 수. 없는 글이거나 숨긴 글이면 null
     */
    updateLikeCount(id: string, decide: (count: number) => number): Promise<number | null>;

    /**
     * 브라우저가 이미지 저장소에 본문의 이미지를 바로 올릴 수 있게 토큰을 만든다. 형식과 크기의 제한을 토큰에 담는다
     * @param request - 브라우저가 보낸 요청
     * @param body - 요청의 본문
     * @throws 요청이 올리기 요청의 모양이 아닐 때
     */
    createImageUploadToken(request: Request, body: unknown): Promise<PostImageUploadResponse>;

    /**
     * 서버가 받은 이미지 1장을 이미지 저장소에 올린다. 같은 이름의 파일을 올려도 앞의 파일을 덮지 않는다
     * @param pathname - 저장소에 둘 경로. `posts/a.png`
     * @param bytes - 파일의 내용
     * @param contentType - 파일의 형식
     * @returns 올린 파일의 주소
     */
    uploadImage(pathname: string, bytes: Buffer, contentType: string): Promise<string>;

    /**
     * 이미지 저장소의 파일 1개를 지운다
     * @param src - 지울 파일의 주소
     */
    deleteImage(src: string): Promise<void>;
}

/** 저장한 시각을 직렬화할 수 있는 문자열로 바꾼다. 캐시에는 Timestamp 를 담을 수 없다 */
function toIsoString(value: unknown): string | null {
    return value instanceof Timestamp ? value.toDate().toISOString() : null;
}

function getCollection() {
    return getFirestoreDb().collection(POST_COLLECTION);
}

function getLikeCollection() {
    return getFirestoreDb().collection(POST_LIKE_COLLECTION);
}

/** 수의 문서에서 좋아요 수를 읽는다. 문서가 없으면 0 이다 */
function toLikeCount(data: FirebaseFirestore.DocumentData | undefined): number {
    return PostLikeSchema.parse(data ?? {}).count;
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

    async getPost(id) {
        const snapshot = await getCollection().doc(id).get();
        const data = snapshot.data();
        return data ? toPostResponse(id, data) : null;
    },

    async createPost(draft, flags) {
        const now = FieldValue.serverTimestamp();
        const doc = await getCollection().add({
            ...draft,
            published: flags.published,
            featured: flags.featured,
            createdAt: now,
            updatedAt: now,
        });
        return doc.id;
    },

    updatePost(id, content) {
        return updateIfExists(id, { ...content });
    },

    updatePostFlags(id, flags) {
        return updateIfExists(id, { ...flags });
    },

    async deletePost(id) {
        const doc = getCollection().doc(id);
        return getFirestoreDb().runTransaction(async (transaction) => {
            const snapshot = await transaction.get(doc);
            if (!snapshot.exists) {
                return false;
            }
            transaction.delete(doc);
            transaction.delete(getLikeCollection().doc(id));
            return true;
        });
    },

    async getLikeCount(id) {
        const snapshot = await getLikeCollection().doc(id).get();
        return toLikeCount(snapshot.data());
    },

    async getLikeCounts() {
        const snapshot = await getLikeCollection().get();
        return Object.fromEntries(snapshot.docs.map((doc) => [doc.id, toLikeCount(doc.data())]));
    },

    async updateLikeCount(id, decide) {
        const postDoc = getCollection().doc(id);
        const likeDoc = getLikeCollection().doc(id);
        return getFirestoreDb().runTransaction(async (transaction) => {
            const [post, like] = await transaction.getAll(postDoc, likeDoc);
            if (!post?.exists || post.get('published') !== true) {
                return null;
            }
            const count = decide(toLikeCount(like?.data()));
            transaction.set(likeDoc, { count });
            return count;
        });
    },

    createImageUploadToken(request, body) {
        return handleUpload({
            request,
            // handleUpload 가 요청 형식을 검사하고 형식이 잘못되면 예외를 던진다
            body: body as HandleUploadBody,
            onBeforeGenerateToken: () =>
                Promise.resolve({
                    allowedContentTypes: [...IMAGE_RULE.CONTENT_TYPES],
                    maximumSizeInBytes: IMAGE_RULE.MAX_BYTES,
                    // 같은 이름의 파일을 올려도 앞의 파일을 덮지 않는다
                    addRandomSuffix: true,
                }),
        });
    },

    async uploadImage(pathname, bytes, contentType) {
        const uploaded = await put(pathname, bytes, {
            access: 'public',
            contentType,
            addRandomSuffix: true,
        });
        return uploaded.url;
    },

    async deleteImage(src) {
        await del(src);
    },
};
