import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

import { timingSafeEqual } from 'node:crypto';
import sanitizeHtml from 'sanitize-html';

import { toUpdatedAtText } from '@/shared/util/dateText';
import { isStoredImageSrc, toImagePathname } from '@/shared/util/image';
import { getServerEnv } from '@/shared/util/serverEnv';

import {
    POST_ADMIN_PAGE_SIZE,
    POST_API_ERROR,
    POST_API_IMAGE_MAX_BYTES,
    POST_CACHE_TAG,
    POST_FIELD_ERROR,
    POST_IMAGE_FOLDER,
    POST_LIKE_COUNT_CACHE_TAG,
    toPostLikeCacheTag,
} from '../model/post.constants';
import {
    PostContentSchema,
    type PostContentType,
    PostDraftSchema,
    type PostDraftType,
    PostIdSchema,
} from '../model/post.schemas';
import {
    POST_SAVE_STATUS,
    POST_STATUS_FILTER,
    type PostAdminPageData,
    type PostCreateResult,
    type PostData,
    type PostDetailData,
    type PostDraftData,
    type PostEditorData,
    type PostImageUploadResult,
    type PostLikeResult,
    type PostNeighborData,
    type PostResponse,
    type PostRowData,
    type PostSaveStatus,
    type PostStatusFilter,
    type PostUpdateResult,
} from '../model/post.types';
import { type PostImageUploadResponse, postRepository } from '../repositories/post.repositories';

const DATE_FORMAT = new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
});

/**
 * 등록한 시각을 블로그의 작성일 문구로 바꾼다. 한국 시각으로 적는다
 * @param createdAt - 등록한 시각(ISO 8601). 기록이 없으면 null
 * @returns 2026.12.08 형식의 문구. 기록이 없으면 null
 */
export function toPostDateText(createdAt: string | null): string | null {
    if (!createdAt) {
        return null;
    }
    const parts = Object.fromEntries(
        DATE_FORMAT.formatToParts(new Date(createdAt)).map((part) => [part.type, part.value]),
    );
    return `${parts['year']}.${parts['month']}.${parts['day']}`;
}

/** 글 상세의 주소 */
function toDetailHref(id: string): string {
    return `/blog/${id}`;
}

export function toPostData(post: PostResponse): PostData {
    return {
        id: post.id,
        title: post.title,
        summary: post.summary,
        source: post.source,
        tags: post.tags,
        href: toDetailHref(post.id),
        dateText: toPostDateText(post.createdAt),
        dateTime: post.createdAt,
    };
}

export function toPostRowData(post: PostResponse): PostRowData {
    return {
        id: post.id,
        title: post.title,
        source: post.source,
        tags: post.tags,
        isPublished: post.published,
        isFeatured: post.published && post.featured,
        createdAtText: toUpdatedAtText(post.createdAt),
    };
}

/**
 * 등록한 시각이 늦은 것부터 놓는다. 저장소가 주는 순서는 정해져 있지 않다.
 * 시각의 기록이 없는 글은 맨 뒤에 놓고, 시각이 같으면 제목 순이다
 */
export function sortPostList(list: PostResponse[]): PostResponse[] {
    return list.toSorted(
        (a, b) =>
            (b.createdAt ?? '').localeCompare(a.createdAt ?? '') || a.title.localeCompare(b.title),
    );
}

/**
 * 글 전체를 읽어 최근 것부터 놓는다. 결과를 캐시해 공개 화면이 요청마다 저장소를 부르지 않게 한다.
 * 글을 등록하거나 바꾸거나 지우면 POST_CACHE_TAG 의 캐시를 지운다
 */
async function getPostResponseList(): Promise<PostResponse[]> {
    'use cache';
    cacheTag(POST_CACHE_TAG);
    cacheLife('days');

    return sortPostList(await postRepository.getPostList());
}

