import { COMMENT_RATE } from '@/entities/comment/model/comment.constants';
import {
    COMMENT_REMOVED,
    COMMENT_SUBMIT_REASON,
    COMMENT_SUBMIT_STATUS,
} from '@/entities/comment/model/comment.types';
import type { LocaleMessages } from '@/config/locale';

const ko = {
    title: '댓글',
    namePlaceholder: '이름',
    passwordPlaceholder: '비밀번호',
    messagePlaceholder: '댓글을 남겨 주세요',
    notice: 'AI가 내용을 확인한 뒤 댓글이 공개됩니다. 댓글을 삭제할 때는 비밀번호가 필요합니다.',
    submit: '등록',
    reply: '답글',
    delete: '삭제',
    report: '신고',
    cancel: '취소',
    close: '닫기',
    empty: '아직 댓글이 없습니다.',
    loadFailed: '댓글을 불러오지 못했습니다.',
    retry: '다시 시도',
    published: '댓글을 남겼습니다.',
    held: '관리자가 확인한 뒤에 공개됩니다.',
    rateLimited: '잠시 뒤에 다시 남겨 주세요.',
    rejected: '남길 수 없는 내용이 있습니다. 고친 뒤에 다시 남겨 주세요.',
    failed: '댓글을 남기지 못했습니다. 다시 시도해 주세요.',
    deleteTitle: '댓글을 삭제할까요?',
    deleteDescription: '남길 때 적은 비밀번호를 입력해 주세요.',
    deleteWrongPassword: '비밀번호가 맞지 않습니다.',
    deleteNotFound: '이미 삭제된 댓글입니다.',
    deleteFailed: '댓글을 삭제하지 못했습니다. 다시 시도해 주세요.',
    deleted: '댓글을 삭제했습니다.',
    reportTitle: '이 댓글을 신고할까요?',
    reportDescription: '신고가 쌓이면 댓글을 숨깁니다.',
    reported: '신고했습니다.',
    reportFailed: '신고하지 못했습니다. 다시 시도해 주세요.',
    /** 버튼의 이름. 누구의 댓글인지 함께 읽어 준다 */
    replyTo: (name: string) => `${name}의 댓글에 답글`,
    deleteOf: (name: string) => `${name}의 댓글 삭제`,
    reportOf: (name: string) => `${name}의 댓글 신고`,
    /** 곳만 남은 댓글의 자리에 적는 문구.(docs/plan/comment/README.md 요구사항 8) */
    removed: {
        [COMMENT_REMOVED.DELETED]: '삭제된 댓글입니다.',
        [COMMENT_REMOVED.HIDDEN]: '관리자가 숨긴 댓글입니다.',
    },
    /** 이유를 받지 못했을 때 폼 아래에 적는 문구 */
    reject: {
        [COMMENT_SUBMIT_STATUS.RATE_LIMITED]: '잠시 뒤에 다시 남겨 주세요.',
        [COMMENT_SUBMIT_STATUS.REJECTED]:
            '남길 수 없는 내용이 있습니다. 고친 뒤에 다시 남겨 주세요.',
        [COMMENT_SUBMIT_STATUS.FAILED]: '댓글을 남기지 못했습니다. 다시 시도해 주세요.',
    },
    /**
     * 댓글을 받지 않은 이유마다의 문구. 방명록의 이유를 합니다체로 옮겼다.(docs/plan/comment/README.md P-02)
     * waitMinutes 는 다시 남길 수 있을 때까지 남은 시간(분)이다
     */
    rejectReason: {
        [COMMENT_SUBMIT_REASON.TOO_SOON]: (waitMinutes: number) =>
            `방금 댓글을 남겼습니다. ${waitMinutes}분 뒤에 다시 남길 수 있습니다.`,
        [COMMENT_SUBMIT_REASON.DAILY_LIMIT]: () =>
            `댓글은 하루에 ${COMMENT_RATE.POSTS_PER_DAY}번까지 남길 수 있습니다. 내일 다시 남겨 주세요.`,
        [COMMENT_SUBMIT_REASON.DUPLICATE]: () =>
            '이미 같은 내용의 댓글을 남겼습니다. 내용을 바꿔 주세요.',
        [COMMENT_SUBMIT_REASON.TOO_MANY_TRIES]: (waitMinutes: number) =>
            `짧은 시간에 여러 번 시도했습니다. ${waitMinutes}분 뒤에 다시 남겨 주세요.`,
        [COMMENT_SUBMIT_REASON.TOTAL_LIMIT]: () =>
            '오늘은 댓글을 더 받지 못합니다. 내일 다시 남겨 주세요.',
        [COMMENT_SUBMIT_REASON.CONTACT]: () =>
            '링크 · 전화번호 · 메일 주소는 남길 수 없습니다. 지우고 다시 남겨 주세요.',
        [COMMENT_SUBMIT_REASON.BANNED_WORD]: () =>
            '쓸 수 없는 말이 들어 있습니다. 고친 뒤에 다시 남겨 주세요.',
        [COMMENT_SUBMIT_REASON.AI]: () =>
            'AI 검토 결과 이 댓글은 공개할 수 없습니다. 내용을 수정한 뒤 다시 남겨 주세요.',
        [COMMENT_SUBMIT_REASON.PARENT_GONE]: () => '답글을 달려는 댓글을 찾을 수 없습니다.',
    },
    /** 금칙어로 받지 않았을 때, 걸린 낱말을 알리는 문구.(2026-12-29 사용자 결정) */
    bannedWord: (word: string) =>
        `사용할 수 없는 단어(${word})가 있습니다. 수정한 뒤에 다시 남겨 주세요.`,
    /** 비밀번호를 여러 번 틀렸을 때의 문구 */
    deleteWait: (waitMinutes: number) =>
        `비밀번호를 여러 번 틀렸습니다. ${waitMinutes}분 뒤에 다시 시도해 주세요.`,
};

