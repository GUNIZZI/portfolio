import { GUESTBOOK_RATE } from '@/entities/guestbook/model/guestbook.constants';
import { GUESTBOOK_SUBMIT_REASON } from '@/entities/guestbook/model/guestbook.types';
import { DOODLE_FILTER_ID, type DoodleShape } from '@/shared/ui/doodle/doodle.constants';

/** 화면 문구.(docs/plan/guestbook/README.md 「화면 문구」) */
export const WALL_MESSAGE = {
    LEAD: '들렀다 간 흔적을 남겨 주세요. “안녕!” 한마디도 좋아요.',
    NAME_PLACEHOLDER: '이름',
    MESSAGE_PLACEHOLDER: '남길 말',
    NOTICE: 'AI가 내용을 확인한 뒤 낙서가 공개됩니다',
    SUBMIT: '남기기',
    WRITE: '낙서 남기기',
    WRITER_TITLE: '낙서 남기기',
    WRITING: '낙서를 남기는 중이에요',
    CLOSE: '닫기',
    EMPTY: '아직 낙서가 없어요. 첫 낙서를 남겨 주세요',
    PUBLISHED: '낙서를 남겼어요',
    HELD: '확인한 뒤에 공개할게요',
    RATE_LIMITED: '잠시 뒤에 다시 남겨 주세요',
    REJECTED: '남길 수 없는 내용이 있어요. 고친 뒤에 다시 남겨 주세요',
    FAILED: '낙서를 남기지 못했어요. 다시 시도해 주세요',
    LOAD_FAILED: '낙서를 불러오지 못했어요',
    MORE: '더 보기',
    MORE_FAILED: '낙서를 더 불러오지 못했어요. 다시 눌러 주세요',
    REPORT: '신고',
    REPORT_TITLE: '이 낙서를 신고할까요?',
    REPORT_DESCRIPTION: '신고가 쌓이면 낙서를 숨깁니다',
    REPORTED: '신고했어요',
    REPORT_FAILED: '신고하지 못했어요. 다시 시도해 주세요',
} as const;

/**
 * 낙서를 받지 않은 이유마다의 문구. 무엇을 고치거나 언제 다시 오면 되는지 적는다.
 * 뭉뚱그린 문구 2개로는 무엇이 문제인지 알 수 없었다.(2026-12-03 사용자 결정)
 * 이유가 없는 결과에는 WALL_MESSAGE 의 RATE_LIMITED · REJECTED 를 쓴다
 * @param waitMinutes - 다시 남길 수 있을 때까지 남은 시간(분)
 */
export const REJECT_REASON_MESSAGE = {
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
} as const;

/** 금칙어로 받지 않았을 때, 걸린 낱말을 알리는 문구.(2026-12-29 사용자 결정) */
export function toBannedWordMessage(word: string): string {
    return `쓸 수 없는 말(${word})이 들어 있어요. 고친 뒤에 다시 남겨 주세요`;
}

/**
 * 낙서의 글자색. 낙서 벽의 글만 글자색 4계층 밖의 색을 쓴다.
 * (docs/theme.md 1.3절, docs/plan/guestbook/README.md 요구사항 12)
 */
export const NOTE_COLOR_CLASSES = [
    'text-graffiti-sky',
    'text-graffiti-violet',
    'text-graffiti-yellow',
    'text-graffiti-indigo',
    'text-strong',
] as const;

/** 낙서의 기울기. 글을 읽을 수 있는 범위에서 고른다 */
export const NOTE_ROTATE_CLASSES = [
    '-rotate-8',
    '-rotate-6',
    '-rotate-3',
    '-rotate-2',
    'rotate-1',
    'rotate-3',
    'rotate-6',
    'rotate-8',
] as const;

/**
 * 낙서가 차지할 수 있는 가장 넓은 폭. 이보다 긴 글은 줄을 바꾼다. 앞의 값은 좁은 화면, md: 는 넓은 화면이다.
 * 짧은 글은 글의 폭만큼만 차지한다.
 */
export const NOTE_WIDTH_CLASS = {
    // 큰 글씨는 6자까지 한 줄에 들어가게 넓게 둔다. 좁으면 낱말의 가운데에서 줄이 바뀐다
    lg: '[--note-w:92%] md:[--note-w:44%]',
    md: '[--note-w:80%] md:[--note-w:34%]',
    sm: '[--note-w:88%] md:[--note-w:35%]',
} as const;

