import { GUESTBOOK_RATE } from '@/entities/guestbook/model/guestbook.constants';
import {
    GUESTBOOK_SUBMIT_REASON,
    GUESTBOOK_SUBMIT_STATUS,
} from '@/entities/guestbook/model/guestbook.types';
import type { LocaleMessages } from '@/config/locale';

const ko = {
    lead: '들렀다 간 흔적을 남겨 주세요. “안녕!” 한마디도 좋아요.',
    namePlaceholder: '이름',
    messagePlaceholder: '남길 말',
    notice: 'AI가 내용을 확인한 뒤 낙서가 공개됩니다',
    submit: '남기기',
    write: '낙서 남기기',
    writerTitle: '낙서 남기기',
    writing: '낙서를 남기는 중이에요',
    close: '닫기',
    empty: '아직 낙서가 없어요. 첫 낙서를 남겨 주세요',
    published: '낙서를 남겼어요',
    held: '확인한 뒤에 공개할게요',
    rateLimited: '잠시 뒤에 다시 남겨 주세요',
    rejected: '남길 수 없는 내용이 있어요. 고친 뒤에 다시 남겨 주세요',
    failed: '낙서를 남기지 못했어요. 다시 시도해 주세요',
    loadFailed: '낙서를 불러오지 못했어요',
    more: '더 보기',
    moreFailed: '낙서를 더 불러오지 못했어요. 다시 눌러 주세요',
    report: '신고',
    reportTitle: '이 낙서를 신고할까요?',
    reportDescription: '신고가 쌓이면 낙서를 숨깁니다',
    reported: '신고했어요',
    reportFailed: '신고하지 못했어요. 다시 시도해 주세요',
    /** 신고를 묻는 창의 취소 버튼 */
    cancel: '취소',
    /** 낙서를 읽지 못했을 때 다시 읽는 링크 */
    retry: '다시 시도',
    /** 낙서 벽의 이름 */
    wall: '낙서 벽',
    /** 신고 버튼의 이름. 누구의 낙서인지 함께 읽어 준다 */
    reportOf: (name: string) => `${name}의 낙서 신고`,
    /** 이유를 받지 못했을 때 폼 아래에 적는 문구.(docs/plan/guestbook/wireframe.html P-02) */
    reject: {
        [GUESTBOOK_SUBMIT_STATUS.RATE_LIMITED]: '잠시 뒤에 다시 남겨 주세요',
        [GUESTBOOK_SUBMIT_STATUS.REJECTED]:
            '남길 수 없는 내용이 있어요. 고친 뒤에 다시 남겨 주세요',
        [GUESTBOOK_SUBMIT_STATUS.FAILED]: '낙서를 남기지 못했어요. 다시 시도해 주세요',
    },
    /**
     * 낙서를 받지 않은 이유마다의 문구. 무엇을 고치거나 언제 다시 오면 되는지 적는다.
     * 뭉뚱그린 문구 2개로는 무엇이 문제인지 알 수 없었다.(2026-12-03 사용자 결정)
     * 이유가 없는 결과에는 reject 의 문구를 쓴다. waitMinutes 는 다시 남길 수 있을 때까지 남은 시간(분)이다
     */
    rejectReason: {
        [GUESTBOOK_SUBMIT_REASON.TOO_SOON]: (waitMinutes: number) =>
            `방금 낙서를 남겼어요. ${waitMinutes}분 뒤에 다시 남길 수 있어요`,
        [GUESTBOOK_SUBMIT_REASON.DAILY_LIMIT]: () =>
            `낙서는 하루에 ${GUESTBOOK_RATE.POSTS_PER_DAY}번까지 남길 수 있어요. 내일 다시 남겨 주세요`,
        [GUESTBOOK_SUBMIT_REASON.DUPLICATE]: () =>
            '이미 남긴 낙서와 같은 글이에요. 다른 글로 남겨 주세요',
        [GUESTBOOK_SUBMIT_REASON.TOO_MANY_TRIES]: (waitMinutes: number) =>
            `짧은 시간에 여러 번 시도했어요. ${waitMinutes}분 뒤에 다시 남겨 주세요`,
        [GUESTBOOK_SUBMIT_REASON.WALL_FULL]: () =>
            '오늘은 낙서를 더 받지 못해요. 내일 다시 남겨 주세요',
        [GUESTBOOK_SUBMIT_REASON.CONTACT]: () =>
            '링크 · 전화번호 · 메일 주소는 남길 수 없어요. 지우고 다시 남겨 주세요',
        [GUESTBOOK_SUBMIT_REASON.BANNED_WORD]: () =>
            '쓸 수 없는 말이 들어 있어요. 고친 뒤에 다시 남겨 주세요',
        [GUESTBOOK_SUBMIT_REASON.AI]: () =>
            'AI 검토 결과 이 낙서는 공개할 수 없어요. 내용을 수정한 뒤 다시 남겨 주세요',
    },
    /** 금칙어로 받지 않았을 때, 걸린 낱말을 알리는 문구.(2026-12-29 사용자 결정) */
    bannedWord: (word: string) =>
        `쓸 수 없는 말(${word})이 들어 있어요. 고친 뒤에 다시 남겨 주세요`,
};

