const UPDATED_AT_FORMAT = new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
});

/**
 * 저장한 시각을 관리 화면의 수정 일시 문구로 바꾼다. 한국 시각으로 적는다
 * @param updatedAt - 저장한 시각(ISO 8601). 기록이 없으면 null
 * @returns 2026.11.17 (10:12) 형식의 문구. 기록이 없으면 null
 */
export function toUpdatedAtText(updatedAt: string | null): string | null {
    if (!updatedAt) {
        return null;
    }
    const parts = Object.fromEntries(
        UPDATED_AT_FORMAT.formatToParts(new Date(updatedAt)).map((part) => [part.type, part.value]),
    );
    return `${parts['year']}.${parts['month']}.${parts['day']} (${parts['hour']}:${parts['minute']})`;
}

const DATE_FORMAT = new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
});

function toDateParts(time: number | string): Record<string, string> {
    return Object.fromEntries(
        DATE_FORMAT.formatToParts(new Date(time)).map((part) => [part.type, part.value]),
    );
}

/**
 * 남긴 시각을 한국 날짜로 적는다. 방명록과 댓글이 쓴다
 * @param createdAt - 남긴 시각(ISO 8601). 기록이 없으면 null
 * @returns 2026.12.01 형식의 문구. 기록이 없으면 빈 문자열
 */
export function toDateText(createdAt: string | null): string {
    if (!createdAt) {
        return '';
    }
    const parts = toDateParts(createdAt);
    return `${parts['year']}.${parts['month']}.${parts['day']}`;
}

/**
 * 하루를 가리키는 값. 한국 날짜로 나눈다. 도배 기록을 날짜마다 나누는 데 쓴다
 * @param now - 지금 시각(ms)
 * @returns 2026-12-01 형식의 값
 */
export function toDayKey(now: number): string {
    const parts = toDateParts(now);
    return `${parts['year']}-${parts['month']}-${parts['day']}`;
}
