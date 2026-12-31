import { z } from 'zod';

import {
    applyTexts,
    checkTranslatedTexts,
    collectTexts,
    isLanguageOf,
    koreanOnly,
    parseTranslations,
    pickLocalized,
    runTranslation,
    toTranslationStateList,
    translateAllLocales,
    TRANSLATION_FAIL_REASON,
    TRANSLATION_TIMEOUT_MS,
    type TranslationAi,
} from '../translation';

const Schema = z.object({
    summary: z.string().trim().min(1),
    statsDate: z.string(),
    items: z.array(
        z.object({
            title: z.string().trim().min(1),
            links: z.array(z.object({ label: z.string().trim().min(1), href: z.string() })),
        }),
    ),
});

const SOURCE = {
    summary: '커밋 193개로 만들었습니다.',
    statsDate: '2026.12.23',
    items: [
        { title: '기획', links: [{ label: '문서 보기', href: '/plan' }] },
        { title: '개발', links: [] },
    ],
};
const PATHS = ['summary', 'items.title', 'items.links.label'];
const EN = ['Built over 193 commits.', 'Planning', 'Development', 'View the docs'];

const INPUT = { source: SOURCE, paths: PATHS, locale: 'en', schema: Schema, context: '' } as const;

function createAi(translated: string[][], reviews: { pass: boolean; issues: string[] }[]) {
    const ai = {
        translate: vi.fn<TranslationAi['translate']>(),
        review: vi.fn<TranslationAi['review']>(),
    };
    translated.forEach((texts) => ai.translate.mockResolvedValueOnce(texts));
    reviews.forEach((review) => ai.review.mockResolvedValueOnce(review));
    return ai;
}

describe('collectTexts · applyTexts', () => {
    it('경로의 글만 경로 순서대로 꺼낸다. 목록은 항목마다 들어간다', () => {
        expect(collectTexts(SOURCE, PATHS)).toEqual([
            { field: 'summary', text: '커밋 193개로 만들었습니다.' },
            { field: 'items.title', text: '기획' },
            { field: 'items.title', text: '개발' },
            { field: 'items.links.label', text: '문서 보기' },
        ]);
    });

    it('빈 글은 꺼내지 않는다', () => {
        expect(collectTexts({ lines: ['소개', ''], note: '' }, ['lines', 'note'])).toEqual([
            { field: 'lines', text: '소개' },
        ]);
    });

    it('번역을 원문의 자리에 끼워 넣고, 경로에 없는 값은 원문 그대로 둔다', () => {
        expect(applyTexts(SOURCE, PATHS, EN)).toEqual({
            summary: 'Built over 193 commits.',
            statsDate: '2026.12.23',
            items: [
                { title: 'Planning', links: [{ label: 'View the docs', href: '/plan' }] },
                { title: 'Development', links: [] },
            ],
        });
    });
});

describe('koreanOnly', () => {
    const SKILLS = {
        items: [
            { name: '스타일', items: ['React', '웹 표준'] },
            { name: 'Data', items: ['AI 협업', 'D3.js'] },
        ],
    };
    const PATHS = ['items.name', koreanOnly('items.items')];

    it('표시한 항목에서는 한글이 있는 글만 꺼내고, 항목 이름에는 표시를 붙이지 않는다', () => {
        expect(collectTexts(SKILLS, PATHS)).toEqual([
            { field: 'items.name', text: '스타일' },
            { field: 'items.name', text: 'Data' },
            { field: 'items.items', text: '웹 표준' },
            { field: 'items.items', text: 'AI 협업' },
        ]);
    });

    it('한글이 없는 글은 번역을 끼운 뒤에도 원문 그대로다', () => {
        const translated = applyTexts(SKILLS, PATHS, ['Style', 'Data', 'Web standards', 'AI work']);

        expect(translated).toEqual({
            items: [
                { name: 'Style', items: ['React', 'Web standards'] },
                { name: 'Data', items: ['AI work', 'D3.js'] },
            ],
        });
    });

    it('번역 보기에는 원문에 한글이 있던 자리의 번역만 낸다', () => {
        const content = applyTexts(SKILLS, PATHS, ['Style', 'Data', 'Web standards', 'AI work']);
        const [en] = toTranslationStateList(
            { en: { status: 'DONE', content, reason: null, sourceUpdatedAt: '2027-01-01' } },
            PATHS,
            SKILLS,
        );

        expect(en?.texts).toEqual(['Style', 'Data', 'Web standards', 'AI work']);
    });
});

