import type { DoodleShape, DoodleTone } from '@/shared/ui/doodle/doodle.constants';

/** 블로그의 목록이 띄우는 문구.(docs/plan/blog/README.md 「화면 문구」) */
export const POST_EXPLORER_TEXT = {
    /** 공개한 글이 하나도 없을 때 */
    EMPTY: '아직 글이 없습니다.',
    /** 고른 출처와 태그에 맞는 글이 없을 때 */
    NO_MATCH: '조건에 맞는 글이 없습니다.',
    /** 글 줄의 좋아요 수 앞에서 스크린 리더에만 읽어 주는 이름 */
    LIKE_COUNT: '좋아요',
} as const;

/** 글 줄의 낙서로 고를 모양. 작게 그려도 알아볼 수 있는 것만 둔다 */
export const ROW_DOODLE_SHAPES = [
    'crown',
    'star',
    'bolt',
    'cross',
    'arrow',
    'spiral',
    'ring',
    'bang',
    'code',
    'braces',
    'splatter',
] as const satisfies readonly DoodleShape[];

/** 글 줄의 낙서로 고를 색. 바랜 색(quiet)은 카드 위에서 보이지 않아 뺀다 */
export const ROW_DOODLE_TONES = [
    'sky',
    'violet',
    'yellow',
] as const satisfies readonly DoodleTone[];

/** 글 줄에 낙서를 두지 않는 비율(%). 글 10건에 3건꼴로 낙서가 없다 */
export const ROW_DOODLE_SKIP_PERCENT = 30;

/** 글 줄의 낙서로 고를 기울기 */
export const ROW_DOODLE_ROTATE_CLASSES = [
    '-rotate-12',
    '-rotate-6',
    'rotate-3',
    'rotate-6',
    'rotate-12',
] as const;

/** 글 줄의 낙서로 고를 크기 */
export const ROW_DOODLE_SIZE_CLASSES = ['w-10', 'w-12', 'w-14'] as const;

/**
 * 글 줄의 낙서로 고를 자리. 줄의 오른쪽 아래에 띄운 칸 안에서 가로 3곳 × 세로 2곳이다.
 * 칸은 자리를 차지하지 않아 글과 겹칠 수 있다
 */
export const ROW_DOODLE_PLACE_CLASSES = [
    'self-start justify-self-start',
    'self-start justify-self-center',
    'self-start justify-self-end',
    'self-end justify-self-start',
    'self-end justify-self-center',
    'self-end justify-self-end',
] as const;

/** 제목 아래 밑줄로 고를 모양. 120×10 칸에 그린 선이다 */
export const ROW_UNDERLINE_PATHS = [
    // 완만한 물결
    'M3 6 C 22 2, 38 9, 58 5 S 98 3, 117 6',
    // 한 번에 그은 선. 끝이 살짝 올라간다
    'M3 7 C 40 4, 80 6, 117 3',
    // 잔물결
    'M3 5 Q 13 1, 22 5 T 41 5 T 60 5 T 79 5 T 98 5 T 117 5',
    // 갔다가 되돌아온 두 줄
    'M3 3 C 40 1, 85 2, 116 4 C 80 6, 45 7, 14 8',
    // 끝에서 고리를 그린다
    'M3 6 C 35 3, 70 7, 98 5 C 108 4, 110 1, 104 2 C 99 3, 104 8, 117 6',
] as const;

/** 제목 아래 밑줄로 고를 길이 */
export const ROW_UNDERLINE_WIDTH_CLASSES = ['w-14', 'w-20', 'w-28', 'w-36', 'w-44'] as const;