/** 공개한 글만 최근 것부터. 공개 화면은 이 목록만 그린다 */
async function getPublishedResponseList(): Promise<PostResponse[]> {
    const list = await getPostResponseList();
    return list.filter((post) => post.published);
}

/** 블로그의 목록에 그릴 글. 공개한 것 전부다 */
export async function getPostList(): Promise<PostData[]> {
    const list = await getPublishedResponseList();
    return list.map(toPostData);
}

/**
 * 홈의 기술 글에 그릴 글. 공개하고 홈 노출을 켠 것만 최근 것부터 낸다. 건수는 자르지 않는다.
 * (docs/plan/home/README.md 「기술 글 섹션」)
 */
export async function getFeaturedPostList(): Promise<PostData[]> {
    const list = await getPublishedResponseList();
    return list.filter((post) => post.featured).map(toPostData);
}

function toNeighbor(post: PostResponse | undefined): PostNeighborData | null {
    return post ? { title: post.title, href: toDetailHref(post.id) } : null;
}

/**
 * 목록에서 한 건을 상세 화면용으로 바꾼다. 앞뒤 글은 목록의 순서를 따른다
 * @param list - 공개한 글 전체. 순서가 화면의 순서다
 * @param index - 바꿀 글의 위치
 * @returns 그 위치에 글이 없으면 null
 */
export function toPostDetailData(
    list: readonly PostResponse[],
    index: number,
): PostDetailData | null {
    const post = list[index];
    if (!post) {
        return null;
    }
    return {
        ...toPostData(post),
        body: post.body,
        prev: toNeighbor(list[index - 1]),
        next: toNeighbor(list[index + 1]),
    };
}

/** 글 상세 한 건. 없는 id 이거나 숨긴 글이면 null */
export async function getPost(id: string): Promise<PostDetailData | null> {
    const list = await getPublishedResponseList();
    const index = list.findIndex((post) => post.id === id);
    return index === -1 ? null : toPostDetailData(list, index);
}

/** 상세 페이지를 미리 그릴 id 전체. 공개한 것만이다 */
export async function getPostIdList(): Promise<string[]> {
    const list = await getPublishedResponseList();
    return list.map((post) => post.id);
}

const STATUS_FILTERS: readonly PostStatusFilter[] = Object.values(POST_STATUS_FILTER);

/**
 * 주소의 값을 관리 화면의 탭으로 읽는다. 3가지가 아닌 값은 전체다.
 * (docs/plan/admin/posts/README.md 「상태로 걸러 보기」)
 */
export function parsePostStatusFilter(value: unknown): PostStatusFilter {
    return STATUS_FILTERS.find((filter) => filter === value) ?? POST_STATUS_FILTER.ALL;
}

/** 주소의 값을 페이지 번호로 읽는다. 1 이상의 정수가 아니면 1 이다 */
export function parsePostPage(value: unknown): number {
    const page = typeof value === 'string' ? Number(value) : NaN;
    return Number.isInteger(page) && page >= 1 ? page : 1;
}

/**
 * 관리 화면의 한 페이지. 최근 것부터 20건이고, 탭마다의 건수를 함께 낸다.
 * 캐시한 글 전체에서 고른다. 글이 많지 않아 저장소에 따로 묻지 않는다
 * @param filter - 고른 탭
 * @param page - 페이지 번호. 1부터 센다
 */
export async function getPostAdminPage(
    filter: PostStatusFilter,
    page: number,
): Promise<PostAdminPageData> {
    const list = await getPostResponseList();
    const byFilter: Record<PostStatusFilter, PostResponse[]> = {
        hidden: list.filter((post) => !post.published),
        public: list.filter((post) => post.published),
        all: list,
    };
    const start = (page - 1) * POST_ADMIN_PAGE_SIZE;
    return {
        rows: byFilter[filter].slice(start, start + POST_ADMIN_PAGE_SIZE).map(toPostRowData),
        totalElements: byFilter[filter].length,
        page,
        counts: {
            hidden: byFilter.hidden.length,
            public: byFilter.public.length,
            all: list.length,
        },
        featuredCount: byFilter.public.filter((post) => post.featured).length,
    };
}