describe('isLanguageOf', () => {
    it('한글이 남아 있으면 어느 언어도 아니다', () => {
        expect(isLanguageOf('en', ['Built with 코드'])).toBe(false);
        expect(isLanguageOf('ja', ['コード와'])).toBe(false);
        expect(isLanguageOf('zh', ['代码와'])).toBe(false);
    });

    it('영어에는 한자와 가나가 섞인 글이 없어야 한다', () => {
        expect(isLanguageOf('en', ['Planning', 'Next.js 16'])).toBe(true);
        expect(isLanguageOf('en', ['Planning', '编写代码'])).toBe(false);
        expect(isLanguageOf('en', ['Planning', 'コード'])).toBe(false);
    });

    it('중국어에는 가나가 없어야 한다', () => {
        expect(isLanguageOf('ja', ['計画', 'コードを書きました'])).toBe(true);
        // 한자로만 된 글은 글자로 가릴 수 없어 통과시킨다. AI 검토가 본다
        expect(isLanguageOf('ja', ['計画', 'Next.js'])).toBe(true);
        expect(isLanguageOf('zh', ['规划', '编写代码'])).toBe(true);
        expect(isLanguageOf('zh', ['計画', 'コード'])).toBe(false);
    });
});

describe('checkTranslatedTexts', () => {
    const texts = collectTexts(SOURCE, PATHS);

    it('개수가 다르면 모양 검사에 걸린다', () => {
        expect(checkTranslatedTexts('en', texts, EN.slice(1))?.reason).toBe(
            TRANSLATION_FAIL_REASON.COUNT,
        );
    });

    it('빈 번역이 있으면 모양 검사에 걸린다', () => {
        expect(checkTranslatedTexts('en', texts, [EN[0]!, ' ', EN[2]!, EN[3]!])?.reason).toBe(
            TRANSLATION_FAIL_REASON.EMPTY,
        );
    });

    it('원문의 숫자가 번역에 없으면 값 검사에 걸린다', () => {
        const failure = checkTranslatedTexts('en', texts, [
            'Built over many commits.',
            ...EN.slice(1),
        ]);

        expect(failure?.reason).toBe(`${TRANSLATION_FAIL_REASON.NUMBER} (1번째 글)`);
    });

    it('숫자의 값이나 개수가 달라도 값 검사에 걸린다', () => {
        const check = (text: string) =>
            checkTranslatedTexts('en', texts, [text, ...EN.slice(1)])?.reason;

        expect(check('Built over 1930 commits.')).toContain(TRANSLATION_FAIL_REASON.NUMBER);
        expect(check('Built over 193 commits in 2 weeks.')).toContain(
            TRANSLATION_FAIL_REASON.NUMBER,
        );
    });

    it('한글이 남으면 언어 검사에 걸린다', () => {
        expect(checkTranslatedTexts('en', texts, [EN[0]!, '기획', EN[2]!, EN[3]!])?.reason).toBe(
            TRANSLATION_FAIL_REASON.LANGUAGE,
        );
    });

    it('모두 맞으면 걸리지 않는다', () => {
        expect(checkTranslatedTexts('en', texts, EN)).toBeNull();
    });
});

describe('runTranslation', () => {
    it('검사와 검토를 통과하면 번역을 끼워 넣은 내용을 낸다', async () => {
        const ai = createAi([EN], [{ pass: true, issues: [] }]);

        const result = await runTranslation(INPUT, ai);

        expect(result.status).toBe('DONE');
        expect(result.content?.summary).toBe('Built over 193 commits.');
        expect(result.content?.statsDate).toBe('2026.12.23');
        expect(ai.translate).toHaveBeenCalledTimes(1);
    });

    it('검사에 걸리면 검토를 부르지 않고, 지적을 넣어 1번 다시 번역한다', async () => {
        const ai = createAi([['숫자 없는 번역', ...EN.slice(1)], EN], [{ pass: true, issues: [] }]);

        const result = await runTranslation(INPUT, ai);

        expect(result.status).toBe('DONE');
        expect(ai.review).toHaveBeenCalledTimes(1);
        expect(ai.translate.mock.calls[1]?.[0].retry?.issues).toHaveLength(1);
    });

    it('검토에 걸리면 지적을 넣어 다시 번역하고, 또 걸리면 실패로 낸다', async () => {
        const ai = createAi(
            [EN, EN],
            [
                { pass: false, issues: ['1번 글에 원문에 없는 말이 있습니다.'] },
                { pass: false, issues: ['2번 글의 뜻이 다릅니다.'] },
            ],
        );

        const result = await runTranslation(INPUT, ai);

        expect(result).toEqual({
            status: 'FAILED',
            content: null,
            reason: `${TRANSLATION_FAIL_REASON.REVIEW}: 2번 글의 뜻이 다릅니다.`,
        });
        expect(ai.translate).toHaveBeenCalledTimes(2);
        expect(ai.translate.mock.calls[1]?.[0].retry?.issues).toEqual([
            '1번 글에 원문에 없는 말이 있습니다.',
        ]);
    });

    it('2번 모두 검사에 걸리면 어느 검사인지 이유에 적는다', async () => {
        const ai = createAi([EN.slice(1), EN.slice(1)], []);

        const result = await runTranslation(INPUT, ai);

        expect(result).toEqual({
            status: 'FAILED',
            content: null,
            reason: TRANSLATION_FAIL_REASON.COUNT,
        });
        expect(ai.review).not.toHaveBeenCalled();
    });

    it('번역할 글이 없으면 AI 를 부르지 않고 원문을 낸다', async () => {
        const ai = createAi([], []);

        const result = await runTranslation({ ...INPUT, paths: [] }, ai);

        expect(result).toEqual({ status: 'DONE', content: SOURCE, reason: null });
        expect(ai.translate).not.toHaveBeenCalled();
    });
});

