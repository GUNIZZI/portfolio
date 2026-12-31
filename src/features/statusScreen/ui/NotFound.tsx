'use client';

import { Button } from '@/shared/ui/button/button';
import LocaleLink from '@/shared/ui/localeLink/LocaleLink';
import { useMessages } from '@/shared/util/useLocale';

import { NOT_FOUND_DOODLES } from '../model/statusScreen.constants';
import { STATUS_SCREEN_MESSAGES } from '../model/statusScreen.messages';
import StatusScreen from './StatusScreen';
import StatusVisual from './StatusVisual';

/** 없는 주소에서 보이는 화면 */
export default function NotFound() {
    const messages = useMessages(STATUS_SCREEN_MESSAGES).notFound;

    return (
        <StatusScreen
            code="404"
            title="Page Not Found"
            description={messages.description}
            actions={
                <Button asChild effect="sweep" arrow="start">
                    <LocaleLink href="/">Back to Home</LocaleLink>
                </Button>
            }
            visual={
                <StatusVisual
                    src="/images/characters/notfound.png"
                    alt={messages.alt}
                    className="aspect-691/461 max-w-170"
                    sizes="(max-width: 920px) 100vw, 680px"
                    doodles={NOT_FOUND_DOODLES}
                />
            }
        />
    );
}
