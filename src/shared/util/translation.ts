import { z } from 'zod';

import { CONTENT_LANG, DEFAULT_LOCALE, type Locale, LOCALES } from '@/config/locale';

/*
 * 관리자가 저장한 글을 다른 언어로 옮겨 저장하는 일의 규칙. 소개와 제작 과정이 함께 쓴다.
 * AI 를 부르는 일은 aiTranslate.ts 가, 저장소에 쓰는 일은 translationStore.ts 가 한다.
 * (2026-12-31 사용자 결정, docs/architecture.md 3.4절)
 */

/** 번역해 두는 언어. 원문의 언어를 뺀 나머지다 */
export type TranslationLocale = Exclude<Locale, typeof DEFAULT_LOCALE>;
export const TRANSLATION_LOCALES = LOCALES.filter(
    (locale): locale is TranslationLocale => locale !== DEFAULT_LOCALE,
);

export const TRANSLATION_STATUS = {
    /** 번역하고 있다. 원문을 저장하면 모든 언어가 이 상태가 된다 */
    PENDING: 'PENDING',
    DONE: 'DONE',
    /** 검사에 걸렸거나 AI 가 답하지 않았다. 번역은 저장하지 않는다 */
    FAILED: 'FAILED',
} as const;
export type TranslationStatus = (typeof TRANSLATION_STATUS)[keyof typeof TRANSLATION_STATUS];

/** 저장소에 두는 한 언어의 번역 */
export interface TranslationEntryData<Content> {
    status: TranslationStatus;
    /** 번역한 내용. 모양은 원문과 같다. 끝나지 않았거나 실패했으면 null */
    content: Content | null;
    /** 실패한 이유. 관리 화면에만 보인다. 실패가 아니면 null */
    reason: string | null;
    /** 어느 시각에 저장한 원문으로 만들었는가(ISO 8601). 번역하는 중이면 null */
    sourceUpdatedAt: string | null;
}

/** 섹션 1건이 갖는 번역. 한 번도 번역하지 않은 언어는 없다 */
export type TranslationsData<Content> = Partial<
    Record<TranslationLocale, TranslationEntryData<Content>>
>;

/** 번역을 마친 결과. 저장소에 쓰기 전의 값이다 */
export type TranslationResultData<Content> =
    | { status: typeof TRANSLATION_STATUS.DONE; content: Content; reason: null }
    | { status: typeof TRANSLATION_STATUS.FAILED; content: null; reason: string };

/** 화면이 그릴 내용과 그 내용의 언어. 번역이 없으면 원문과 원문의 언어다 */
export interface LocalizedContentData<Content> {
    content: Content;
    /** 내용을 그리는 요소의 lang 에 적는다 */
    lang: Locale;
}

/** 관리 화면이 그리는 한 언어의 번역 상태. NONE 은 번역한 적이 없다는 뜻이다 */
export interface TranslationStateData {
    locale: TranslationLocale;
    status: TranslationStatus | 'NONE';
    /** 실패한 이유. 실패가 아니면 null */
    reason: string | null;
    /** 번역한 글. 원문의 번역하는 항목 순서 그대로다. 번역을 마치지 않았으면 비어 있다 */
    texts: string[];
}

/** 실패한 이유로 적는 문구. 어느 검사에서 걸렸는지 알린다 */
export const TRANSLATION_FAIL_REASON = {
    NO_KEY: 'API 키가 없어 번역하지 못했습니다.',
    NO_ANSWER: 'AI 가 제때 답하지 않았습니다.',
    TIMEOUT: '번역이 제한 시간 안에 끝나지 않았습니다.',
    UNREADABLE: 'AI 의 답을 읽지 못했습니다.',
    NO_SOURCE: '저장한 적이 없는 섹션입니다. 먼저 저장해 주세요.',
    COUNT: '모양 검사: 번역한 글의 개수가 원문과 다릅니다.',
    EMPTY: '모양 검사: 비어 있는 번역이 있습니다.',
    SCHEMA: '모양 검사: 번역이 입력 규칙에 맞지 않습니다.',
    NUMBER: '값 검사: 번역의 숫자가 원문과 다릅니다.',
    LANGUAGE: '언어 검사: 다른 언어의 글자가 섞였습니다.',
    REVIEW: 'AI 검토',
} as const;

