import { cacheTag } from 'next/cache';

import {
    POST_API_ERROR,
    POST_CACHE_TAG,
    POST_FIELD_ERROR,
    POST_LIKE_COUNT_CACHE_TAG,
    toPostLikeCacheTag,
} from '../../model/post.constants';
import { POST_SAVE_STATUS, type PostResponse } from '../../model/post.types';
import type { PostRepository } from '../../repositories/post.repositories';
import {
    createPost,
    createPostFromForm,
    deletePost,
    discardPostImage,
    getFeaturedPostList,
    getPost,
    getPostAdminPage,
    getPostDraft,
    getPostEditor,
    getPostIdList,
    getPostLikeCount,
    getPostLikeCounts,
    getPostList,
    isPostApiToken,
    parsePostPage,
    parsePostStatusFilter,
    sanitizePostBody,
    setPostFeatured,
    setPostLike,
    setPostPublished,
    sortPostList,
    toImageContentType,
    toNextPostLikeCount,
    toPostDateText,
    updatePost,
    updatePostDraft,
    uploadPostImage,
} from '../post.services';

const repository = vi.hoisted(() => ({
    getPostList: vi.fn<PostRepository['getPostList']>(),
    getPost: vi.fn<PostRepository['getPost']>(),
    createPost: vi.fn<PostRepository['createPost']>(),
    updatePost: vi.fn<PostRepository['updatePost']>(),
    updatePostFlags: vi.fn<PostRepository['updatePostFlags']>(),
    deletePost: vi.fn<PostRepository['deletePost']>(),
    getLikeCount: vi.fn<PostRepository['getLikeCount']>(),
    getLikeCounts: vi.fn<PostRepository['getLikeCounts']>(),
    updateLikeCount: vi.fn<PostRepository['updateLikeCount']>(),
    createImageUploadToken: vi.fn<PostRepository['createImageUploadToken']>(),
    uploadImage: vi.fn<PostRepository['uploadImage']>(),
    deleteImage: vi.fn<PostRepository['deleteImage']>(),
}));
const env = vi.hoisted(() => ({ POST_API_TOKEN: undefined as string | undefined }));

