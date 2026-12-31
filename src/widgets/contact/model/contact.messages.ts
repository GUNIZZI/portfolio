import type { LocaleMessages } from '@/config/locale';

const ko = {
    /** 안내 문장. 한 칸이 한 줄이다 */
    lead: ['함께 하고 싶은 프로젝트가 있나요?', '가벼운 인사도 좋아요. 편하게 메일 주세요.'],
};

const en: typeof ko = {
    lead: [
        'Have a project you would like to build together?',
        'A quick hello is welcome too. Feel free to email me.',
    ],
};

const ja: typeof ko = {
    lead: [
        '一緒に進めたいプロジェクトはありますか？',
        '気軽なあいさつも歓迎です。お気軽にメールください。',
    ],
};

const zh: typeof ko = {
    lead: ['有想一起做的项目吗？', '只是打个招呼也欢迎。请随时给我发邮件。'],
};

/** 연락 섹션의 문구 */
export const CONTACT_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
