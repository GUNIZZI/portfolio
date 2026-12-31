import type { LocaleMessages } from '@/config/locale';

const ko = {
    notFound: {
        description: '주소를 다시 확인하거나 홈으로 돌아가 주세요.',
        alt: '깨진 브라우저 창을 띄워 놓고 어깨를 으쓱하며 윙크하는 안경 쓴 개발자 캐릭터 일러스트',
    },
    serverError: {
        description: '페이지를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
        alt: '깨진 브라우저 창을 들고 머리를 긁적이며 갸웃하는 안경 쓴 개발자 캐릭터 일러스트',
    },
};

const en: typeof ko = {
    notFound: {
        description: 'Please check the address again or head back home.',
        alt: 'Illustration of a developer character in glasses shrugging and winking beside a broken browser window',
    },
    serverError: {
        description: 'This page failed to load. Please try again in a moment.',
        alt: 'Illustration of a developer character in glasses holding a broken browser window, scratching their head with a puzzled look',
    },
};

const ja: typeof ko = {
    notFound: {
        description: 'アドレスをもう一度確認するか、ホームへお戻りください。',
        alt: '壊れたブラウザウィンドウの横で肩をすくめてウインクする、眼鏡をかけた開発者キャラクターのイラスト',
    },
    serverError: {
        description: 'ページを読み込めませんでした。しばらくしてからもう一度お試しください。',
        alt: '壊れたブラウザウィンドウを持ち、頭をかきながら首をかしげる、眼鏡をかけた開発者キャラクターのイラスト',
    },
};

const zh: typeof ko = {
    notFound: {
        description: '请再检查一下地址，或者回到首页。',
        alt: '戴眼镜的开发者角色在破损的浏览器窗口旁耸肩眨眼的插画',
    },
    serverError: {
        description: '页面加载失败。请稍后再试。',
        alt: '戴眼镜的开发者角色拿着破损的浏览器窗口、一脸困惑地挠头的插画',
    },
};

/** 404 · 에러 화면의 문구. 제목과 버튼은 영어 그대로라 여기에 없다 */
export const STATUS_SCREEN_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