const en: typeof ko = {
    lead: 'Leave a mark to say you stopped by. Even a quick “Hi!” is great.',
    namePlaceholder: 'Name',
    messagePlaceholder: 'Message',
    notice: 'Notes are published after an AI check',
    submit: 'Post',
    write: 'Leave a note',
    writerTitle: 'Leave a note',
    writing: 'Posting your note',
    close: 'Close',
    empty: 'No notes yet. Be the first to leave one',
    published: 'Your note is on the wall',
    held: 'It will be published after a review',
    rateLimited: 'Please try again in a little while',
    rejected: 'Some of this cannot be posted. Please edit it and try again',
    failed: 'Your note could not be posted. Please try again',
    loadFailed: 'Notes failed to load',
    more: 'Show more',
    moreFailed: 'More notes failed to load. Please press again',
    report: 'Report',
    reportTitle: 'Report this note?',
    reportDescription: 'Notes are hidden once enough reports come in',
    reported: 'Reported',
    reportFailed: 'The report could not be sent. Please try again',
    cancel: 'Cancel',
    retry: 'Try again',
    wall: 'Note wall',
    reportOf: (name: string) => `Report ${name}'s note`,
    reject: {
        [GUESTBOOK_SUBMIT_STATUS.RATE_LIMITED]: 'Please try again in a little while',
        [GUESTBOOK_SUBMIT_STATUS.REJECTED]:
            'Some of this cannot be posted. Please edit it and try again',
        [GUESTBOOK_SUBMIT_STATUS.FAILED]: 'Your note could not be posted. Please try again',
    },
    rejectReason: {
        [GUESTBOOK_SUBMIT_REASON.TOO_SOON]: (waitMinutes: number) =>
            `You just left a note. You can leave another in ${waitMinutes} min`,
        [GUESTBOOK_SUBMIT_REASON.DAILY_LIMIT]: () =>
            `You can leave up to ${GUESTBOOK_RATE.POSTS_PER_DAY} notes a day. Please come back tomorrow`,
        [GUESTBOOK_SUBMIT_REASON.DUPLICATE]: () =>
            'This is the same as a note you already left. Please write something different',
        [GUESTBOOK_SUBMIT_REASON.TOO_MANY_TRIES]: (waitMinutes: number) =>
            `Too many attempts in a short time. Please try again in ${waitMinutes} min`,
        [GUESTBOOK_SUBMIT_REASON.WALL_FULL]: () =>
            'No more notes can be accepted today. Please come back tomorrow',
        [GUESTBOOK_SUBMIT_REASON.CONTACT]: () =>
            'Links, phone numbers, and email addresses are not allowed. Please remove them and try again',
        [GUESTBOOK_SUBMIT_REASON.BANNED_WORD]: () =>
            'This contains a word that is not allowed. Please edit it and try again',
        [GUESTBOOK_SUBMIT_REASON.AI]: () =>
            'The AI review found that this note cannot be published. Please edit it and try again',
    },
    bannedWord: (word: string) =>
        `This contains a word that is not allowed (${word}). Please edit it and try again`,
};

