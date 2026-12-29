/** 메시지의 링크가 여는 관리 화면의 주소.(src/features/notificationCenter/model/notificationCenter.constants.ts 의 NOTIFICATION_ROUTE) */
export const ADMIN_MEMO_LINK_PATH = '/admin/notifications';

/** 2칸을 쓰는 글자의 앞 칸이 갖는 값의 범위(UTF-16 의 상위 서로게이트) */
const SURROGATE_HIGH_MIN = 0xd800;
const SURROGATE_HIGH_MAX = 0xdbff;

/** 관리자에게 보내는 메시지 1건 */
export interface AdminMemoData {
    /** 생긴 곳과 갈래. `방명록 · 보류된 낙서` */
    title: string;
    /** 남긴 사람의 이름 */
    name: string;
    message: string;
    /** 보류한 이유. 보류된 낙서와 댓글에만 있다 */
    reason?: string;
}

/** 메시지와 관리 화면에서 보류한 이유 앞에 적는 말 */
export const HOLD_REASON_LABEL = '보류 사유';

/**
 * 메시지에 실을 글. 한도를 넘으면 뒤를 자르고 말줄임표를 붙인다
 * @param max - 채널이 정한 글자 수의 한도
 * @returns `[방명록 · 보류된 낙서]` 다음 줄에 `이름: 글`. 보류한 이유가 있으면 그 사이에 한 줄로 적는다. 글이 잘려도 이유는 남는다
 */
export function toAdminMemoText(memo: AdminMemoData, max: number): string {
    const reason = memo.reason ? `${HOLD_REASON_LABEL}: ${memo.reason}\n` : '';
    const text = `[${memo.title}]\n${reason}${memo.name}: ${memo.message}`;
    if (text.length <= max) {
        return text;
    }
    // 자르는 자리가 이모지처럼 2칸을 쓰는 글자의 가운데면 그 글자를 빼고 자른다. 반쪽만 남으면 깨진 글자가 된다
    const last = text.charCodeAt(max - 2);
    const end = last >= SURROGATE_HIGH_MIN && last <= SURROGATE_HIGH_MAX ? max - 2 : max - 1;
    return `${text.slice(0, end)}…`;
}