describe('parseTranslations · pickLocalized', () => {
    const SAVED_AT = '2026-12-31T01:00:00.000Z';
    const translated = applyTexts(SOURCE, PATHS, EN);
    const done = { status: 'DONE', content: translated, reason: null, sourceUpdatedAt: SAVED_AT };

    it('지금 원문으로 만든 번역이면 그 번역과 화면의 언어를 낸다', () => {
        const translations = parseTranslations({ en: done }, Schema, SAVED_AT);

        expect(pickLocalized({ content: SOURCE, translations }, 'en')).toEqual({
            content: translated,
            lang: 'en',
        });
    });

    it('옛 원문으로 만든 번역은 버리고 원문과 한국어를 낸다', () => {
        const translations = parseTranslations({ en: done }, Schema, '2027-01-01T00:00:00.000Z');

        expect(translations).toEqual({});
        expect(pickLocalized({ content: SOURCE, translations }, 'en')).toEqual({
            content: SOURCE,
            lang: 'ko',
        });
    });

    it('내용이 스키마에 맞지 않는 번역은 버린다', () => {
        const broken = { ...done, content: { summary: '' } };

        expect(parseTranslations({ en: broken }, Schema, SAVED_AT)).toEqual({});
    });

    it('번역하는 중이거나 실패한 언어는 원문을 낸다', () => {
        const translations = parseTranslations(
            {
                ja: { status: 'PENDING', content: null, reason: null, sourceUpdatedAt: null },
                zh: {
                    status: 'FAILED',
                    content: null,
                    reason: '언어 검사',
                    sourceUpdatedAt: SAVED_AT,
                },
            },
            Schema,
            SAVED_AT,
        );

        expect(translations.ja?.status).toBe('PENDING');
        expect(translations.zh?.reason).toBe('언어 검사');
        expect(pickLocalized({ content: SOURCE, translations }, 'ja').lang).toBe('ko');
        expect(pickLocalized({ content: SOURCE, translations }, 'zh').lang).toBe('ko');
    });

    it('한국어 화면에는 언제나 원문을 낸다', () => {
        const translations = parseTranslations({ en: done }, Schema, SAVED_AT);

        expect(pickLocalized({ content: SOURCE, translations }, 'ko').content).toBe(SOURCE);
    });
});

describe('translateAllLocales', () => {
    const DONE = { status: 'DONE', content: SOURCE, reason: null } as const;

    afterEach(() => {
        vi.useRealTimers();
    });

    it('한 언어의 저장이 실패해도 다른 언어를 끝까지 저장한 뒤에 던진다', async () => {
        const save = vi.fn((locale: string) =>
            locale === 'en' ? Promise.reject(new Error('쓰기 실패')) : Promise.resolve(),
        );

        await expect(translateAllLocales(() => Promise.resolve(DONE), save)).rejects.toThrow();
        expect(save).toHaveBeenCalledTimes(3);
    });

    it('제한 시간 안에 끝나지 않은 언어는 실패로 저장한다', async () => {
        vi.useFakeTimers();
        const save = vi.fn(() => Promise.resolve());
        const translate = (locale: string) =>
            locale === 'ja' ? new Promise<typeof DONE>(() => undefined) : Promise.resolve(DONE);

        const running = translateAllLocales(translate, save);
        await vi.advanceTimersByTimeAsync(TRANSLATION_TIMEOUT_MS);
        await running;

        expect(save).toHaveBeenCalledWith('ja', {
            status: 'FAILED',
            content: null,
            reason: TRANSLATION_FAIL_REASON.TIMEOUT,
        });
        expect(save).toHaveBeenCalledWith('en', DONE);
    });
});