const en: typeof ko = {
    title: 'Comments',
    namePlaceholder: 'Name',
    passwordPlaceholder: 'Password',
    messagePlaceholder: 'Leave a comment',
    notice: 'Comments are published after an AI check. You need the password to delete your comment.',
    submit: 'Post',
    reply: 'Reply',
    delete: 'Delete',
    report: 'Report',
    cancel: 'Cancel',
    close: 'Close',
    empty: 'No comments yet.',
    loadFailed: 'Comments failed to load.',
    retry: 'Try again',
    published: 'Your comment has been posted.',
    held: 'It will be published after the admin reviews it.',
    rateLimited: 'Please try again in a little while.',
    rejected: 'Some of this content cannot be posted. Please edit it and try again.',
    failed: 'Your comment could not be posted. Please try again.',
    deleteTitle: 'Delete this comment?',
    deleteDescription: 'Enter the password you set when you posted it.',
    deleteWrongPassword: 'The password does not match.',
    deleteNotFound: 'This comment has already been deleted.',
    deleteFailed: 'The comment could not be deleted. Please try again.',
    deleted: 'The comment has been deleted.',
    reportTitle: 'Report this comment?',
    reportDescription: 'Comments are hidden once enough reports come in.',
    reported: 'Reported.',
    reportFailed: 'The report could not be sent. Please try again.',
    replyTo: (name: string) => `Reply to ${name}'s comment`,
    deleteOf: (name: string) => `Delete ${name}'s comment`,
    reportOf: (name: string) => `Report ${name}'s comment`,
    removed: {
        [COMMENT_REMOVED.DELETED]: 'This comment was deleted.',
        [COMMENT_REMOVED.HIDDEN]: 'This comment was hidden by the admin.',
    },
    reject: {
        [COMMENT_SUBMIT_STATUS.RATE_LIMITED]: 'Please try again in a little while.',
        [COMMENT_SUBMIT_STATUS.REJECTED]:
            'Some of this content cannot be posted. Please edit it and try again.',
        [COMMENT_SUBMIT_STATUS.FAILED]: 'Your comment could not be posted. Please try again.',
    },
    rejectReason: {
        [COMMENT_SUBMIT_REASON.TOO_SOON]: (waitMinutes: number) =>
            `You just posted a comment. You can post again in ${waitMinutes} min.`,
        [COMMENT_SUBMIT_REASON.DAILY_LIMIT]: () =>
            `You can post up to ${COMMENT_RATE.POSTS_PER_DAY} comments a day. Please come back tomorrow.`,
        [COMMENT_SUBMIT_REASON.DUPLICATE]: () =>
            'You already posted the same comment. Please change the text.',
        [COMMENT_SUBMIT_REASON.TOO_MANY_TRIES]: (waitMinutes: number) =>
            `Too many attempts in a short time. Please try again in ${waitMinutes} min.`,
        [COMMENT_SUBMIT_REASON.TOTAL_LIMIT]: () =>
            'No more comments can be accepted today. Please come back tomorrow.',
        [COMMENT_SUBMIT_REASON.CONTACT]: () =>
            'Links, phone numbers, and email addresses are not allowed. Please remove them and try again.',
        [COMMENT_SUBMIT_REASON.BANNED_WORD]: () =>
            'This contains a word that is not allowed. Please edit it and try again.',
        [COMMENT_SUBMIT_REASON.AI]: () =>
            'The AI review found that this comment cannot be published. Please edit it and try again.',
        [COMMENT_SUBMIT_REASON.PARENT_GONE]: () =>
            'The comment you are replying to could not be found.',
    },
    bannedWord: (word: string) =>
        `This contains a word that is not allowed (${word}). Please edit it and try again.`,
    deleteWait: (waitMinutes: number) =>
        `Too many wrong passwords. Please try again in ${waitMinutes} min.`,
};

