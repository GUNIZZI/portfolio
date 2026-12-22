import 'server-only';

import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';

import { getServerEnv } from './serverEnv';

/** AI 검수의 답. 공개해도 되면 allow, 안 되면 reject, 가리지 못하면 unsure */
const ModerationVerdictSchema = z.object({
    verdict: z.enum(['allow', 'reject', 'unsure']),
});
export type ModerationVerdictType = z.infer<typeof ModerationVerdictSchema>['verdict'];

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
 * 방문자가 남긴 글을 AI 에 보내 공개해도 되는지 판정받는다. 방명록과 댓글이 함께 쓴다.
 * 환경 변수 ANTHROPIC_API_KEY 로 부른다.(docs/architecture.md 4.5절)
 * @returns 판정. API 키가 없으면 null
 * @throws 응답이 없거나 늦을 때, 답을 읽지 못할 때
 */
export async function getModerationVerdict(
    request: ModerationRequestData,
): Promise<ModerationVerdictType | null> {
    const apiKey = getServerEnv().ANTHROPIC_API_KEY;
    if (!apiKey) {
        return null;
    }
    // 방문자가 기다리는 요청이라 늦으면 다시 시도하지 않고 보류로 넘긴다
    const client = new Anthropic({ apiKey, timeout: request.timeoutMs, maxRetries: 0 });
    const response = await client.messages.parse({
        model: request.model,
        max_tokens: request.maxTokens,
        // 짧은 글을 분류하는 일이라 생각하는 단계를 끈다. 응답이 빨라진다
        thinking: { type: 'disabled' },
        system: request.system,
        messages: [{ role: 'user', content: JSON.stringify(request.content) }],
        output_config: { format: zodOutputFormat(ModerationVerdictSchema) },
    });
    // 모델이 답하기를 거절했거나 답이 형식에 맞지 않으면 가리지 못한 것으로 본다
    return response.parsed_output?.verdict ?? 'unsure';
}