/**
 * 낙서를 벽에 놓을 때 쓰는 값. 길이는 px 이다.
 * 낙서의 실제 크기를 재서 서로 겹치지 않는 자리에 놓는다.(2026-12-03 사용자 결정, model/guestbookWall.utils.ts 의 toWallLayout)
 */
export const WALL_LAYOUT = {
    /** 낙서와 낙서 사이에 비워 두는 틈 */
    GAP: 16,
    /** 가로 자리를 고를 때 id 에서 고르는 후보의 수. 여기에 이미 놓인 낙서의 옆자리를 더해 견준다 */
    X_CANDIDATES: 8,
    /** 고른 자리에서 아래로 더 내리는 길이의 최댓값. 낙서의 윗선이 줄처럼 맞지 않게 한다 */
    DROP_MAX: 36,
    /** 크기를 재기 전에 벽의 높이로 잡아 두는, 낙서 1건의 높이(rem) */
    FALLBACK_STEP_REM: 5,
} as const;

/** 그림이 글의 어느 쪽에 붙는가 */
export type NoteDoodleSide = 'top' | 'bottom' | 'left' | 'right';

/**
 * 낙서의 글 곁에 붙는 그림과 그 그림이 놓일 수 있는 쪽. 글만 있으면 벽이 심심해 일부 낙서에 붙인다.
 * 방문자가 고르지 않고 낙서의 id 에서 고른다. 저장하지 않는다.(2026-12-04 사용자 결정)
 * 왕관은 글 위에, 붓 자국과 태그는 밑줄처럼 글 아래에 둔다. 나머지는 글의 옆에 둔다.
 * 글 옆에 두면 글자로 읽히는 모양은 쓰지 않는다. 동그라미(ring) · 소용돌이(spiral) · 가위표(cross) · 코드 기호(code · braces)다.
 */
export const NOTE_DOODLES = [
    { shape: 'crown', sides: ['top'] },
    { shape: 'drip', sides: ['bottom'] },
    { shape: 'tag', sides: ['bottom'] },
    { shape: 'star', sides: ['left', 'right'] },
    { shape: 'bolt', sides: ['left', 'right'] },
    { shape: 'arrow', sides: ['left'] },
    { shape: 'splatter', sides: ['left', 'right'] },
    { shape: 'bang', sides: ['right'] },
] as const satisfies readonly { shape: DoodleShape; sides: readonly NoteDoodleSide[] }[];

/** 낙서 몇 건 가운데 1건에 그림을 붙이는가. 모두 붙이면 오히려 규칙으로 보인다 */
export const NOTE_DOODLE_EVERY = 3;

/** 그림이 붙는 쪽마다 글과 그림을 늘어놓는 방법. 그림이 글의 뒤에 오는 쪽은 순서를 뒤집는다 */
export const NOTE_DOODLE_LAYOUT_CLASS: Record<NoteDoodleSide, string> = {
    top: 'flex flex-col items-center',
    bottom: 'flex flex-col-reverse items-center',
    left: 'flex items-center gap-2',
    right: 'flex flex-row-reverse items-center gap-2',
};

/** 옆에 붙는 그림이 글의 위쪽 모서리와 아래쪽 모서리 가운데 어디에 맞춰지는가 */
export const NOTE_DOODLE_ALIGN_CLASSES = ['self-start', 'self-end'] as const;

/** 글의 크기 3단계. 글이 짧을수록 크게 적는다 */
export const NOTE_SIZE_CLASS = {
    lg: 'text-graffiti-lg',
    md: 'text-graffiti-md',
    sm: 'text-graffiti-sm',
} as const;
export type NoteSize = keyof typeof NOTE_SIZE_CLASS;

/** 크기를 가르는 글자 수. 이 수까지는 그 크기로 적는다 */
export const NOTE_SIZE_MAX_LENGTH = { lg: 6, md: 16 } as const;

/**
 * 배경 낙서와 같은 붓 질감을 글에 입힌다. 필터는 Backdrop 이 페이지에 한 번 넣어 둔다.
 * (src/shared/ui/doodle/DoodleFilter.tsx)
 */
export const NOTE_BRUSH_CLASS = `[filter:url(#${DOODLE_FILTER_ID})]`;