vi.mock('../../repositories/post.repositories', () => ({ postRepository: repository }));
vi.mock('next/cache', () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock('@/shared/util/serverEnv', () => ({ getServerEnv: () => env }));

beforeEach(() => {
    vi.resetAllMocks();
    env.POST_API_TOKEN = undefined;
});

const SRC_A = 'https://abc.public.blob.vercel-storage.com/posts/a.webp';
const SRC_B = 'https://abc.public.blob.vercel-storage.com/posts/b.webp';
const IMG_A = `<img src="${SRC_A}" alt="가" width="10" height="10" />`;
const IMG_B = `<img src="${SRC_B}" alt="나" width="10" height="10" />`;

const BASE: PostResponse = {
    id: 'a',
    title: 'A',
    summary: 'A 요약',
    body: '<h2>문제</h2><p>본문</p>',
    source: 'portfolio',
    tags: ['Next.js'],
    published: true,
    featured: false,
    createdAt: '2026-12-01T01:00:00.000Z',
    updatedAt: '2026-12-01T01:00:00.000Z',
};
const OLD: PostResponse = {
    ...BASE,
    id: 'old',
    title: 'Old',
    createdAt: '2026-11-01T01:00:00.000Z',
};
const NEW: PostResponse = {
    ...BASE,
    id: 'new',
    title: 'New',
    createdAt: '2026-12-08T01:00:00.000Z',
};
const HIDDEN: PostResponse = {
    ...BASE,
    id: 'hidden',
    title: 'Hidden',
    published: false,
    createdAt: '2026-12-09T01:00:00.000Z',
};

const DRAFT = {
    title: ' 제목 ',
    summary: '요약',
    body: '<h2>문제</h2><p>본문</p>',
    source: 'Kozipsa',
    tags: ['React', 'React', ' Next.js '],
};

describe('toPostDateText', () => {
    it('한국 시각의 날짜를 점으로 구분해 적는다', () => {
        expect(toPostDateText('2026-12-07T16:00:00.000Z')).toBe('2026.12.08');
    });

    it('기록이 없으면 null 이다', () => {
        expect(toPostDateText(null)).toBeNull();
    });
});

describe('sortPostList', () => {
    it('등록한 시각이 늦은 것부터 놓고, 기록이 없는 글은 맨 뒤에 놓는다', () => {
        const noDate = { ...BASE, id: 'none', createdAt: null };
        const sorted = sortPostList([OLD, noDate, NEW, BASE]);
        expect(sorted.map((post) => post.id)).toEqual(['new', 'a', 'old', 'none']);
    });
});

describe('공개 화면의 조회', () => {
    beforeEach(() => {
        repository.getPostList.mockResolvedValue([OLD, HIDDEN, NEW, BASE]);
    });

    it('목록은 공개한 글만 최근 것부터 낸다', async () => {
        const list = await getPostList();
        expect(list.map((post) => post.id)).toEqual(['new', 'a', 'old']);
        expect(list[0]).toMatchObject({ href: '/blog/new', dateText: '2026.12.08' });
    });

    it('상세는 목록의 순서로 앞뒤 글을 붙인다', async () => {
        const post = await getPost('a');
        expect(post?.prev).toEqual({ title: 'New', href: '/blog/new' });
        expect(post?.next).toEqual({ title: 'Old', href: '/blog/old' });
        expect(post?.body).toBe(BASE.body);
    });

    it('첫 글에는 이전이, 마지막 글에는 다음이 없다', async () => {
        expect((await getPost('new'))?.prev).toBeNull();
        expect((await getPost('old'))?.next).toBeNull();
    });

    it('숨긴 글과 없는 글의 상세는 null 이다', async () => {
        expect(await getPost('hidden')).toBeNull();
        expect(await getPost('nope')).toBeNull();
    });

    it('미리 그릴 id 는 공개한 글만이다', async () => {
        expect(await getPostIdList()).toEqual(['new', 'a', 'old']);
    });
});

describe('관리 화면의 조회', () => {
    it('주소의 값이 3가지가 아니면 전체 탭이다', () => {
        expect(parsePostStatusFilter('public')).toBe('public');
        expect(parsePostStatusFilter('hidden')).toBe('hidden');
        expect(parsePostStatusFilter('held')).toBe('all');
        expect(parsePostStatusFilter(undefined)).toBe('all');
    });

    it('페이지 번호가 1 이상의 정수가 아니면 1 이다', () => {
        expect(parsePostPage('3')).toBe(3);
        expect(parsePostPage('0')).toBe(1);
        expect(parsePostPage('1.5')).toBe(1);
        expect(parsePostPage(undefined)).toBe(1);
    });

    it('고른 탭의 글과 탭마다의 건수를 낸다', async () => {
        repository.getPostList.mockResolvedValue([OLD, HIDDEN, NEW, BASE]);
        const page = await getPostAdminPage('hidden', 1);
        expect(page.rows.map((row) => row.id)).toEqual(['hidden']);
        expect(page.rows[0]).toMatchObject({
            isPublished: false,
            createdAtText: '2026.12.09 (10:00)',
        });
        expect(page.totalElements).toBe(1);
        expect(page.counts).toEqual({ hidden: 1, public: 3, all: 4 });
    });

    it('한 페이지에 20건씩 나눈다', async () => {
        const list = Array.from({ length: 23 }, (_, index) => ({
            ...BASE,
            id: `p${index}`,
            createdAt: new Date(Date.UTC(2026, 0, index + 1)).toISOString(),
        }));
        repository.getPostList.mockResolvedValue(list);
        expect((await getPostAdminPage('all', 1)).rows).toHaveLength(20);
        expect((await getPostAdminPage('all', 2)).rows.map((row) => row.id)).toEqual([
            'p2',
            'p1',
            'p0',
        ]);
    });

    it('수정 폼에는 숨긴 글도 낸다', async () => {
        repository.getPostList.mockResolvedValue([HIDDEN]);
        const editor = await getPostEditor('hidden');
        expect(editor?.content).toEqual({
            title: 'Hidden',
            summary: 'A 요약',
            body: BASE.body,
            source: 'portfolio',
            tags: ['Next.js'],
            published: false,
            featured: false,
        });
        expect(await getPostEditor('nope')).toBeNull();
    });
});

describe('sanitizePostBody', () => {
    it('에디터의 서식 태그와 코드 블록을 남긴다', () => {
        const body =
            '<h2>문제</h2><pre><code>const a = 1;</code></pre><p><a href="https://a.com">링크</a></p>';
        expect(sanitizePostBody(body)).toBe(body);
    });

    it('표의 열 폭은 % 로 적은 것만 남긴다', () => {
        expect(
            sanitizePostBody(
                '<table style="width: 500px"><colgroup><col style="width: 30.00%"><col style="width: 300px"></colgroup><tbody><tr><td colwidth="3000"><p>칸</p></td><td><p>칸</p></td></tr></tbody></table>',
            ),
        ).toBe(
            '<table><colgroup><col style="width:30.00%" /><col /></colgroup><tbody><tr><td><p>칸</p></td><td><p>칸</p></td></tr></tbody></table>',
        );
    });

    it('이미지 저장소의 이미지는 남긴다', () => {
        expect(sanitizePostBody(`<p>글</p>${IMG_A}`)).toBe(`<p>글</p>${IMG_A}`);
        expect(sanitizePostBody(IMG_A)).toBe(IMG_A);
    });

    it('스크립트 · 다른 곳의 이미지 · 이벤트 속성 · javascript 주소를 걷어 낸다', () => {
        const body =
            '<p onclick="x()">글</p><script>alert(1)</script><img src="https://a.com/a.png" /><a href="javascript:x()">링크</a>';
        expect(sanitizePostBody(body)).toBe('<p>글</p><a>링크</a>');
    });

    it('글자도 이미지도 남지 않으면 null 이다', () => {
        expect(sanitizePostBody('<p></p>')).toBeNull();
        expect(sanitizePostBody('<img src="https://a.com/a.png" />')).toBeNull();
    });
});

describe('isPostApiToken', () => {
    const TOKEN = 'a'.repeat(40);

    it('환경 변수와 같은 토큰만 받는다', () => {
        env.POST_API_TOKEN = TOKEN;
        expect(isPostApiToken(`Bearer ${TOKEN}`)).toBe(true);
        expect(isPostApiToken(`Bearer ${'b'.repeat(40)}`)).toBe(false);
        expect(isPostApiToken(`Bearer ${TOKEN}x`)).toBe(false);
        expect(isPostApiToken(TOKEN)).toBe(false);
        expect(isPostApiToken(null)).toBe(false);
    });

    it('환경 변수가 없으면 모든 요청을 거절한다', () => {
        expect(isPostApiToken('Bearer ')).toBe(false);
        expect(isPostApiToken('Bearer undefined')).toBe(false);
    });
});

describe('createPost', () => {
    it('앞뒤 공백을 떼고 겹친 태그를 줄여 등록하고 id 를 낸다', async () => {
        repository.createPost.mockResolvedValue('new-id');
        const result = await createPost({ ...DRAFT, published: true, featured: true });
        expect(result).toEqual({ status: POST_SAVE_STATUS.SAVED, id: 'new-id' });
        // 요청이 공개 여부와 홈 노출을 정할 수 없다. 저장소에는 넘기지 않는다
        expect(repository.createPost).toHaveBeenCalledWith(
            {
                title: '제목',
                summary: '요약',
                body: DRAFT.body,
                source: 'Kozipsa',
                tags: ['React', 'Next.js'],
            },
            { published: false, featured: false },
        );
    });

    it('태그가 없으면 빈 목록으로 등록한다', async () => {
        repository.createPost.mockResolvedValue('new-id');
        const { tags: _tags, ...rest } = DRAFT;
        await createPost(rest);
        expect(repository.createPost).toHaveBeenCalledWith(expect.objectContaining({ tags: [] }), {
            published: false,
            featured: false,
        });
    });

    it('본문을 정제해 등록한다', async () => {
        repository.createPost.mockResolvedValue('new-id');
        await createPost({ ...DRAFT, body: '<p>글</p><script>alert(1)</script>' });
        expect(repository.createPost).toHaveBeenCalledWith(
            expect.objectContaining({ body: '<p>글</p>' }),
            { published: false, featured: false },
        );
    });

    it('규칙에 맞지 않으면 등록하지 않고 첫 항목의 문구를 낸다', async () => {
        expect(await createPost({ ...DRAFT, title: ' ' })).toEqual({
            status: POST_SAVE_STATUS.INVALID,
            message: POST_FIELD_ERROR.TITLE,
        });
        expect(await createPost({ ...DRAFT, source: undefined })).toEqual({
            status: POST_SAVE_STATUS.INVALID,
            message: POST_FIELD_ERROR.SOURCE,
        });
        expect(await createPost({ ...DRAFT, body: '<p> </p>' })).toEqual({
            status: POST_SAVE_STATUS.INVALID,
            message: POST_FIELD_ERROR.BODY,
        });
        expect(await createPost({ ...DRAFT, body: '<script>alert(1)</script>' })).toEqual({
            status: POST_SAVE_STATUS.INVALID,
            message: POST_FIELD_ERROR.BODY,
        });
        expect(await createPost('글')).toMatchObject({ status: POST_SAVE_STATUS.INVALID });
        expect(repository.createPost).not.toHaveBeenCalled();
    });
});

describe('관리 화면에서 글 등록', () => {
    it('폼에서 고른 공개 여부와 홈 노출로 등록한다', async () => {
        repository.createPost.mockResolvedValue('new-id');
        expect(await createPostFromForm({ ...DRAFT, published: true, featured: true })).toBe(
            POST_SAVE_STATUS.SAVED,
        );
        expect(repository.createPost).toHaveBeenLastCalledWith(
            {
                title: '제목',
                summary: '요약',
                body: DRAFT.body,
                source: 'Kozipsa',
                tags: ['React', 'Next.js'],
            },
            { published: true, featured: true },
        );

        await createPostFromForm({ ...DRAFT, published: false, featured: false });
        expect(repository.createPost).toHaveBeenLastCalledWith(expect.anything(), {
            published: false,
            featured: false,
        });
    });

    it('숨긴 글은 홈 노출을 켜도 끄고 등록한다', async () => {
        repository.createPost.mockResolvedValue('new-id');
        await createPostFromForm({ ...DRAFT, published: false, featured: true });
        expect(repository.createPost).toHaveBeenLastCalledWith(expect.anything(), {
            published: false,
            featured: false,
        });
    });

    it('본문을 정제해 등록한다', async () => {
        repository.createPost.mockResolvedValue('new-id');
        await createPostFromForm({
            ...DRAFT,
            published: false,
            featured: false,
            body: '<p>글</p><script>alert(1)</script>',
        });
        expect(repository.createPost).toHaveBeenCalledWith(
            expect.objectContaining({ body: '<p>글</p>' }),
            { published: false, featured: false },
        );
    });

    it('규칙에 맞지 않으면 등록하지 않는다', async () => {
        const FLAGS = { published: false, featured: false };
        // 공개 여부와 홈 노출이 없다
        expect(await createPostFromForm(DRAFT)).toBe(POST_SAVE_STATUS.INVALID);
        expect(await createPostFromForm({ ...DRAFT, published: false })).toBe(
            POST_SAVE_STATUS.INVALID,
        );
        expect(await createPostFromForm({ ...DRAFT, ...FLAGS, title: ' ' })).toBe(
            POST_SAVE_STATUS.INVALID,
        );
        expect(await createPostFromForm({ ...DRAFT, ...FLAGS, body: '<script>x()</script>' })).toBe(
            POST_SAVE_STATUS.INVALID,
        );
        expect(repository.createPost).not.toHaveBeenCalled();
    });
});

describe('글 바꾸기', () => {
    const CONTENT = { ...DRAFT, published: true, featured: true };

    it('검증하고 정제한 내용으로 고친다', async () => {
        repository.getPost.mockResolvedValue(BASE);
        repository.updatePost.mockResolvedValue(true);
        expect(await updatePost('a', CONTENT)).toBe(POST_SAVE_STATUS.SAVED);
        expect(repository.updatePost).toHaveBeenCalledWith('a', {
            title: '제목',
            summary: '요약',
            body: DRAFT.body,
            source: 'Kozipsa',
            tags: ['React', 'Next.js'],
            published: true,
            featured: true,
        });
    });

    it('숨긴 글은 홈 노출을 끄고 고친다', async () => {
        repository.getPost.mockResolvedValue(BASE);
        repository.updatePost.mockResolvedValue(true);
        await updatePost('a', { ...CONTENT, published: false });
        expect(repository.updatePost).toHaveBeenCalledWith(
            'a',
            expect.objectContaining({ published: false, featured: false }),
        );
    });

    it('규칙에 맞지 않으면 고치지 않는다', async () => {
        expect(await updatePost('a', DRAFT)).toBe(POST_SAVE_STATUS.INVALID);
        expect(await updatePost('a', { ...CONTENT, summary: '' })).toBe(POST_SAVE_STATUS.INVALID);
        expect(repository.updatePost).not.toHaveBeenCalled();
    });

    it('본문에서 뺀 이미지는 이미지 저장소에서 지운다', async () => {
        repository.getPost.mockResolvedValue({ ...BASE, body: `<p>글</p>${IMG_A}${IMG_B}` });
        repository.updatePost.mockResolvedValue(true);
        expect(await updatePost('a', { ...CONTENT, body: `<p>글</p>${IMG_A}` })).toBe(
            POST_SAVE_STATUS.SAVED,
        );
        expect(repository.deleteImage).toHaveBeenCalledTimes(1);
        expect(repository.deleteImage).toHaveBeenCalledWith(SRC_B);
    });

    it('이미지를 지우지 못해도 저장한 것으로 본다', async () => {
        repository.getPost.mockResolvedValue({ ...BASE, body: `<p>글</p>${IMG_A}` });
        repository.updatePost.mockResolvedValue(true);
        repository.deleteImage.mockRejectedValue(new Error('저장소 오류'));
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        expect(await updatePost('a', CONTENT)).toBe(POST_SAVE_STATUS.SAVED);
    });

    it('글이 없으면 NOT_FOUND 다', async () => {
        repository.getPost.mockResolvedValue(null);
        repository.updatePost.mockResolvedValue(false);
        repository.updatePostFlags.mockResolvedValue(false);
        repository.deletePost.mockResolvedValue(false);
        expect(await updatePost('nope', CONTENT)).toBe(POST_SAVE_STATUS.NOT_FOUND);
        expect(await setPostPublished('nope', true)).toBe(POST_SAVE_STATUS.NOT_FOUND);
        expect(await setPostFeatured('nope', true)).toBe(POST_SAVE_STATUS.NOT_FOUND);
        expect(await deletePost('nope')).toBe(POST_SAVE_STATUS.NOT_FOUND);
    });

    it('공개 여부를 바꾸고, 지운다. 지운 글의 이미지도 지운다', async () => {
        repository.getPost.mockResolvedValue({ ...BASE, body: `<p>글</p>${IMG_A}${IMG_B}` });
        repository.updatePostFlags.mockResolvedValue(true);
        repository.deletePost.mockResolvedValue(true);
        expect(await setPostPublished('a', false)).toBe(POST_SAVE_STATUS.SAVED);
        expect(repository.updatePostFlags).toHaveBeenCalledWith('a', {
            published: false,
            featured: false,
        });
        expect(await deletePost('a')).toBe(POST_SAVE_STATUS.SAVED);
        expect(repository.deleteImage).toHaveBeenCalledWith(SRC_A);
        expect(repository.deleteImage).toHaveBeenCalledWith(SRC_B);
    });
});

describe('홈 노출', () => {
    const FEATURED: PostResponse = { ...BASE, id: 'f', title: 'F', featured: true };

    it('홈에는 공개하고 홈 노출을 켠 글만 최근 것부터 낸다', async () => {
        const OLD_FEATURED = { ...OLD, featured: true };
        const HIDDEN_FEATURED = { ...HIDDEN, featured: true };
        repository.getPostList.mockResolvedValue([OLD_FEATURED, HIDDEN_FEATURED, NEW, FEATURED]);
        const list = await getFeaturedPostList();
        expect(list.map((post) => post.id)).toEqual(['f', 'old']);
    });

    it('관리 목록에 홈 노출과 그 건수를 낸다. 숨긴 글은 세지 않는다', async () => {
        repository.getPostList.mockResolvedValue([FEATURED, { ...HIDDEN, featured: true }, NEW]);
        const page = await getPostAdminPage('all', 1);
        expect(page.rows.map((row) => [row.id, row.isFeatured])).toEqual([
            ['hidden', false],
            ['new', false],
            ['f', true],
        ]);
        expect(page.featuredCount).toBe(1);
    });

    it('공개로 바꾸면 홈 노출은 그대로 두고, 숨기면 함께 끈다', async () => {
        repository.updatePostFlags.mockResolvedValue(true);
        await setPostPublished('a', true);
        expect(repository.updatePostFlags).toHaveBeenLastCalledWith('a', { published: true });
        await setPostPublished('a', false);
        expect(repository.updatePostFlags).toHaveBeenLastCalledWith('a', {
            published: false,
            featured: false,
        });
    });

    it('공개한 글만 홈 노출을 켠다', async () => {
        repository.updatePostFlags.mockResolvedValue(true);
        repository.getPost.mockResolvedValue(BASE);
        expect(await setPostFeatured('a', true)).toBe(POST_SAVE_STATUS.SAVED);
        expect(repository.updatePostFlags).toHaveBeenCalledWith('a', { featured: true });

        repository.getPost.mockResolvedValue(HIDDEN);
        expect(await setPostFeatured('hidden', true)).toBe(POST_SAVE_STATUS.INVALID);
        expect(await setPostFeatured('hidden', false)).toBe(POST_SAVE_STATUS.SAVED);
    });
});

describe('조회 · 수정 API', () => {
    it('숨긴 글도 5개 항목과 id · 공개 여부를 낸다', async () => {
        repository.getPost.mockResolvedValue(HIDDEN);
        expect(await getPostDraft('hidden')).toEqual({
            id: 'hidden',
            title: 'Hidden',
            summary: 'A 요약',
            source: 'portfolio',
            tags: ['Next.js'],
            body: BASE.body,
            published: false,
        });
        expect(repository.getPost).toHaveBeenCalledWith('hidden');
    });

    it('없는 글의 조회는 null 이다', async () => {
        repository.getPost.mockResolvedValue(null);
        expect(await getPostDraft('nope')).toBeNull();
    });

    it('검증하고 정제한 5개 항목으로 고친다. 공개 여부는 저장소에 넘기지 않는다', async () => {
        repository.getPost.mockResolvedValue(HIDDEN);
        repository.updatePost.mockResolvedValue(true);
        const result = await updatePostDraft('hidden', {
            ...DRAFT,
            body: '<p>글</p><script>alert(1)</script>',
            published: true,
        });
        expect(result).toEqual({ status: POST_SAVE_STATUS.SAVED });
        expect(repository.updatePost).toHaveBeenCalledWith('hidden', {
            title: '제목',
            summary: '요약',
            body: '<p>글</p>',
            source: 'Kozipsa',
            tags: ['React', 'Next.js'],
        });
    });

    it('공개한 글도 고친다', async () => {
        repository.getPost.mockResolvedValue(BASE);
        repository.updatePost.mockResolvedValue(true);
        expect(await updatePostDraft('a', DRAFT)).toEqual({ status: POST_SAVE_STATUS.SAVED });
        expect(repository.updatePost).toHaveBeenCalledTimes(1);
    });

    it('규칙에 맞지 않으면 고치지 않고 첫 항목의 문구를 낸다', async () => {
        expect(await updatePostDraft('a', { ...DRAFT, title: ' ' })).toEqual({
            status: POST_SAVE_STATUS.INVALID,
            message: POST_FIELD_ERROR.TITLE,
        });
        expect(await updatePostDraft('a', { ...DRAFT, body: '<script>x()</script>' })).toEqual({
            status: POST_SAVE_STATUS.INVALID,
            message: POST_FIELD_ERROR.BODY,
        });
        expect(repository.getPost).not.toHaveBeenCalled();
        expect(repository.updatePost).not.toHaveBeenCalled();
    });

    it('글이 없으면 NOT_FOUND 다. 읽은 뒤에 지워진 글도 같다', async () => {
        repository.getPost.mockResolvedValue(null);
        expect(await updatePostDraft('nope', DRAFT)).toEqual({
            status: POST_SAVE_STATUS.NOT_FOUND,
        });
        expect(repository.updatePost).not.toHaveBeenCalled();

        repository.getPost.mockResolvedValue(HIDDEN);
        repository.updatePost.mockResolvedValue(false);
        expect(await updatePostDraft('hidden', DRAFT)).toEqual({
            status: POST_SAVE_STATUS.NOT_FOUND,
        });
        expect(repository.deleteImage).not.toHaveBeenCalled();
    });

    it('본문에서 뺀 이미지는 이미지 저장소에서 지운다', async () => {
        repository.getPost.mockResolvedValue({ ...HIDDEN, body: `<p>글</p>${IMG_A}${IMG_B}` });
        repository.updatePost.mockResolvedValue(true);
        await updatePostDraft('hidden', { ...DRAFT, body: `<p>글</p>${IMG_A}` });
        expect(repository.deleteImage).toHaveBeenCalledTimes(1);
        expect(repository.deleteImage).toHaveBeenCalledWith(SRC_B);
    });
});

describe('좋아요', () => {
    /** 저장소가 지금의 수를 넘겨 바꿀 수를 받고, 그 수를 돌려주는 것을 흉내 낸다 */
    function mockStoredCount(count: number) {
        repository.updateLikeCount.mockImplementation((_id, decide) =>
            Promise.resolve(decide(count)),
        );
    }

    it('글 1건의 수를 저장소에서 읽는다', async () => {
        repository.getLikeCount.mockResolvedValue(12);
        expect(await getPostLikeCount('a')).toBe(12);
        expect(repository.getLikeCount).toHaveBeenCalledWith('a');
    });

    it('글마다의 태그로 캐시한다', async () => {
        repository.getLikeCount.mockResolvedValue(0);
        await getPostLikeCount('a');
        expect(cacheTag).toHaveBeenCalledWith('postLikes:a');
        expect(toPostLikeCacheTag('b')).toBe('postLikes:b');
    });

    it('글 전체의 수를 한 번에 읽는다. 수의 문서가 없는 글은 싣지 않는다', async () => {
        repository.getLikeCounts.mockResolvedValue({ a: 12, old: 0 });
        expect(await getPostLikeCounts()).toEqual({ a: 12, old: 0 });
        expect(repository.getLikeCounts).toHaveBeenCalledTimes(1);
        expect(repository.getLikeCount).not.toHaveBeenCalled();
    });

    it('글 전체의 수는 글마다의 태그와 다른 태그 하나로 캐시한다', async () => {
        repository.getLikeCounts.mockResolvedValue({});
        await getPostLikeCounts();
        expect(cacheTag).toHaveBeenCalledTimes(1);
        expect(cacheTag).toHaveBeenCalledWith(POST_LIKE_COUNT_CACHE_TAG);
        expect(POST_LIKE_COUNT_CACHE_TAG).toBe('postLikes');
        expect(POST_LIKE_COUNT_CACHE_TAG).not.toBe(POST_CACHE_TAG);
    });

    it('글 전체의 수를 읽지 못하면 그대로 던진다', async () => {
        repository.getLikeCounts.mockRejectedValue(new Error('저장소 오류'));
        await expect(getPostLikeCounts()).rejects.toThrow('저장소 오류');
    });

    it('누르면 1 올리고 취소하면 1 내린다. 0 아래로 내려가지 않는다', () => {
        expect(toNextPostLikeCount(0, true)).toBe(1);
        expect(toNextPostLikeCount(12, true)).toBe(13);
        expect(toNextPostLikeCount(12, false)).toBe(11);
        expect(toNextPostLikeCount(0, false)).toBe(0);
    });

    it('바뀐 뒤의 수를 돌려준다', async () => {
        mockStoredCount(3);
        expect(await setPostLike('a', true)).toEqual({ status: POST_SAVE_STATUS.SAVED, count: 4 });
        expect(await setPostLike('a', false)).toEqual({ status: POST_SAVE_STATUS.SAVED, count: 2 });
        expect(repository.updateLikeCount).toHaveBeenCalledWith('a', expect.any(Function));
    });

    it('수가 0 인 글을 취소해도 0 이다', async () => {
        mockStoredCount(0);
        expect(await setPostLike('a', false)).toEqual({ status: POST_SAVE_STATUS.SAVED, count: 0 });
    });

    it('없는 글과 숨긴 글은 NOT_FOUND 다', async () => {
        repository.updateLikeCount.mockResolvedValue(null);
        expect(await setPostLike('hidden', true)).toEqual({ status: POST_SAVE_STATUS.NOT_FOUND });
    });

    it('id 나 값이 모양에 맞지 않으면 저장소를 부르지 않는다', async () => {
        const INVALID = { status: POST_SAVE_STATUS.INVALID };
        expect(await setPostLike('a/b', true)).toEqual(INVALID);
        expect(await setPostLike('', true)).toEqual(INVALID);
        expect(await setPostLike('a'.repeat(65), true)).toEqual(INVALID);
        expect(await setPostLike(undefined, true)).toEqual(INVALID);
        expect(await setPostLike('a', 'true')).toEqual(INVALID);
        expect(await setPostLike('a', 1)).toEqual(INVALID);
        expect(repository.updateLikeCount).not.toHaveBeenCalled();
    });

    it('저장소가 던지면 그대로 던진다. 서버 액션이 FAILED 로 바꾼다', async () => {
        repository.updateLikeCount.mockRejectedValue(new Error('저장소 오류'));
        await expect(setPostLike('a', true)).rejects.toThrow('저장소 오류');
    });
});

describe('등록 API 로 이미지 올리기', () => {
    const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

    it('첫 바이트로 형식을 읽는다', () => {
        expect(toImageContentType(PNG)).toBe('image/png');
        expect(toImageContentType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
        expect(toImageContentType(new TextEncoder().encode('RIFF0000WEBPVP8 '))).toBe('image/webp');
        expect(toImageContentType(new TextEncoder().encode('<svg></svg>'))).toBeNull();
        expect(toImageContentType(new Uint8Array())).toBeNull();
    });

    it('검사한 파일을 글의 폴더에 올리고 주소를 낸다', async () => {
        repository.uploadImage.mockResolvedValue(SRC_A);
        expect(await uploadPostImage(PNG, '화면 1.jpg')).toEqual({
            status: POST_SAVE_STATUS.SAVED,
            src: SRC_A,
        });
        expect(repository.uploadImage).toHaveBeenCalledWith(
            'posts/-1.png',
            expect.any(Buffer),
            'image/png',
        );
    });

    it('이미지가 아니거나 4MB 를 넘으면 올리지 않는다', async () => {
        expect(await uploadPostImage(new TextEncoder().encode('글'), 'a.png')).toEqual({
            status: POST_SAVE_STATUS.INVALID,
            message: POST_API_ERROR.IMAGE_TYPE,
        });
        const big = new Uint8Array(4 * 1024 * 1024 + 1);
        big.set(PNG);
        expect(await uploadPostImage(big, 'a.png')).toEqual({
            status: POST_SAVE_STATUS.INVALID,
            message: POST_API_ERROR.IMAGE_SIZE,
        });
        expect(repository.uploadImage).not.toHaveBeenCalled();
    });
});

describe('discardPostImage', () => {
    it('저장하지 않은 본문의 이미지 파일을 지운다', async () => {
        repository.getPostList.mockResolvedValue([{ ...BASE, body: `<p>글</p>${IMG_B}` }]);
        expect(await discardPostImage(SRC_A)).toBe(POST_SAVE_STATUS.SAVED);
        expect(repository.deleteImage).toHaveBeenCalledWith(SRC_A);
    });

    it('저장된 글이 본문에 쓰는 파일과 이미지 저장소의 주소가 아닌 것은 지우지 않는다', async () => {
        repository.getPostList.mockResolvedValue([{ ...BASE, body: `<p>글</p>${IMG_A}` }]);
        expect(await discardPostImage(SRC_A)).toBe(POST_SAVE_STATUS.INVALID);
        expect(await discardPostImage('https://example.com/a.png')).toBe(POST_SAVE_STATUS.INVALID);
        expect(await discardPostImage(undefined)).toBe(POST_SAVE_STATUS.INVALID);
        expect(repository.deleteImage).not.toHaveBeenCalled();
    });
});
