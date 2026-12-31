'use client';

import { useId, useState, useSyncExternalStore } from 'react';
import Script from 'next/script';

import { Ellipsis, Share2 } from 'lucide-react';

import { Button } from '@/shared/ui/button/button';
import { Dialog } from '@/shared/ui/dialog/dialog';
import BrandIcon from '@/shared/ui/icon/BrandIcon';
import { useToast } from '@/shared/ui/toast/ToastProvider';
import { useMessages } from '@/shared/util/useLocale';

import { KAKAO_SDK } from '../model/postDetail.constants';
import { POST_DETAIL_MESSAGES } from '../model/postDetail.messages';
import { toFacebookShareUrl, toXShareUrl } from '../model/postDetail.utils';
import PostShareTarget from './PostShareTarget';
import PostShareUrlField from './PostShareUrlField';

/** 아이콘만 있는 버튼. 면은 44px 원이다 */
const ICON_BUTTON_CLASS = 'size-11 items-center justify-center px-0';

/** 소제목. 모달의 제목(h2, text-lead)보다 한 단계 작다 */
const HEADING_CLASS = 'text-body font-semibold text-strong';

/** 수단의 로고 한 변의 길이(px). lucide 아이콘은 버튼의 size(md)를 따라 같은 20px 이다 */
const TARGET_ICON_SIZE = 20;

/** 카카오 JavaScript SDK 에서 공유 모달이 부르는 것. SDK 가 window.Kakao 에 둔다 */
interface KakaoSdk {
    init: (key: string) => void;
    isInitialized: () => boolean;
    Share: {
        /** 주소의 미리보기 정보를 카카오가 읽어 메시지를 만든다 */
        sendScrap: (settings: { requestUrl: string }) => unknown;
    };
}

function getKakao(): KakaoSdk | undefined {
    return (window as Window & { Kakao?: KakaoSdk }).Kakao;
}

/** 공유 시트를 지원하는지는 바뀌지 않는다. 들을 것이 없다 */
function subscribeNothing(): () => void {
    return () => undefined;
}

function readCanShare(): boolean {
    return typeof navigator.share === 'function';
}

/** 서버에서는 지원하는지 알 수 없다. 모달은 브라우저에서만 열려 미리 그린 모양은 달라지지 않는다 */
function readServerCanShare(): boolean {
    return false;
}

interface OwnProps {
    /** 공유하는 주소. 서버가 만든 글의 절대 주소다 */
    url: string;
    /** 글의 제목. X 의 글쓰기 칸과 기기 공유 시트에 넘긴다 */
    title: string;
    /** 카카오 JavaScript 키. 없으면 카카오톡 버튼을 그리지 않고 SDK 도 부르지 않는다 */
    kakaoKey?: string | undefined;
}

/**
 * 공유 버튼 1개와 그 버튼이 여는 공유 모달.
 * 모달에는 주소 칸과 수단의 줄이 있다. 수단의 순서는 카카오톡 · X · 페이스북 · 다른 앱이다.
 * 쓸 수 없는 수단만 뺀다. 주소 칸과 X · 페이스북은 늘 있다.
 * (docs/plan/blog/README.md 「공유」, wireframe.html 의 P-03)
 */