const ja: typeof ko = {
    title: 'コメント',
    namePlaceholder: '名前',
    passwordPlaceholder: 'パスワード',
    messagePlaceholder: 'コメントを残してください',
    notice: 'AIが内容を確認したあと、コメントが公開されます。コメントを削除するにはパスワードが必要です。',
    submit: '投稿',
    reply: '返信',
    delete: '削除',
    report: '通報',
    cancel: 'キャンセル',
    close: '閉じる',
    empty: 'コメントはまだありません。',
    loadFailed: 'コメントを読み込めませんでした。',
    retry: '再試行',
    published: 'コメントを投稿しました。',
    held: '管理者が確認したあとに公開されます。',
    rateLimited: 'しばらくしてからもう一度お試しください。',
    rejected: '投稿できない内容が含まれています。修正してからもう一度お試しください。',
    failed: 'コメントを投稿できませんでした。もう一度お試しください。',
    deleteTitle: 'コメントを削除しますか？',
    deleteDescription: '投稿時に入力したパスワードを入力してください。',
    deleteWrongPassword: 'パスワードが一致しません。',
    deleteNotFound: 'すでに削除されたコメントです。',
    deleteFailed: 'コメントを削除できませんでした。もう一度お試しください。',
    deleted: 'コメントを削除しました。',
    reportTitle: 'このコメントを通報しますか？',
    reportDescription: '通報が重なるとコメントを非表示にします。',
    reported: '通報しました。',
    reportFailed: '通報できませんでした。もう一度お試しください。',
    replyTo: (name: string) => `${name}さんのコメントに返信`,
    deleteOf: (name: string) => `${name}さんのコメントを削除`,
    reportOf: (name: string) => `${name}さんのコメントを通報`,
    removed: {
        [COMMENT_REMOVED.DELETED]: '削除されたコメントです。',
        [COMMENT_REMOVED.HIDDEN]: '管理者が非表示にしたコメントです。',
    },
    reject: {
        [COMMENT_SUBMIT_STATUS.RATE_LIMITED]: 'しばらくしてからもう一度お試しください。',
        [COMMENT_SUBMIT_STATUS.REJECTED]:
            '投稿できない内容が含まれています。修正してからもう一度お試しください。',
        [COMMENT_SUBMIT_STATUS.FAILED]: 'コメントを投稿できませんでした。もう一度お試しください。',
    },
    rejectReason: {
        [COMMENT_SUBMIT_REASON.TOO_SOON]: (waitMinutes: number) =>
            `コメントを投稿したばかりです。${waitMinutes}分後にもう一度投稿できます。`,
        [COMMENT_SUBMIT_REASON.DAILY_LIMIT]: () =>
            `コメントは1日に${COMMENT_RATE.POSTS_PER_DAY}回まで投稿できます。明日もう一度お試しください。`,
        [COMMENT_SUBMIT_REASON.DUPLICATE]: () =>
            'すでに同じ内容のコメントを投稿しています。内容を変えてください。',
        [COMMENT_SUBMIT_REASON.TOO_MANY_TRIES]: (waitMinutes: number) =>
            `短い時間に何度も試行されました。${waitMinutes}分後にもう一度お試しください。`,
        [COMMENT_SUBMIT_REASON.TOTAL_LIMIT]: () =>
            '本日はこれ以上コメントを受け付けられません。明日もう一度お試しください。',
        [COMMENT_SUBMIT_REASON.CONTACT]: () =>
            'リンク・電話番号・メールアドレスは投稿できません。削除してからもう一度お試しください。',
        [COMMENT_SUBMIT_REASON.BANNED_WORD]: () =>
            '使用できない言葉が含まれています。修正してからもう一度お試しください。',
        [COMMENT_SUBMIT_REASON.AI]: () =>
            'AIの確認の結果、このコメントは公開できません。内容を修正してからもう一度お試しください。',
        [COMMENT_SUBMIT_REASON.PARENT_GONE]: () => '返信先のコメントが見つかりません。',
    },
    bannedWord: (word: string) =>
        `使用できない言葉（${word}）が含まれています。修正してからもう一度お試しください。`,
    deleteWait: (waitMinutes: number) =>
        `パスワードを何度も間違えました。${waitMinutes}分後にもう一度お試しください。`,
};