/** 「낙서 남기기」 버튼의 바탕에 긋는 붓질 1번. 200×80 칸에 그린다 */
interface WriterStroke {
    /** 획의 가운데 높이 */
    y: number;
    /** 끝나는 쪽이 처지는 정도 */
    tilt: number;
    /** 가운데가 휘는 정도 */
    bow: number;
    /** 몸통의 굵기 */
    width: number;
    /** 몸통이 시작하고 끝나는 가로 자리. from 이 더 크면 오른쪽에서 왼쪽으로 긋는다 */
    from: number;
    to: number;
    toneClass: string;
    /** 마우스를 올리거나 초점을 줄 때 그어지는 획인가. 아니면 늘 칠해져 있다 */
    isOver: boolean;
}

/**
 * 붓질은 3겹이다.(2026-12-04 사용자 결정)
 * 1. 맨 아래의 보라색 1획. 먼저 칠한 색이 연두색의 아래쪽과 오른쪽 끝으로 삐져나온다
 * 2. 그 위의 연두색 2획. 버튼의 바탕이다
 * 3. 마우스를 올리거나 초점을 주면 그 위를 다시 긋는 보라색 2획. 연두색보다 조금 좁아 가장자리에 연두색이 남는다
 * 보라색은 페이지 전환의 붓질과 같은 색이다. 페이지 전환처럼 획마다 긋는 방향이 번갈아 바뀐다
 */
const WRITER_STROKES: readonly WriterStroke[] = [
    {
        y: 70,
        tilt: -18,
        bow: 0,
        width: 28,
        from: 36,
        to: 204,
        toneClass: 'stroke-brush-violet',
        isOver: false,
    },
    {
        y: 24,
        tilt: 3,
        bow: -4,
        width: 36,
        from: 10,
        to: 192,
        toneClass: 'stroke-primary',
        isOver: false,
    },
    {
        y: 54,
        tilt: 3,
        bow: 4,
        width: 34,
        from: 188,
        to: 6,
        toneClass: 'stroke-primary',
        isOver: false,
    },
    {
        y: 25,
        tilt: 2,
        bow: -3,
        width: 32,
        from: 14,
        to: 188,
        toneClass: 'stroke-doodle-violet',
        isOver: true,
    },
    {
        y: 54,
        tilt: 2,
        bow: 3,
        width: 30,
        from: 184,
        to: 12,
        toneClass: 'stroke-doodle-violet',
        isOver: true,
    },
];

/** 획 하나의 붓털 수. 몸통보다 조금 넓게 퍼지고 양 끝으로 삐져나온다 */
const WRITER_BRISTLE_COUNT = 9;

/** 씨앗이 같으면 늘 같은 값(0 이상 1 미만)을 차례로 낸다. 서버와 브라우저가 같은 모양을 그린다 */
function createRandom(seed: number): () => number {
    let state = seed;
    return () => {
        state = (state * 1664525 + 1013904223) % 4294967296;
        return state / 4294967296;
    };
}

const writerRandom = createRandom(11);

/** 붓질마다의 몸통과 붓털. order 는 덧칠하는 획 가운데 몇 번째로 긋는가다 */
export const WRITER_BRUSHES = WRITER_STROKES.map((stroke, strokeIndex) => {
    const direction = stroke.to > stroke.from ? 1 : -1;
    const toPath = (offset: number, from: number, to: number) =>
        `M${from} ${stroke.y + offset} Q${(from + to) / 2} ${stroke.y + offset + stroke.bow} ${to} ${stroke.y + offset + stroke.tilt}`;
    const gap = (stroke.width + 6) / (WRITER_BRISTLE_COUNT - 1);
    return {
        key: `writer-stroke-${strokeIndex}`,
        toneClass: stroke.toneClass,
        isOver: stroke.isOver,
        order: WRITER_STROKES.slice(0, strokeIndex).filter((item) => item.isOver).length,
        d: toPath(0, stroke.from, stroke.to),
        width: stroke.width,
        bristles: Array.from({ length: WRITER_BRISTLE_COUNT }, (_, index) => ({
            key: `writer-bristle-${strokeIndex}-${index}`,
            // 붓털마다 양 끝이 들쭉날쭉하게 나간다
            d: toPath(
                (index - (WRITER_BRISTLE_COUNT - 1) / 2) * gap,
                Math.round(stroke.from - direction * (4 + writerRandom() * 14)),
                Math.round(stroke.to + direction * (4 + writerRandom() * 14)),
            ),
            width: Math.round((1 + writerRandom() * 2.5) * 10) / 10,
            /** 다른 붓털보다 늦는 정도(0~1). 붓털마다 달라 획의 끝이 가지런하지 않다 */
            lag: Math.round(writerRandom() * 100) / 100,
        })),
    };
});