/** 저장하는 이유의 글자 수. AI 가 길게 적어도 여기서 자른다 */
const REASON_MAX = 200;

/** AI 에 보내는 글 1건. 어느 항목의 글인지 함께 알려 문맥을 준다 */
export interface TranslationTextData {
    /** 항목의 경로. items.title 처럼 적는다 */
    field: string;
    text: string;
}

/** 번역 1번에 넘기는 값 */
export interface TranslationRequestData {
    locale: TranslationLocale;
    /** 이 글이 화면의 어디에 보이는지 적은 설명. entity 가 정한다 */
    context: string;
    texts: TranslationTextData[];
    /** 앞선 번역과 그 번역이 걸린 지적. 다시 번역할 때만 준다 */
    retry: { translated: string[]; issues: string[] } | null;
}

/** 검토 1번에 넘기는 값 */
export interface TranslationReviewRequestData {
    locale: TranslationLocale;
    context: string;
    texts: TranslationTextData[];
    translated: string[];
}

/** 번역과 검토를 하는 쪽. 실제로는 AI 이고 테스트에서는 가짜를 넣는다 */
export interface TranslationAi {
    /** 글을 받은 순서대로 번역해 낸다 */
    translate(request: TranslationRequestData): Promise<string[]>;
    /** 번역을 원문과 대조한다. 누락 · 덧붙임 · 오역이 있으면 지적을 낸다 */
    review(request: TranslationReviewRequestData): Promise<{ pass: boolean; issues: string[] }>;
}

/** 항목 하나를 따라가며 글마다 fn 의 결과로 바꾼 새 값을 낸다. 목록은 항목마다 들어가고, 빈 글은 건너뛴다 */
function mapTexts(
    node: unknown,
    segments: readonly string[],
    fn: (text: string) => string,
): unknown {
    if (Array.isArray(node)) {
        return node.map((item) => mapTexts(item, segments, fn));
    }
    const [head, ...rest] = segments;
    if (head === undefined) {
        return typeof node === 'string' && node.trim() ? fn(node) : node;
    }
    if (node === null || typeof node !== 'object') {
        return node;
    }
    const record = node as Record<string, unknown>;
    return head in record ? { ...record, [head]: mapTexts(record[head], rest, fn) } : node;
}

const HANGUL = /[\u3131-\u318E\uAC00-\uD7A3]/;

/** 경로 끝에 붙이는 표시. 그 항목에서는 한글이 있는 글만 번역한다 */
const KOREAN_ONLY_MARK = ':ko';

/**
 * 한글이 있는 글만 번역하는 경로로 만든다. 한글이 없는 글은 AI 에 보내지 않아 원문 그대로 남는다.
 * 제품 이름과 한국어 낱말이 한 목록에 섞인 항목에 쓴다.(2027-01-01 사용자 결정, src/entities/about/model/about.constants.ts)
 */
export function koreanOnly(path: string): string {
    return `${path}${KOREAN_ONLY_MARK}`;
}

interface TranslationPath {
    /** 표시를 뗀 경로. AI 에 알리는 항목 이름이다 */
    field: string;
    segments: string[];
    /** 원문의 글을 번역하는가 */
    accepts: (sourceText: string) => boolean;
}

function parsePath(path: string): TranslationPath {
    const isKoreanOnly = path.endsWith(KOREAN_ONLY_MARK);
    const field = isKoreanOnly ? path.slice(0, -KOREAN_ONLY_MARK.length) : path;
    return {
        field,
        segments: field.split('.'),
        accepts: (sourceText) => !isKoreanOnly || HANGUL.test(sourceText),
    };
}

/** 항목 하나의 글을 순서대로 모두 꺼낸다 */
function listTexts(content: unknown, segments: readonly string[]): string[] {
    const texts: string[] = [];
    mapTexts(content, segments, (text) => {
        texts.push(text);
        return text;
    });
    return texts;
}

/**
 * 내용에서 번역할 글만 순서대로 꺼낸다
 * @param paths - 번역할 항목의 경로. 목록의 번호는 적지 않는다(items.title)
 * @param source - 번역할 글인지 가리는 원문. 번역본에서 꺼낼 때 준다. 번역본의 글은 원문과 자리가 같다
 */
