import type * as AnthropicSdk from '@anthropic-ai/sdk';
import Anthropic from '@anthropic-ai/sdk';

import { getModerationVerdict, HOLD_REASON, toModerationOutcome } from '../aiModeration';

type SdkModule = typeof AnthropicSdk;

const parse = vi.hoisted(() => vi.fn<() => Promise<unknown>>());

vi.mock('../serverEnv', () => ({ getServerEnv: () => ({ ANTHROPIC_API_KEY: 'key' }) }));
vi.mock('@anthropic-ai/sdk', async (importOriginal) => {
    const actual = await importOriginal<SdkModule>();
    // 요청은 보내지 않고 오류의 종류만 진짜 것을 쓴다
    class FakeAnthropic {
        static AnthropicError = actual.default.AnthropicError;
        static APIError = actual.default.APIError;
        static APIConnectionTimeoutError = actual.default.APIConnectionTimeoutError;
        messages = { parse };
    }
    return { ...actual, default: FakeAnthropic };
});

describe('toModerationOutcome', () => {
    it('공개나 거부면 보류한 이유가 없다', async () => {
        await expect(
            toModerationOutcome(() =>
                Promise.resolve({ verdict: 'allow', reason: '평범한 인사다' }),
            ),
        ).resolves.toEqual({ verdict: 'allow', holdReason: null });
        await expect(
            toModerationOutcome(() => Promise.resolve({ verdict: 'reject', reason: '광고다' })),
        ).resolves.toEqual({ verdict: 'reject', holdReason: null });
    });

    it('가리지 못했으면 AI 가 적은 이유를 낸다. 길면 100자에서 자른다', async () => {
        await expect(
            toModerationOutcome(() =>
                Promise.resolve({ verdict: 'unsure', reason: ' 광고인지 가리기 어렵다 ' }),
            ),
        ).resolves.toEqual({ verdict: 'unsure', holdReason: '광고인지 가리기 어렵다' });

        await expect(
            toModerationOutcome(() =>
                Promise.resolve({ verdict: 'unsure', reason: '광고인지\n\n가리기  어렵다' }),
            ),
        ).resolves.toEqual({ verdict: 'unsure', holdReason: '광고인지 가리기 어렵다' });

        const long = await toModerationOutcome(() =>
            Promise.resolve({ verdict: 'unsure', reason: '가'.repeat(300) }),
        );
        expect(long.holdReason).toHaveLength(100);
    });

    it.each([
        [
            '이유가 비었으면',
            () => Promise.resolve({ verdict: 'unsure' as const, reason: '' }),
            HOLD_REASON.UNSURE,
        ],
        [
            '답을 읽지 못했으면',
            () => Promise.resolve({ verdict: 'unsure' as const, reason: null }),
            HOLD_REASON.UNREADABLE,
        ],
        ['API 키가 없으면', () => Promise.resolve(null), HOLD_REASON.NO_KEY],
        ['응답이 없으면', () => Promise.reject(new Error('timeout')), HOLD_REASON.NO_ANSWER],
    ])('%s 정해 둔 문구로 보류한다', async (_label, ask, holdReason) => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);

        await expect(toModerationOutcome(ask)).resolves.toEqual({ verdict: 'unsure', holdReason });
    });
});

describe('getModerationVerdict', () => {
    const REQUEST = {
        system: 'review',
        content: { name: '손님', message: '반가워요' },
        model: 'claude-haiku-5-5',
        timeoutMs: 5000,
        maxTokens: 256,
    };

    beforeEach(() => {
        vi.clearAllMocks();
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    it('답을 읽다가 오류가 나면 던지지 않고 이유가 없는 unsure 를 낸다', async () => {
        parse.mockRejectedValue(new Anthropic.AnthropicError('Failed to parse structured output'));

        await expect(getModerationVerdict(REQUEST)).resolves.toEqual({
            verdict: 'unsure',
            reason: null,
        });
    });

    it('요청이 늦거나 실패하면 던진다', async () => {
        parse.mockRejectedValue(new Anthropic.APIConnectionTimeoutError());

        await expect(getModerationVerdict(REQUEST)).rejects.toBeInstanceOf(Anthropic.APIError);
    });

    it('판정과 이유를 함께 낸다', async () => {
        parse.mockResolvedValue({ parsed_output: { verdict: 'unsure', reason: '가리기 어렵다' } });

        await expect(getModerationVerdict(REQUEST)).resolves.toEqual({
            verdict: 'unsure',
            reason: '가리기 어렵다',
        });
    });
});
