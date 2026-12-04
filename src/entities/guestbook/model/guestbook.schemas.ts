import { z } from 'zod';

import { GUESTBOOK_FIELD_ERROR, GUESTBOOK_LIMIT } from './guestbook.constants';

/*
 * 규칙과 오류 문구를 함께 둔다. 폼은 따로 검사하지 않고 이 스키마가 낸 문구를 그린다.
 * (docs/architecture.md 4.3절)
 */

/**
 * 제어 문자와 보이지 않는 문자를 지우고 이어진 공백을 하나로 줄인다. 줄바꿈도 공백이 된다.
 * 글자 수는 이렇게 정리한 뒤에 센다.(docs/plan/guestbook/README.md 「검증」 1단계)
 */
export function cleanGuestbookText(value: string): string {
    return value
        .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

const CleanTextSchema = z.string().transform(cleanGuestbookText);

/** 낙서 1건의 내용. 폼과 서버가 같은 규칙으로 검증한다 */
export const GuestbookInputSchema = z.object({
    name: CleanTextSchema.pipe(
        z
            .string()
            .min(1, { error: GUESTBOOK_FIELD_ERROR.NAME_REQUIRED })
            .max(GUESTBOOK_LIMIT.NAME_MAX, { error: GUESTBOOK_FIELD_ERROR.NAME_MAX }),
    ),
    message: CleanTextSchema.pipe(
        z
            .string()
            .min(1, { error: GUESTBOOK_FIELD_ERROR.MESSAGE_REQUIRED })
            .max(GUESTBOOK_LIMIT.MESSAGE_MAX, { error: GUESTBOOK_FIELD_ERROR.MESSAGE_MAX }),
    ),
});

/** 폼이 서버 액션에 보내는 값. 낙서의 내용에 자동 입력을 가리는 값 2개가 붙는다 */
export const GuestbookSubmitSchema = GuestbookInputSchema.extend({
    /** 사람에게 보이지 않는 입력란의 값. 채워져 있으면 자동 입력이다 */
    website: z.string(),
    /** 페이지를 연 뒤 보내기까지 걸린 시간(ms) */
    elapsedMs: z.number(),
});

/** AI 검수의 답. 공개해도 되면 allow, 안 되면 reject, 가리지 못하면 unsure */
export const GuestbookVerdictSchema = z.object({
    verdict: z.enum(['allow', 'reject', 'unsure']),
});

export type GuestbookInputType = z.infer<typeof GuestbookInputSchema>;
/** 폼이 쥐고 있는 값. 정리하기 전의 글이다 */
export type GuestbookFormType = z.input<typeof GuestbookInputSchema>;
export type GuestbookSubmitType = z.input<typeof GuestbookSubmitSchema>;
export type GuestbookVerdictType = z.infer<typeof GuestbookVerdictSchema>['verdict'];