export function collectTexts(
    content: unknown,
    paths: readonly string[],
    source: unknown = content,
): TranslationTextData[] {
    const texts: TranslationTextData[] = [];
    for (const path of paths) {
        const { field, segments, accepts } = parsePath(path);
        const sourceTexts = listTexts(source, segments);
        listTexts(content, segments).forEach((text, index) => {
            if (accepts(sourceTexts[index] ?? text)) {
                texts.push({ field, text });
            }
        });
    }
    return texts;
}

/**
 * 원문의 번역할 자리에 번역한 글을 순서대로 끼워 넣는다.
 * 경로에 없는 값(숫자 · 주소 · 선택값)과 번역하지 않는 글은 원문 그대로 남는다
 * @param translated - collectTexts 가 낸 순서와 개수가 같은 글
 */
export function applyTexts<Content>(
    source: Content,
    paths: readonly string[],
    translated: readonly string[],
): Content {
    let index = 0;
    let content: unknown = source;
    for (const path of paths) {
        const { segments, accepts } = parsePath(path);
        content = mapTexts(content, segments, (text) =>
            accepts(text) ? (translated[index++] ?? text) : text,
        );
    }
    return content as Content;
}

const KANA = /[\u3040-\u30FF]/;
const HAN = /[\u4E00-\u9FFF]/;
const LATIN = /[A-Za-z]/;
const NUMBER = /\d+(?:[.,]\d+)*/g;

/**
 * 그 언어의 글이 맞는가. 글마다 본다. 한글이 남았거나 다른 언어의 글자가 섞인 글이 하나라도 있으면 false.
 * 영어에는 한자와 가나가, 중국어에는 가나가 없어야 한다.
 * 한자로만 된 글이 일본어인지 중국어인지는 글자로 가릴 수 없어 AI 검토가 본다
 */
export function isLanguageOf(locale: TranslationLocale, texts: readonly string[]): boolean {
    if (texts.some((text) => HANGUL.test(text))) {
        return false;
    }
    const all = texts.join('\n');
    if (locale === 'ja') {
        return KANA.test(all) || HAN.test(all);
    }
    if (locale === 'zh') {
        return !texts.some((text) => KANA.test(text)) && HAN.test(all);
    }
    return !texts.some((text) => KANA.test(text) || HAN.test(text)) && LATIN.test(all);
}

/** 글에 적힌 숫자를 순서와 상관없이 견줄 수 있게 정렬해 낸다 */
function toNumberList(text: string): string[] {
    return (text.match(NUMBER) ?? []).sort();
}

interface CheckFailure {
    /** 저장할 이유 */
    reason: string;
    /** 다시 번역할 때 AI 에 주는 지적 */
    issue: string;
}

/** AI 를 다시 부르지 않고 볼 수 있는 검사. 개수 · 빈 글 · 숫자 · 언어를 본다 */
export function checkTranslatedTexts(
    locale: TranslationLocale,
    texts: readonly TranslationTextData[],
    translated: readonly string[],
): CheckFailure | null {
    if (translated.length !== texts.length) {
        return {
            reason: TRANSLATION_FAIL_REASON.COUNT,
            issue: `Return exactly ${texts.length} texts, one for each source text, in the same order.`,
        };
    }
    if (translated.some((text) => !text.trim())) {
        return {
            reason: TRANSLATION_FAIL_REASON.EMPTY,
            issue: 'Some translations were empty. Translate every text.',
        };
    }
    for (const [index, { text }] of texts.entries()) {
        // 값과 개수를 함께 본다. 12 를 120 으로 바꾸거나 되풀이한 숫자를 빠뜨린 번역을 잡는다
        const numbers = toNumberList(text);
        if (numbers.join(' ') !== toNumberList(translated[index] ?? '').join(' ')) {
            return {
                reason: `${TRANSLATION_FAIL_REASON.NUMBER} (${index + 1}번째 글)`,
                issue: `Text ${index + 1} must contain exactly these numbers, each as many times as the source has it: ${numbers.join(', ') || 'none'}. Keep every number exactly as written, in digits, and add no other number.`,
            };
        }
    }
    if (!isLanguageOf(locale, translated)) {
        return {
            reason: TRANSLATION_FAIL_REASON.LANGUAGE,
            issue: 'The translation mixed in characters of another language. Leave no Korean text, and write only in the target language.',
        };
    }
    return null;
}