export default function PostShare({ url, title, kakaoKey }: OwnProps) {
    const messages = useMessages(POST_DETAIL_MESSAGES);
    const toast = useToast();
    const urlHeadingId = useId();
    const targetHeadingId = useId();
    const [isOpen, setIsOpen] = useState(false);
    // 지원하는지는 브라우저에서만 알 수 있다. 화면의 폭으로 가르지 않는다
    const canShare = useSyncExternalStore(subscribeNothing, readCanShare, readServerCanShare);
    // SDK 를 받는 동안에는 카카오톡 버튼을 막는다. 받는 중에 누르면 실패로 끝난다.
    // 받지 못했을 때는 버튼을 풀어 둔다. 누르면 실패 토스트가 뜬다.
    // 모달이 닫혀 있어도 남아야 해서 모달 안이 아니라 여기에 둔다
    const [isKakaoPending, setIsKakaoPending] = useState(true);

    function hndlKakaoSettled() {
        setIsKakaoPending(false);
    }

    function sendKakao() {
        if (!kakaoKey) return;
        try {
            const kakao = getKakao();
            // SDK 를 아직 받지 못했거나 받지 못한 채 끝났다
            if (!kakao) throw new Error('Kakao SDK 가 없다');
            if (!kakao.isInitialized()) {
                kakao.init(kakaoKey);
            }
            // 버전에 따라 Promise 를 낼 수 있어 거절된 것도 함께 받는다
            Promise.resolve(kakao.Share.sendScrap({ requestUrl: url })).catch(() => {
                toast.error(messages.kakaoFailed);
            });
        } catch {
            toast.error(messages.kakaoFailed);
        }
    }

    async function share() {
        try {
            await navigator.share({ title, url });
        } catch (error) {
            // 방문자가 공유 창을 닫은 것은 실패가 아니다
            if (error instanceof Error && error.name === 'AbortError') return;
            toast.error(messages.shareFailed);
        }
    }

    // 수단을 누르면 모달을 닫고 실행한다. 모달은 안을 눌렀다고 스스로 닫지 않는다.
    // 수단은 누른 그 자리에서 부른다. 공유 시트는 방문자가 누른 직후에만 열린다
    function hndlClose() {
        setIsOpen(false);
    }

    function hndlKakao() {
        setIsOpen(false);
        sendKakao();
    }

    function hndlShare() {
        setIsOpen(false);
        void share();
    }

    return (
        <div className="ml-auto flex shrink-0 items-center">
            <Dialog
                title={messages.shareTitle}
                open={isOpen}
                onOpenChange={setIsOpen}
                trigger={
                    <Button
                        variant="outlineSlim"
                        size="md"
                        aria-label={messages.share}
                        title={messages.share}
                        className={ICON_BUTTON_CLASS}
                    >
                        <Share2 aria-hidden="true" />
                    </Button>
                }
            >
                {/* 모달이 열릴 때마다 새로 그린다. 주소 칸의 복사 결과가 처음으로 돌아간다 */}
                <div className="flex min-w-0 flex-col gap-6">
                    <section className="flex flex-col gap-3">
                        <h3 id={urlHeadingId} className={HEADING_CLASS}>
                            {messages.urlHeading}
                        </h3>
                        <PostShareUrlField url={url} labelId={urlHeadingId} />
                    </section>
                    <section className="flex flex-col gap-3">
                        <h3 id={targetHeadingId} className={HEADING_CLASS}>
                            {messages.targetHeading}
                        </h3>
                        {/* 한 줄에 들지 않으면 아래 줄로 내려간다 */}
                        <ul
                            aria-labelledby={targetHeadingId}
                            className="flex flex-wrap gap-x-4 gap-y-3"
                        >
                            {kakaoKey ? (
                                <PostShareTarget
                                    label={messages.kakao}
                                    icon={<BrandIcon name="kakaotalk" size={TARGET_ICON_SIZE} />}
                                    isDisabled={isKakaoPending}
                                    hndlClick={hndlKakao}
                                />
                            ) : null}
                            <PostShareTarget
                                label={messages.x}
                                icon={<BrandIcon name="x" size={TARGET_ICON_SIZE} />}
                                href={toXShareUrl(url, title)}
                                hndlClick={hndlClose}
                            />
                            <PostShareTarget
                                label={messages.facebook}
                                icon={<BrandIcon name="facebook" size={TARGET_ICON_SIZE} />}
                                href={toFacebookShareUrl(url)}
                                hndlClick={hndlClose}
                            />
                            {canShare ? (
                                <PostShareTarget
                                    label={messages.otherApp}
                                    icon={<Ellipsis aria-hidden="true" />}
                                    hndlClick={hndlShare}
                                />
                            ) : null}
                        </ul>
                    </section>
                </div>
            </Dialog>
            {kakaoKey ? (
                // 모달 밖에 둔다. 모달을 열지 않아도 받는다.
                // 본문을 그리는 일을 막지 않게 브라우저가 한가할 때 받는다
                <Script
                    src={KAKAO_SDK.SRC}
                    integrity={KAKAO_SDK.INTEGRITY}
                    crossOrigin="anonymous"
                    strategy="lazyOnload"
                    // 받은 뒤와, 이미 받은 채로 다시 그릴 때마다 불린다
                    // (node_modules/next/dist/docs/01-app/03-api-reference/02-components/script.md 「onReady」)
                    onReady={hndlKakaoSettled}
                    // 다른 글에서 받기 시작한 SDK 가 이 글로 넘어온 뒤에 도착하면 onReady 는 불리지 않고
                    // onLoad 만 불린다. 여기서도 풀지 않으면 카카오톡 버튼이 비활성으로 남는다
                    // (node_modules/next/dist/client/script.js 의 loadScript)
                    onLoad={hndlKakaoSettled}
                    onError={hndlKakaoSettled}
                />
            ) : null}
        </div>
    );
}
