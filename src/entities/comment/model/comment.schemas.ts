import { z } from 'zod';

import { DEFAULT_LOCALE } from '@/config/locale';

import { COMMENT_LIMIT, COMMENT_TARGET } from './comment.constants';
import { COMMENT_MESSAGES, type CommentFieldError } from './comment.messages';

/*
 * 규칙과 오류 문구를 함께 둔다. 폼은 따로 검사하지 않고 이 스키마가 낸 문구를 그린다.
 * (docs/architecture.md 4.3절)
 */

/** 제어 문자와 보이지 않는 문자를 지우고 이어진 공백을 하나로 줄인다. 이름에 쓴다. 줄바꿈도 공백이 된다 */
export function cleanCommentName(value: string): string {
    return value
        .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

/**
 * 댓글의 글을 정리한다. 줄바꿈은 남긴다.(docs/plan/comment/README.md 「입력」)
 * 제어 문자와 보이지 않는 문자를 지우고, 줄마다 이어진 공백을 하나로 줄이고, 이어진 빈 줄을 1개로 줄인다.
 * 글자 수는 이렇게 정리한 뒤에 센다
 */
export function cleanCommentMessage(value: string): string {
    return value
        .replace(/\r\n?|[\p{Zl}\p{Zp}]/gu, '\n')
        .replace(/[^\S\n]|[\p{Cc}\p{Cf}]/gu, (char) => (char === '\n' ? char : ' '))
        .split('\n')
        .map((line) => line.replace(/ +/g, ' ').trim())
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

/**
 * 댓글 1건의 내용을 검증하는 스키마를 만든다. 폼과 서버가 같은 규칙으로 검증한다.
 * 오류 문구만 언어마다 다르다. 폼은 화면의 언어로 된 문구를 넘겨 만든다
 * @param fieldError - 항목이 규칙에 맞지 않을 때 낼 문구
 */
export function createCommentInputSchema(fieldError: CommentFieldError) {
    return z.object({
        name: z
            .string()
            .transform(cleanCommentName)
            .pipe(
                z
                    .string()
                    .min(1, { error: fieldError.nameRequired })
                    .max(COMMENT_LIMIT.NAME_MAX, { error: fieldError.nameMax }),
            ),
        /** 댓글을 지울 때 쓴다. 정리하지 않고 적은 그대로 견준다 */
        password: z
            .string()
            .min(COMMENT_LIMIT.PASSWORD_MIN, { error: fieldError.passwordMin })
            .max(COMMENT_LIMIT.PASSWORD_MAX, { error: fieldError.passwordMax }),
        message: z
            .string()
            .transform(cleanCommentMessage)
            .pipe(
                z
                    .string()
                    .min(1, { error: fieldError.messageRequired })
                    .max(COMMENT_LIMIT.MESSAGE_MAX, { error: fieldError.messageMax }),
            ),
    });
}

/** 한국어 문구를 내는 스키마. 서버는 통과했는지만 보고 문구를 쓰지 않는다 */
export const CommentInputSchema = createCommentInputSchema(
    COMMENT_MESSAGES[DEFAULT_LOCALE].fieldError,
);

/** 댓글이 달리는 곳. 대상의 id 는 저장소가 발급한 문서 id 의 모양만 받는다 */
export const CommentTargetSchema = z.object({
    targetType: z.enum([COMMENT_TARGET.POST, COMMENT_TARGET.PROJECT]),
    targetId: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
});

/** 폼이 서버 액션에 보내는 값. 댓글의 내용에 달리는 곳과 자동 입력을 가리는 값 2개가 붙는다 */
export const CommentSubmitSchema = CommentInputSchema.extend({
    ...CommentTargetSchema.shape,
    /** 답글을 다는 댓글의 id. 맨 위의 댓글이면 null */
    parentId: z.string().min(1).max(64).nullable(),
    /** 사람에게 보이지 않는 입력란의 값. 채워져 있으면 자동 입력이다 */
    website: z.string(),
    /** 페이지를 연 뒤 보내기까지 걸린 시간(ms) */
    elapsedMs: z.number(),
});

/** 관리자가 다는 답글. 이름과 비밀번호를 받지 않는다 */
export const CommentAdminReplySchema = z.object({
    parentId: z.string().min(1).max(64),
    message: CommentInputSchema.shape.message,
});

export type CommentInputType = z.infer<typeof CommentInputSchema>;
/** 폼이 쥐고 있는 값. 정리하기 전의 글이다 */
export type CommentFormType = z.input<typeof CommentInputSchema>;
export type CommentTargetType = z.infer<typeof CommentTargetSchema>;
export type CommentSubmitType = z.input<typeof CommentSubmitSchema>;
/** 관리자의 답글 폼이 쥐고 있는 값 */
export type CommentAdminReplyFormType = Pick<CommentFormType, 'message'>;