interface RunTranslationInput<Content> {
    source: Content;
    /** 번역할 항목의 경로 */
    paths: readonly string[];
    locale: TranslationLocale;
    /** 원문과 같은 스키마. 번역을 끼워 넣은 내용을 다시 검증한다 */
    schema: z.ZodType<Content>;
    context: string;
}

/** 번역은 1번 다시 한다. 2번 모두 검사에 걸리면 실패다 */
const ATTEMPT_COUNT = 2;

/**
 * 내용 1건을 한 언어로 옮기고 검사한다. 검사는 4겹이다.
 * 모양(개수 · 빈 글 · 스키마), 바꾸면 안 되는 값(경로 밖의 값은 원문 그대로, 숫자는 대조), 언어, 따로 부르는 AI 검토.
 * 걸리면 지적을 넣어 1번 다시 번역하고, 또 걸리면 실패로 낸다. 실패한 번역은 저장하지 않는다
 * @throws AI 가 답하지 않을 때. ai 가 던진 오류를 그대로 낸다
 */
export async function runTranslation<Content>(
    { source, paths, locale, schema, context }: RunTranslationInput<Content>,
    ai: TranslationAi,
): Promise<TranslationResultData<Content>> {
    const texts = collectTexts(source, paths);
    if (texts.length === 0) {
        return { status: TRANSLATION_STATUS.DONE, content: source, reason: null };
    }

    let retry: TranslationRequestData['retry'] = null;
    let reason = '';
    for (let attempt = 0; attempt < ATTEMPT_COUNT; attempt += 1) {
        const translated = await ai.translate({ locale, context, texts, retry });

        const failure = checkTranslatedTexts(locale, texts, translated);
        if (failure) {
            reason = failure.reason;
            retry = { translated, issues: [failure.issue] };
            continue;
        }

        const parsed = schema.safeParse(applyTexts(source, paths, translated));
        if (!parsed.success) {
            reason = TRANSLATION_FAIL_REASON.SCHEMA;
            retry = {
                translated,
                issues: ['A translation broke the input rules. Keep every text non-empty.'],
            };
            continue;
        }

        const review = await ai.review({ locale, context, texts, translated });
        if (review.pass) {
            return { status: TRANSLATION_STATUS.DONE, content: parsed.data, reason: null };
        }
        reason = `${TRANSLATION_FAIL_REASON.REVIEW}: ${review.issues[0] ?? ''}`;
        retry = { translated, issues: review.issues };
    }

    // 한 줄로 보여 준다. AI 가 줄을 바꿔 적어도 관리 화면에서 여러 줄이 되지 않게 한다
    return {
        status: TRANSLATION_STATUS.FAILED,
        content: null,
        reason: reason.replace(/\s+/g, ' ').trim().slice(0, REASON_MAX),
    };
}

const EntrySchema = z.object({
    status: z.enum(TRANSLATION_STATUS),
    content: z.unknown(),
    reason: z.string().nullable(),
    sourceUpdatedAt: z.string().nullable(),
});

/**
 * 저장소에서 읽은 번역을 검증한다. 믿을 수 없는 번역은 버려 번역한 적이 없는 것으로 본다.
 * 지금 원문으로 만든 번역이 아니거나, 내용이 원문의 스키마에 맞지 않을 때다
 * @param raw - 섹션 문서의 translations 값
 * @param updatedAt - 원문을 저장한 시각
 */
export function parseTranslations<Content>(
    raw: unknown,
    schema: z.ZodType<Content>,
    updatedAt: string | null,
): TranslationsData<Content> {
    const translations: TranslationsData<Content> = {};
    if (raw === null || typeof raw !== 'object') {
        return translations;
    }
    for (const locale of TRANSLATION_LOCALES) {
        const entry = EntrySchema.safeParse((raw as Record<string, unknown>)[locale]);
        if (!entry.success) continue;

        const { status, reason, sourceUpdatedAt } = entry.data;
        if (status === TRANSLATION_STATUS.PENDING) {
            translations[locale] = { status, content: null, reason: null, sourceUpdatedAt: null };
            continue;
        }
        if (sourceUpdatedAt === null || sourceUpdatedAt !== updatedAt) continue;

        if (status === TRANSLATION_STATUS.FAILED) {
            translations[locale] = { status, content: null, reason, sourceUpdatedAt };
            continue;
        }
        const content = schema.safeParse(entry.data.content);
        if (content.success) {
            translations[locale] = { status, content: content.data, reason: null, sourceUpdatedAt };
        }
    }
    return translations;
}

