import 'server-only';

import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';

import { getServerEnv } from './serverEnv';

/** AI 검수의 답. 공개해도 되면 allow, 안 되면 reject, 가리지 못하면 unsure. 이유를 한 문장으로 함께 받는다 */
const ModerationVerdictSchema = z.object({
    verdict: z.enum(['allow', 'reject', 'unsure']),
    reason: z.string(),
});
export type ModerationVerdictType = z.infer<typeof ModerationVerdictSchema>['verdict'];

/** AI 검수 1번의 답 */
export interface ModerationAnswerData {
    verdict: ModerationVerdictType;
    /** AI 가 적은 이유. 답을 읽지 못했으면 null */
    reason: string | null;
}

/** 검수를 마친 결과. 낙서와 댓글의 services 가 이 값으로 공개 · 보류 · 거부를 나눈다 */
export interface ModerationOutcomeData {
    verdict: ModerationVerdictType;
    /** 보류한 이유. 관리자에게만 보여 준다. 보류가 아니면 null.(2026-12-29 사용자 결정) */
    holdReason: string | null;
}

/** AI 가 이유를 적지 않았거나 검수를 하지 못했을 때 보류한 이유로 적는 문구 */
export const HOLD_REASON = {
    UNSURE: 'AI 가 공개해도 되는지 가리지 못했습니다.',
    UNREADABLE: 'AI 의 답을 읽지 못했습니다.',
    NO_ANSWER: 'AI 가 제때 답하지 않았습니다.',
    NO_KEY: 'API 키가 없어 AI 검수를 하지 못했습니다.',
} as const;

/** 저장하는 이유의 글자 수. AI 가 길게 적어도 여기서 자른다 */
const HOLD_REASON_MAX = 100;

/**
 * 모든 지시의 끝에 붙이는 말. 이유를 한국어 한 문장으로 받는다.
 * 남긴 글을 그대로 옮기지 않게 한다. 이유는 관리 화면과 관리자의 메시지에 실린다
 */
const REASON_INSTRUCTION = `

Also fill "reason" with one short Korean sentence, at most 60 characters, that tells the site owner why you chose this verdict. Describe the concern in your own words and do not copy the entry's text.`;

/** AI 검수 1번에 넘기는 값. 지시와 모델은 부르는 entity 가 정한다 */
export interface ModerationRequestData {
    /** AI 에 주는 지시. 판정할 글은 지시가 아니라 자료로만 읽게 적는다 */
    system: string;
    /** 판정할 글. JSON 으로 바꿔 보낸다 */
    content: Record<string, string>;
    model: string;
    /** 응답 대기 시간(ms). 이 시간을 초과하면 예외를 던진다 */
    timeoutMs: number;
    maxTokens: number;
}

/**
 * 답을 읽다가 난 오류인가. SDK 는 답을 읽지 못하면 AnthropicError 를 던지고,
 * 요청이 실패하거나 늦으면 그 아래의 APIError 를 던진다.(node_modules/@anthropic-ai/sdk/src/lib/parser.ts)
 */
function isUnreadableAnswer(error: unknown): boolean {
    return error instanceof Anthropic.AnthropicError && !(error instanceof Anthropic.APIError);
}

/**
 * 방문자가 남긴 글을 AI 에 보내 공개해도 되는지 판정받는다. 방명록과 댓글이 함께 쓴다.
 * 환경 변수 ANTHROPIC_API_KEY 로 부른다.(docs/architecture.md 4.5절)
 * @returns 판정과 이유. API 키가 없으면 null 이고, 답을 읽지 못했으면 이유가 null 인 unsure 다
 * @throws 응답이 없거나 늦을 때
 */
export async function getModerationVerdict(
    request: ModerationRequestData,
): Promise<ModerationAnswerData | null> {
    const apiKey = getServerEnv().ANTHROPIC_API_KEY;
    if (!apiKey) {
        return null;
    }
    // 방문자가 기다리는 요청이라 늦으면 다시 시도하지 않고 보류로 넘긴다
    const client = new Anthropic({ apiKey, timeout: request.timeoutMs, maxRetries: 0 });
    try {
        const response = await client.messages.parse({
            model: request.model,
            max_tokens: request.maxTokens,
            // 짧은 글을 분류하는 일이라 생각하는 단계를 끈다. 응답이 빨라진다
            thinking: { type: 'disabled' },
            system: `${request.system}${REASON_INSTRUCTION}`,
            messages: [{ role: 'user', content: JSON.stringify(request.content) }],
            output_config: { format: zodOutputFormat(ModerationVerdictSchema) },
        });
        // 모델이 답하기를 거절했으면 가리지 못한 것으로 본다. 이유는 비운다
        const answer = response.parsed_output;
        return answer
            ? { verdict: answer.verdict, reason: answer.reason }
            : { verdict: 'unsure', reason: null };
    } catch (error) {
        // 답은 왔지만 잘렸거나 형식에 맞지 않아 읽지 못했다. 응답이 없는 것과 나눠 적는다
        if (isUnreadableAnswer(error)) {
            console.error(error);
            return { verdict: 'unsure', reason: null };
        }
        throw error;
    }
}

/**
 * AI 에 판정을 받아 결과로 바꾼다. 방명록과 댓글이 함께 쓴다.
 * 판정하지 못했거나 응답이 없으면 보류다. 검수 없이 공개하지 않는다. 보류면 그 이유를 함께 낸다
 * @param ask - AI 를 부르는 함수. entity 의 repositories 가 지시와 모델을 정해 부른다
 */
export async function toModerationOutcome(
    ask: () => Promise<ModerationAnswerData | null>,
): Promise<ModerationOutcomeData> {
    let answer: ModerationAnswerData | null;
    try {
        answer = await ask();
    } catch (error) {
        console.error(error);
        return { verdict: 'unsure', holdReason: HOLD_REASON.NO_ANSWER };
    }
    if (answer === null) {
        return { verdict: 'unsure', holdReason: HOLD_REASON.NO_KEY };
    }
    if (answer.verdict !== 'unsure') {
        return { verdict: answer.verdict, holdReason: null };
    }
    if (answer.reason === null) {
        return { verdict: 'unsure', holdReason: HOLD_REASON.UNREADABLE };
    }
    // 한 줄로 보여 준다. AI 가 줄을 바꿔 적어도 메시지와 목록에서 여러 줄이 되지 않게 한다
    const reason = answer.reason.replace(/\s+/g, ' ').trim().slice(0, HOLD_REASON_MAX);
    return { verdict: 'unsure', holdReason: reason || HOLD_REASON.UNSURE };
}
