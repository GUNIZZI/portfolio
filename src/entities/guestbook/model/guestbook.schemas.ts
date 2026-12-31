import { z } from 'zod';

import { DEFAULT_LOCALE } from '@/config/locale';

import { GUESTBOOK_LIMIT } from './guestbook.constants';
import { GUESTBOOK_MESSAGES, type GuestbookFieldError } from './guestbook.messages';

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

/**
 * 낙서 1건의 내용을 검증하는 스키마를 만든다. 폼과 서버가 같은 규칙으로 검증한다.
 * 오류 문구만 언어마다 다르다. 폼은 화면의 언어로 된 문구를 넘겨 만든다
 * @param fieldError - 항목이 규칙에 맞지 않을 때 낼 문구
 */
export function createGuestbookInputSchema(fieldError: GuestbookFieldError) {
    return z.object({
        name: CleanTextSchema.pipe(
            z
                .string()
                .min(1, { error: fieldError.nameRequired })
                .max(GUESTBOOK_LIMIT.NAME_MAX, { error: fieldError.nameMax }),
        ),
        message: CleanTextSchema.pipe(
            z
                .string()
                .min(1, { error: fieldError.messageRequired })
                .max(GUESTBOOK_LIMIT.MESSAGE_MAX, { error: fieldError.messageMax }),
        ),
    });
}

/** 한국어 문구를 내는 스키마. 서버는 통과했는지만 보고 문구를 쓰지 않는다 */
export const GuestbookInputSchema = createGuestbookInputSchema(
    GUESTBOOK_MESSAGES[DEFAULT_LOCALE].fieldError,
);

/** 폼이 서버 액션에 보내는 값. 낙서의 내용에 자동 입력을 가리는 값 2개가 붙는다 */
export const GuestbookSubmitSchema = GuestbookInputSchema.extend({
    /** 사람에게 보이지 않는 입력란의 값. 채워져 있으면 자동 입력이다 */
    website: z.string(),
    /** 페이지를 연 뒤 보내기까지 걸린 시간(ms) */
    elapsedMs: z.number(),
});

export type GuestbookInputType = z.infer<typeof GuestbookInputSchema>;
/** 폼이 쥐고 있는 값. 정리하기 전의 글이다 */
export type GuestbookFormType = z.input<typeof GuestbookInputSchema>;
export type GuestbookSubmitType = z.input<typeof GuestbookSubmitSchema>;