/** 원문을 저장할 때 함께 적는 값. 모든 언어를 번역하는 중으로 둔다 */
export function toPendingTranslations(): TranslationsData<never> {
    const translations: TranslationsData<never> = {};
    for (const locale of TRANSLATION_LOCALES) {
        translations[locale] = {
            status: TRANSLATION_STATUS.PENDING,
            content: null,
            reason: null,
            sourceUpdatedAt: null,
        };
    }
    return translations;
}

/**
 * 화면의 언어에 맞는 내용을 고른다. 그 언어의 번역을 마쳤을 때만 번역을 내고, 아니면 원문을 낸다
 * @param section - 원문과 번역. 번역은 parseTranslations 를 거친 값이다
 */
export function pickLocalized<Content>(
    section: { content: Content; translations: TranslationsData<Content> },
    locale: Locale,
): LocalizedContentData<Content> {
    const entry = locale === DEFAULT_LOCALE ? undefined : section.translations[locale];
    if (entry?.status === TRANSLATION_STATUS.DONE && entry.content !== null) {
        return { content: entry.content, lang: locale };
    }
    return { content: section.content, lang: CONTENT_LANG };
}

/**
 * 관리 화면이 그릴 언어별 번역 상태. 번역을 마친 언어는 번역한 글을 함께 낸다
 * @param paths - 번역하는 항목의 경로. 번역한 내용에서 글만 꺼낼 때 쓴다
 */
export function toTranslationStateList(
    translations: TranslationsData<unknown> | undefined,
    paths: readonly string[],
    source: unknown,
): TranslationStateData[] {
    return TRANSLATION_LOCALES.map((locale) => {
        const entry = translations?.[locale];
        return {
            locale,
            status: entry?.status ?? 'NONE',
            reason: entry?.reason ?? null,
            texts:
                entry?.status === TRANSLATION_STATUS.DONE
                    ? collectTexts(entry.content, paths, source).map(({ text }) => text)
                    : [],
        };
    });
}

/**
 * 한 언어의 번역에 주는 시간(ms). 넘으면 그 언어를 실패로 적는다.
 * 관리 페이지의 서버 액션이 쓸 수 있는 시간(maxDuration 300초)보다 짧게 둬, 실행이 끊겨 번역 중으로 남지 않게 한다.
 * (src/app/admin/(panel)/about/page.tsx)
 */
export const TRANSLATION_TIMEOUT_MS = 240_000;

/** 번역이 제한 시간 안에 끝나지 않으면 실패한 결과를 낸다 */
function withTimeout<Content>(
    translation: Promise<TranslationResultData<Content>>,
): Promise<TranslationResultData<Content>> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<TranslationResultData<Content>>((resolve) => {
        timer = setTimeout(() => {
            resolve({
                status: TRANSLATION_STATUS.FAILED,
                content: null,
                reason: TRANSLATION_FAIL_REASON.TIMEOUT,
            });
        }, TRANSLATION_TIMEOUT_MS);
    });
    return Promise.race([translation, timeout]).finally(() => {
        clearTimeout(timer);
    });
}

/**
 * 모든 언어를 함께 번역해 저장한다. 한 언어가 실패해도 다른 언어는 끝까지 저장한다
 * @param translate - 한 언어로 번역한다. 던지지 않는다
 * @param save - 그 언어의 결과를 저장소에 쓴다
 * @throws 결과를 쓰지 못한 언어가 있을 때. 모든 언어가 끝난 뒤에 던진다
 */
export async function translateAllLocales<Content>(
    translate: (locale: TranslationLocale) => Promise<TranslationResultData<Content>>,
    save: (locale: TranslationLocale, result: TranslationResultData<Content>) => Promise<void>,
): Promise<void> {
    const settled = await Promise.allSettled(
        TRANSLATION_LOCALES.map(async (locale) => {
            await save(locale, await withTimeout(translate(locale)));
        }),
    );
    const errors = settled.flatMap((result): unknown[] =>
        result.status === 'rejected' ? [result.reason] : [],
    );
    if (errors.length > 0) {
        throw new AggregateError(errors, '번역 결과를 저장하지 못한 언어가 있다');
    }
}