const ja: typeof ko = {
    lead: '立ち寄った記念に落書きを残してください。「こんにちは！」のひとことでも嬉しいです。',
    namePlaceholder: '名前',
    messagePlaceholder: 'メッセージ',
    notice: 'AIが内容を確認したあと、落書きが公開されます',
    submit: '残す',
    write: '落書きを残す',
    writerTitle: '落書きを残す',
    writing: '落書きを残しています',
    close: '閉じる',
    empty: '落書きはまだありません。最初の落書きを残してください',
    published: '落書きを残しました',
    held: '確認したあとに公開します',
    rateLimited: 'しばらくしてからもう一度お試しください',
    rejected: '残せない内容が含まれています。修正してからもう一度お試しください',
    failed: '落書きを残せませんでした。もう一度お試しください',
    loadFailed: '落書きを読み込めませんでした',
    more: 'もっと見る',
    moreFailed: '落書きをさらに読み込めませんでした。もう一度押してください',
    report: '通報',
    reportTitle: 'この落書きを通報しますか？',
    reportDescription: '通報が重なると落書きを非表示にします',
    reported: '通報しました',
    reportFailed: '通報できませんでした。もう一度お試しください',
    cancel: 'キャンセル',
    retry: '再試行',
    wall: '落書きの壁',
    reportOf: (name: string) => `${name}さんの落書きを通報`,
    reject: {
        [GUESTBOOK_SUBMIT_STATUS.RATE_LIMITED]: 'しばらくしてからもう一度お試しください',
        [GUESTBOOK_SUBMIT_STATUS.REJECTED]:
            '残せない内容が含まれています。修正してからもう一度お試しください',
        [GUESTBOOK_SUBMIT_STATUS.FAILED]: '落書きを残せませんでした。もう一度お試しください',
    },
    rejectReason: {
        [GUESTBOOK_SUBMIT_REASON.TOO_SOON]: (waitMinutes: number) =>
            `落書きを残したばかりです。${waitMinutes}分後にもう一度残せます`,
        [GUESTBOOK_SUBMIT_REASON.DAILY_LIMIT]: () =>
            `落書きは1日に${GUESTBOOK_RATE.POSTS_PER_DAY}回まで残せます。明日もう一度お試しください`,
        [GUESTBOOK_SUBMIT_REASON.DUPLICATE]: () =>
            'すでに残した落書きと同じ内容です。別の内容で残してください',
        [GUESTBOOK_SUBMIT_REASON.TOO_MANY_TRIES]: (waitMinutes: number) =>
            `短い時間に何度も試行されました。${waitMinutes}分後にもう一度お試しください`,
        [GUESTBOOK_SUBMIT_REASON.WALL_FULL]: () =>
            '本日はこれ以上落書きを受け付けられません。明日もう一度お試しください',
        [GUESTBOOK_SUBMIT_REASON.CONTACT]: () =>
            'リンク・電話番号・メールアドレスは残せません。削除してからもう一度お試しください',
        [GUESTBOOK_SUBMIT_REASON.BANNED_WORD]: () =>
            '使用できない言葉が含まれています。修正してからもう一度お試しください',
        [GUESTBOOK_SUBMIT_REASON.AI]: () =>
            'AIの確認の結果、この落書きは公開できません。内容を修正してからもう一度お試しください',
    },
    bannedWord: (word: string) =>
        `使用できない言葉（${word}）が含まれています。修正してからもう一度お試しください`,
};

const zh: typeof ko = {
    lead: '留下到此一游的痕迹吧。哪怕只是一句“你好！”也很好。',
    namePlaceholder: '名字',
    messagePlaceholder: '内容',
    notice: '涂鸦会在 AI 检查后公开',
    submit: '发布',
    write: '留下涂鸦',
    writerTitle: '留下涂鸦',
    writing: '正在发布涂鸦',
    close: '关闭',
    empty: '还没有涂鸦。来做第一个留言的人吧',
    published: '你的涂鸦已经上墙',
    held: '确认后会公开',
    rateLimited: '请稍后再试',
    rejected: '包含无法发布的内容。请修改后再试',
    failed: '涂鸦发布失败。请再试一次',
    loadFailed: '涂鸦加载失败',
    more: '查看更多',
    moreFailed: '更多涂鸦加载失败。请再点一次',
    report: '举报',
    reportTitle: '要举报这条涂鸦吗？',
    reportDescription: '举报累积到一定数量后，涂鸦会被隐藏',
    reported: '已举报',
    reportFailed: '举报失败。请再试一次',
    cancel: '取消',
    retry: '重试',
    wall: '涂鸦墙',
    reportOf: (name: string) => `举报 ${name} 的涂鸦`,
    reject: {
        [GUESTBOOK_SUBMIT_STATUS.RATE_LIMITED]: '请稍后再试',
        [GUESTBOOK_SUBMIT_STATUS.REJECTED]: '包含无法发布的内容。请修改后再试',
        [GUESTBOOK_SUBMIT_STATUS.FAILED]: '涂鸦发布失败。请再试一次',
    },
    rejectReason: {
        [GUESTBOOK_SUBMIT_REASON.TOO_SOON]: (waitMinutes: number) =>
            `你刚刚留过涂鸦。${waitMinutes} 分钟后可以再留一条`,
        [GUESTBOOK_SUBMIT_REASON.DAILY_LIMIT]: () =>
            `每天最多可以留 ${GUESTBOOK_RATE.POSTS_PER_DAY} 条涂鸦。请明天再来`,
        [GUESTBOOK_SUBMIT_REASON.DUPLICATE]: () => '和你已经留下的涂鸦相同。请换个内容',
        [GUESTBOOK_SUBMIT_REASON.TOO_MANY_TRIES]: (waitMinutes: number) =>
            `短时间内尝试次数过多。请在 ${waitMinutes} 分钟后再试`,
        [GUESTBOOK_SUBMIT_REASON.WALL_FULL]: () => '今天无法再接收涂鸦。请明天再来',
        [GUESTBOOK_SUBMIT_REASON.CONTACT]: () => '不能填写链接、电话号码和邮箱地址。请删除后再试',
        [GUESTBOOK_SUBMIT_REASON.BANNED_WORD]: () => '包含不能使用的词语。请修改后再试',
        [GUESTBOOK_SUBMIT_REASON.AI]: () => 'AI 检查认为这条涂鸦不适合公开。请修改后再试',
    },
    bannedWord: (word: string) => `包含不能使用的词语（${word}）。请修改后再试`,
};

/** 방명록의 문구.(docs/plan/guestbook/README.md 「화면 문구」) */
export const GUESTBOOK_WALL_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