/**
 * 관리 화면의 수정 폼이 그릴 글 1건
 * @param id - 글의 id
 * @returns 그 id 의 글이 없으면 null
 */
export async function getPostEditor(id: string): Promise<PostEditorData | null> {
    const list = await getPostResponseList();
    const post = list.find((item) => item.id === id);
    if (!post) {
        return null;
    }
    return {
        id,
        content: {
            title: post.title,
            summary: post.summary,
            body: post.body,
            source: post.source,
            tags: post.tags,
            published: post.published,
            featured: post.published && post.featured,
        },
        createdAtText: toUpdatedAtText(post.createdAt),
    };
}

/**
 * 본문에 남기는 태그. 관리 화면의 에디터가 내는 서식이다.(src/shared/ui/tiptapEditor/TiptapEditor.tsx)
 * 프로젝트 본문의 목록(src/entities/project/services/project.services.ts 의 BODY_ALLOWED_TAGS)과 같다.
 * 이미지도 남긴다. 에디터를 쓰는 곳은 어디서나 이미지를 올린다.(2026-12-09 사용자 결정)
 */
const BODY_ALLOWED_TAGS = [
    'h2',
    'h3',
    'p',
    'br',
    'hr',
    'strong',
    'em',
    'u',
    's',
    'code',
    'pre',
    'blockquote',
    'ul',
    'ol',
    'li',
    'a',
    'img',
    'table',
    'colgroup',
    'col',
    'tbody',
    'tr',
    'th',
    'td',
];

/** `<col>` 의 폭으로 받는 값. 에디터가 내는 꼴(`33.33%`)만 받는다. 열의 폭은 끌어서 바꾼다(2026-12-16 사용자 결정) */
const COL_WIDTH = /^\d{1,3}(?:\.\d{1,2})?%$/;

/**
 * 본문에 든 이미지의 주소. 정제한 본문에서 읽는다. 이미지 저장소의 주소만 낸다
 * @param body - 저장된 본문
 */
export function toBodyImageList(body: string): string[] {
    const list: string[] = [];
    sanitizeHtml(body, {
        allowedTags: ['img'],
        allowedAttributes: { img: ['src'] },
        exclusiveFilter: (frame) => {
            const src = frame.attribs['src'];
            if (frame.tag === 'img' && src && isStoredImageSrc(src)) {
                list.push(src);
            }
            return false;
        },
    });
    return [...new Set(list)];
}

/**
 * 본문을 정제한다. 에디터의 서식 태그만 남기고, 링크는 http · https · mailto 주소만 남긴다.
 * 이미지는 이미지 저장소의 주소만 남긴다. 등록 API 로 받은 글도 같다
 * @param body - 받은 본문 HTML
 * @returns 정제한 HTML. 글자도 이미지도 남지 않으면 null
 */
export function sanitizePostBody(body: string): string | null {
    const sanitized = sanitizeHtml(body, {
        allowedTags: BODY_ALLOWED_TAGS,
        allowedAttributes: {
            a: ['href', 'target', 'rel'],
            ol: ['start'],
            img: ['src', 'alt', 'width', 'height'],
            th: ['colspan', 'rowspan'],
            td: ['colspan', 'rowspan'],
            col: ['style'],
        },
        // 표의 열 폭. 에디터가 `<col>` 에 % 로 적는다(src/shared/ui/tiptapEditor/tiptapTableWidth.ts)
        allowedStyles: { col: { width: [COL_WIDTH] } },
        allowedSchemes: ['http', 'https', 'mailto'],
        exclusiveFilter: (frame) => frame.tag === 'img' && !isStoredImageSrc(frame.attribs['src']),
    }).trim();
    const text = sanitizeHtml(sanitized, { allowedTags: [], allowedAttributes: {} }).trim();
    return text === '' && !sanitized.includes('<img') ? null : sanitized;
}