const zh: typeof ko = {
    title: '评论',
    namePlaceholder: '名字',
    passwordPlaceholder: '密码',
    messagePlaceholder: '写下你的评论',
    notice: '评论会在 AI 检查后公开。删除评论时需要输入密码。',
    submit: '发布',
    reply: '回复',
    delete: '删除',
    report: '举报',
    cancel: '取消',
    close: '关闭',
    empty: '还没有评论。',
    loadFailed: '评论加载失败。',
    retry: '重试',
    published: '评论已发布。',
    held: '管理员确认后会公开。',
    rateLimited: '请稍后再试。',
    rejected: '包含无法发布的内容。请修改后再试。',
    failed: '评论发布失败。请再试一次。',
    deleteTitle: '要删除这条评论吗？',
    deleteDescription: '请输入发布评论时设置的密码。',
    deleteWrongPassword: '密码不正确。',
    deleteNotFound: '这条评论已经被删除。',
    deleteFailed: '评论删除失败。请再试一次。',
    deleted: '评论已删除。',
    reportTitle: '要举报这条评论吗？',
    reportDescription: '举报累积到一定数量后，评论会被隐藏。',
    reported: '已举报。',
    reportFailed: '举报失败。请再试一次。',
    replyTo: (name: string) => `回复 ${name} 的评论`,
    deleteOf: (name: string) => `删除 ${name} 的评论`,
    reportOf: (name: string) => `举报 ${name} 的评论`,
    removed: {
        [COMMENT_REMOVED.DELETED]: '这条评论已被删除。',
        [COMMENT_REMOVED.HIDDEN]: '这条评论已被管理员隐藏。',
    },
    reject: {
        [COMMENT_SUBMIT_STATUS.RATE_LIMITED]: '请稍后再试。',
        [COMMENT_SUBMIT_STATUS.REJECTED]: '包含无法发布的内容。请修改后再试。',
        [COMMENT_SUBMIT_STATUS.FAILED]: '评论发布失败。请再试一次。',
    },
    rejectReason: {
        [COMMENT_SUBMIT_REASON.TOO_SOON]: (waitMinutes: number) =>
            `你刚刚发布过评论。${waitMinutes} 分钟后可以再次发布。`,
        [COMMENT_SUBMIT_REASON.DAILY_LIMIT]: () =>
            `每天最多可以发布 ${COMMENT_RATE.POSTS_PER_DAY} 条评论。请明天再来。`,
        [COMMENT_SUBMIT_REASON.DUPLICATE]: () => '你已经发布过相同的评论。请修改内容。',
        [COMMENT_SUBMIT_REASON.TOO_MANY_TRIES]: (waitMinutes: number) =>
            `短时间内尝试次数过多。请在 ${waitMinutes} 分钟后再试。`,
        [COMMENT_SUBMIT_REASON.TOTAL_LIMIT]: () => '今天无法再接收评论。请明天再来。',
        [COMMENT_SUBMIT_REASON.CONTACT]: () => '不能填写链接、电话号码和邮箱地址。请删除后再试。',
        [COMMENT_SUBMIT_REASON.BANNED_WORD]: () => '包含不能使用的词语。请修改后再试。',
        [COMMENT_SUBMIT_REASON.AI]: () => 'AI 检查认为这条评论不适合公开。请修改后再试。',
        [COMMENT_SUBMIT_REASON.PARENT_GONE]: () => '找不到你要回复的评论。',
    },
    bannedWord: (word: string) => `包含不能使用的词语（${word}）。请修改后再试。`,
    deleteWait: (waitMinutes: number) => `密码输错次数过多。请在 ${waitMinutes} 分钟后再试。`,
};

/** 댓글 영역의 문구. 글 상세 · 작업 상세와 같은 합니다체다.(docs/plan/comment/README.md 「화면 문구」) */
export const COMMENT_THREAD_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
