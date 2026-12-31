import type { LocaleMessages } from '@/config/locale';

const ko = {
    /** 역할의 이름. 키는 COLOPHON_ROLE 의 값이다 (colophon.constants.ts) */
    roleName: {
        ME: '나',
        GPT: 'GPT',
        CLAUDE: 'Claude',
    },
};

const en: typeof ko = {
    roleName: {
        ME: 'Me',
        GPT: 'GPT',
        CLAUDE: 'Claude',
    },
};

const ja: typeof ko = {
    roleName: {
        ME: '私',
        GPT: 'GPT',
        CLAUDE: 'Claude',
    },
};

const zh: typeof ko = {
    roleName: {
        ME: '我',
        GPT: 'GPT',
        CLAUDE: 'Claude',
    },
};

/** 「제작 과정」 을 화면에 그릴 때 붙이는 문구. 글과 표의 내용은 저장소에서 읽는다 */
export const COLOPHON_ENTITY_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