/**
 * 요청의 Authorization 값이 등록 토큰과 같은가. 등록 API 가 글을 받기 전에 부른다.
 * 환경 변수 POST_API_TOKEN 이 없으면 모든 요청을 거절한다.
 * 비교 시간으로 값을 추측하기 어렵도록 상수 시간 비교를 사용한다.(docs/plan/admin/posts/README.md 「등록 API」)
 * @param authorization - 요청의 Authorization 헤더. `Bearer <등록 토큰>`
 */
export function isPostApiToken(authorization: string | null): boolean {
    const token = getServerEnv().POST_API_TOKEN;
    const prefix = 'Bearer ';
    if (!token || !authorization?.startsWith(prefix)) {
        return false;
    }
    const given = Buffer.from(authorization.slice(prefix.length));
    const expected = Buffer.from(token);
    return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * 등록 API 가 받은 글 1건을 검증하고 숨김으로 등록한다
 * @param draft - 요청의 본문. 타입을 믿지 않는다
 */
export async function createPost(draft: unknown): Promise<PostCreateResult> {
    const parsed = PostDraftSchema.safeParse(draft);
    if (!parsed.success) {
        return {
            status: POST_SAVE_STATUS.INVALID,
            message: parsed.error.issues[0]?.message ?? '',
        };
    }
    const body = sanitizePostBody(parsed.data.body);
    if (body === null) {
        return { status: POST_SAVE_STATUS.INVALID, message: POST_FIELD_ERROR.BODY };
    }
    const content: PostDraftType = { ...parsed.data, body };
    // 요청은 공개 여부와 홈 노출을 정할 수 없다. 언제나 숨김으로 등록한다
    const id = await postRepository.createPost(content, { published: false, featured: false });
    return { status: POST_SAVE_STATUS.SAVED, id };
}

/**
 * 관리 화면의 등록 폼이 보낸 글 1건을 검증하고 등록한다. 공개 여부와 홈 노출은 폼에서 고른 대로다.
 * 숨긴 글은 홈 노출을 켜지 않는다
 * @param content - 폼이 보낸 내용
 */
export async function createPostFromForm(content: unknown): Promise<PostSaveStatus> {
    const parsed = PostContentSchema.safeParse(content);
    if (!parsed.success) {
        return POST_SAVE_STATUS.INVALID;
    }
    const body = sanitizePostBody(parsed.data.body);
    if (body === null) {
        return POST_SAVE_STATUS.INVALID;
    }
    const { published, featured, ...draft } = parsed.data;
    await postRepository.createPost(
        { ...draft, body },
        { published, featured: published && featured },
    );
    return POST_SAVE_STATUS.SAVED;
}

/**
 * 쓰지 않게 된 본문의 이미지 파일을 지운다. 지우지 못해도 던지지 않는다.
 * 문서는 이미 바뀌었고, 남은 파일은 화면에 나오지 않는다
 */
async function removeImage(src: string): Promise<void> {
    try {
        await postRepository.deleteImage(src);
    } catch (error) {
        console.error(error);
    }
}

/**
 * 고친 본문에서 빠진 이미지의 파일을 지운다
 * @param previousBody - 고치기 전의 본문
 * @param body - 고친 본문
 */
async function removeDroppedImages(previousBody: string, body: string): Promise<void> {
    const kept = toBodyImageList(body);
    const dropped = toBodyImageList(previousBody).filter((src) => !kept.includes(src));
    await Promise.all(dropped.map(removeImage));
}

/**
 * 관리 화면의 수정 폼이 보낸 글 1건을 검증하고 고친다. 숨긴 글은 홈 노출을 끈다.
 * 본문에서 뺀 이미지는 이미지 저장소에서도 지운다
 * @param id - 고칠 글의 id
 * @param content - 폼이 보낸 내용
 */
export async function updatePost(id: string, content: unknown): Promise<PostSaveStatus> {
    const parsed = PostContentSchema.safeParse(content);
    if (!parsed.success) {
        return POST_SAVE_STATUS.INVALID;
    }
    const body = sanitizePostBody(parsed.data.body);
    if (body === null) {
        return POST_SAVE_STATUS.INVALID;
    }
    const previous = await postRepository.getPost(id);
    if (!previous) {
        return POST_SAVE_STATUS.NOT_FOUND;
    }
    const next: PostContentType = {
        ...parsed.data,
        body,
        featured: parsed.data.published && parsed.data.featured,
    };
    const isUpdated = await postRepository.updatePost(id, next);
    if (!isUpdated) {
        return POST_SAVE_STATUS.NOT_FOUND;
    }
    await removeDroppedImages(previous.body, body);
    return POST_SAVE_STATUS.SAVED;
}

/**
 * 조회 API 가 내줄 글 1건. 숨긴 글도 낸다. 작성 스킬이 고치기 전에 지금의 내용을 읽는다.
 * 캐시가 아니라 저장소에서 읽는다. 관리 화면에서 방금 고친 내용을 덮어쓰지 않게 한다.
 * (docs/plan/admin/posts/README.md 「조회 · 수정 API」)
 * @param id - 읽을 글의 id
 * @returns 그 id 의 글이 없으면 null
 */
export async function getPostDraft(id: string): Promise<PostDraftData | null> {
    const post = await postRepository.getPost(id);
    if (!post) {
        return null;
    }
    return {
        id: post.id,
        title: post.title,
        summary: post.summary,
        source: post.source,
        tags: post.tags,
        body: post.body,
        published: post.published,
    };
}

/**
 * 수정 API 가 받은 글 1건을 검증하고 고친다. 5개 항목을 통째로 바꾼다.
 * 공개 여부 · 홈 노출 · 등록 시각은 바꾸지 않는다. 공개한 글도 고친다. 본문에서 뺀 이미지는 이미지 저장소에서도 지운다.
 * (docs/plan/admin/posts/README.md 「조회 · 수정 API」)
 * @param id - 고칠 글의 id
 * @param draft - 요청의 본문. 타입을 믿지 않는다
 */
export async function updatePostDraft(id: string, draft: unknown): Promise<PostUpdateResult> {
    const parsed = PostDraftSchema.safeParse(draft);
    if (!parsed.success) {
        return {
            status: POST_SAVE_STATUS.INVALID,
            message: parsed.error.issues[0]?.message ?? '',
        };
    }
    const body = sanitizePostBody(parsed.data.body);
    if (body === null) {
        return { status: POST_SAVE_STATUS.INVALID, message: POST_FIELD_ERROR.BODY };
    }
    const previous = await postRepository.getPost(id);
    if (!previous) {
        return { status: POST_SAVE_STATUS.NOT_FOUND };
    }
    // 스키마가 5개 항목만 남긴다. 요청에 공개 여부나 홈 노출이 있어도 저장소에 넘기지 않는다
    const next: PostDraftType = { ...parsed.data, body };
    const isUpdated = await postRepository.updatePost(id, next);
    if (!isUpdated) {
        return { status: POST_SAVE_STATUS.NOT_FOUND };
    }
    await removeDroppedImages(previous.body, body);
    return { status: POST_SAVE_STATUS.SAVED };
}

/**
 * 글 1건의 공개 여부를 바꾼다. 숨기면 홈 노출도 함께 끈다.
 * (docs/plan/admin/posts/README.md 「홈 노출」)
 * @param id - 바꿀 글의 id
 * @param isPublished - 공개 화면에 보일 것인가
 */
export async function setPostPublished(id: string, isPublished: boolean): Promise<PostSaveStatus> {
    const flags = isPublished ? { published: true } : { published: false, featured: false };
    const isUpdated = await postRepository.updatePostFlags(id, flags);
    return isUpdated ? POST_SAVE_STATUS.SAVED : POST_SAVE_STATUS.NOT_FOUND;
}

/**
 * 글 1건의 홈 노출을 바꾼다. 숨긴 글은 켤 수 없다.
 * (docs/plan/admin/posts/README.md 「홈 노출」)
 * @param id - 바꿀 글의 id
 * @param isFeatured - 홈의 기술 글에 보일 것인가
 */
export async function setPostFeatured(id: string, isFeatured: boolean): Promise<PostSaveStatus> {
    const previous = await postRepository.getPost(id);
    if (!previous) {
        return POST_SAVE_STATUS.NOT_FOUND;
    }
    if (isFeatured && !previous.published) {
        return POST_SAVE_STATUS.INVALID;
    }
    const isUpdated = await postRepository.updatePostFlags(id, { featured: isFeatured });
    return isUpdated ? POST_SAVE_STATUS.SAVED : POST_SAVE_STATUS.NOT_FOUND;
}

/**
 * 글 1건을 지운다. 되돌릴 수 없다. 본문의 이미지도 이미지 저장소에서 지운다.
 * 좋아요 수는 저장소가 글과 같은 트랜잭션에서 지운다
 * @param id - 지울 글의 id
 */
export async function deletePost(id: string): Promise<PostSaveStatus> {
    const previous = await postRepository.getPost(id);
    if (!previous) {
        return POST_SAVE_STATUS.NOT_FOUND;
    }
    const isDeleted = await postRepository.deletePost(id);
    if (!isDeleted) {
        return POST_SAVE_STATUS.NOT_FOUND;
    }
    await Promise.all(toBodyImageList(previous.body).map(removeImage));
    return POST_SAVE_STATUS.SAVED;
}

/**
 * 글 1건의 좋아요 수. 글의 캐시와 따로 글마다의 태그로 캐시한다. 좋아요를 누르거나 글을 지우면 그 글의 태그만 지운다.
 * 글이 있는지와 공개 여부는 보지 않는다. 글 상세의 페이지가 본다.(docs/plan/blog/README.md 「데이터」)
 * @param id - 글의 id
 * @returns 누른 적이 없는 글은 0
 * @throws 저장소를 읽지 못했을 때. 화면은 좋아요 버튼을 그리지 않는다
 */
export async function getPostLikeCount(id: string): Promise<number> {
    'use cache';
    cacheTag(toPostLikeCacheTag(id));
    cacheLife('days');

    return postRepository.getLikeCount(id);
}

/**
 * 글 전체의 좋아요 수. 목록 화면이 줄마다 보여 준다. 글마다의 캐시와 따로 태그 하나로 캐시한다.
 * 좋아요를 누르면 이 캐시도 지운다. 글을 지울 때는 지우지 않는다. 지운 글은 목록에 나오지 않는다.
 * (docs/plan/blog/README.md 「데이터」)
 * @returns 글의 id 가 키인 수. 누른 적이 없는 글은 싣지 않는다
 * @throws 저장소를 읽지 못했을 때
 */
export async function getPostLikeCounts(): Promise<Record<string, number>> {
    'use cache';
    cacheTag(POST_LIKE_COUNT_CACHE_TAG);
    cacheLife('days');

    return postRepository.getLikeCounts();
}

/**
 * 좋아요를 누르거나 취소한 뒤의 수. 0 아래로 내려가지 않는다
 * @param count - 지금의 수
 * @param isLiked - 누르면 참, 취소하면 거짓
 */
export function toNextPostLikeCount(count: number, isLiked: boolean): number {
    return isLiked ? count + 1 : Math.max(0, count - 1);
}

/**
 * 글 1건의 좋아요 수를 1 올리거나 내린다. 로그인 없이 누구나 부른다. 공개한 글의 수만 바꾼다.
 * 누가 눌렀는지는 받지도 남기지도 않는다. 누른 표시는 브라우저에만 있다.(docs/plan/blog/README.md 「좋아요」)
 * @param id - 글의 id. 타입을 믿지 않는다
 * @param isLiked - 누르면 참, 취소하면 거짓. 타입을 믿지 않는다
 */
export async function setPostLike(id: unknown, isLiked: unknown): Promise<PostLikeResult> {
    const parsedId = PostIdSchema.safeParse(id);
    if (!parsedId.success || typeof isLiked !== 'boolean') {
        return { status: POST_SAVE_STATUS.INVALID };
    }
    const count = await postRepository.updateLikeCount(parsedId.data, (current) =>
        toNextPostLikeCount(current, isLiked),
    );
    return count === null
        ? { status: POST_SAVE_STATUS.NOT_FOUND }
        : { status: POST_SAVE_STATUS.SAVED, count };
}

/**
 * 브라우저가 이미지 저장소에 본문의 이미지를 바로 올릴 수 있게 토큰을 만든다
 * @param request - 브라우저가 보낸 요청
 * @param body - 요청의 본문
 */
export async function createPostImageUploadToken(
    request: Request,
    body: unknown,
): Promise<PostImageUploadResponse> {
    return postRepository.createImageUploadToken(request, body);
}

/**
 * 파일의 첫 바이트로 이미지의 형식을 읽는다. 요청이 적어 보낸 형식을 믿지 않는다
 * @returns PNG · JPG · WebP 가 아니면 null
 */
export function toImageContentType(bytes: Uint8Array): string | null {
    const startsWith = (signature: number[], offset = 0) =>
        signature.every((byte, index) => bytes[offset + index] === byte);
    if (startsWith([0x89, 0x50, 0x4e, 0x47])) {
        return 'image/png';
    }
    if (startsWith([0xff, 0xd8, 0xff])) {
        return 'image/jpeg';
    }
    // RIFF....WEBP
    if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) {
        return 'image/webp';
    }
    return null;
}

