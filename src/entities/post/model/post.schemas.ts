import { z } from 'zod';

import { POST_FIELD_ERROR } from './post.constants';

/*
 * 규칙과 오류 문구를 함께 둔다. 폼은 따로 검사하지 않고 이 스키마가 낸 문구를 그린다.
 * (docs/architecture.md 4.3절)
 */

/** 태그를 뗀 본문에 글자가 있는가. 빈 에디터는 빈 문단 하나를 낸다 */
function hasText(body: string): boolean {
    return body.replace(/<[^>]*>/g, '').trim() !== '';
}

/**
 * 등록 API 가 받는 글 1건. 작성 스킬이 보낸다. 공개 여부는 받지 않는다.
 * (docs/plan/admin/posts/README.md 「등록 API」)
 */
export const PostDraftSchema = z.object({
    title: z
        .string({ error: POST_FIELD_ERROR.TITLE })
        .trim()
        .min(1, { error: POST_FIELD_ERROR.TITLE }),
    summary: z
        .string({ error: POST_FIELD_ERROR.SUMMARY })
        .trim()
        .min(1, { error: POST_FIELD_ERROR.SUMMARY }),
    /** 본문 HTML. 서버가 저장하기 전에 정제한다 */
    body: z
        .string({ error: POST_FIELD_ERROR.BODY })
        .refine(hasText, { error: POST_FIELD_ERROR.BODY }),
    /** 출처. 이슈가 나온 프로젝트의 이름 */
    source: z
        .string({ error: POST_FIELD_ERROR.SOURCE })
        .trim()
        .min(1, { error: POST_FIELD_ERROR.SOURCE }),
    /** 태그. 같은 태그는 1번만 둔다. 적은 순서를 지킨다 */
    tags: z
        .array(z.string().trim().min(1))
        .default([])
        .transform((tags) => [...new Set(tags)]),
});

/** 관리 화면의 수정 폼이 저장하는 내용. 등록 API 가 받는 내용에 공개 여부와 홈 노출이 붙는다 */
export const PostContentSchema = PostDraftSchema.extend({
    /** 공개 화면에 보이는가 */
    published: z.boolean(),
    /** 홈의 기술 글에도 보이는가. 공개일 때만 켤 수 있다 */
    featured: z.boolean(),
});

/** 저장소의 글 1건. 태그는 문서에 없어도 빈 목록으로, 홈 노출은 없으면 꺼진 것으로 읽는다 */
export const PostSchema = z.object({
    title: z.string().min(1),
    summary: z.string().min(1),
    body: z.string().min(1),
    source: z.string().min(1),
    tags: z.array(z.string().min(1)).default([]),
    published: z.boolean(),
    // 홈 노출을 만들기 전에 등록한 글에는 이 값이 없다(docs/plan/admin/posts/README.md 「데이터」)
    featured: z.boolean().default(false),
});

/**
 * 좋아요 액션이 받는 글의 id. 저장소가 발급한 문서 id 의 모양만 받는다.
 * 댓글의 대상 id 와 같은 규칙이다.(src/entities/comment/model/comment.schemas.ts 의 CommentTargetSchema)
 */
export const PostIdSchema = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);

/** 저장소의 좋아요 수 1건. 문서나 값이 없거나 0 이상의 정수가 아니면 0 으로 읽는다 */
export const PostLikeSchema = z.object({
    count: z.number().int().min(0).catch(0),
});

export type PostDraftType = z.infer<typeof PostDraftSchema>;
export type PostContentType = z.infer<typeof PostContentSchema>;
export type PostType = z.infer<typeof PostSchema>;
/** 공개 여부와 홈 노출. 목록의 스위치가 바꾼다 */
export type PostFlagsType = Pick<PostContentType, 'published' | 'featured'>;