/**
 * 등록 API 가 받은 이미지 1장을 검사하고 이미지 저장소에 올린다. 작성 스킬이 글을 보내기 전에 부른다.
 * 올린 주소를 본문의 img 에 적어 보내면 정제할 때 남는다.(docs/plan/admin/posts/README.md 「등록 API」)
 * @param bytes - 요청의 본문. 파일의 내용이다
 * @param fileName - 파일의 이름. 저장소의 경로를 만드는 데 쓴다
 */
export async function uploadPostImage(
    bytes: Uint8Array,
    fileName: string,
): Promise<PostImageUploadResult> {
    const contentType = toImageContentType(bytes);
    if (!contentType) {
        return { status: POST_SAVE_STATUS.INVALID, message: POST_API_ERROR.IMAGE_TYPE };
    }
    if (bytes.byteLength > POST_API_IMAGE_MAX_BYTES) {
        return { status: POST_SAVE_STATUS.INVALID, message: POST_API_ERROR.IMAGE_SIZE };
    }
    const src = await postRepository.uploadImage(
        toImagePathname(POST_IMAGE_FOLDER, fileName, contentType),
        Buffer.from(bytes),
        contentType,
    );
    return { status: POST_SAVE_STATUS.SAVED, src };
}

/**
 * 올려 두고 저장하지 않은 본문의 이미지 파일을 지운다. 저장된 글이 본문에 쓰는 파일은 지우지 않는다.
 * 그런 파일은 글을 고치거나 지울 때 함께 지운다
 * @param src - 지울 파일의 주소
 */
export async function discardPostImage(src: unknown): Promise<PostSaveStatus> {
    if (typeof src !== 'string' || !isStoredImageSrc(src)) {
        return POST_SAVE_STATUS.INVALID;
    }
    const list = await postRepository.getPostList();
    if (list.some((post) => toBodyImageList(post.body).includes(src))) {
        return POST_SAVE_STATUS.INVALID;
    }
    await postRepository.deleteImage(src);
    return POST_SAVE_STATUS.SAVED;
}
