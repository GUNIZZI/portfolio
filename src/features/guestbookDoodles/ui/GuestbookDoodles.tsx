import Doodle from '@/shared/ui/doodle/Doodle';

import { GUESTBOOK_DOODLES } from '../model/guestbookDoodles.constants';

/** 「방명록」 배경에 흩어 놓는 낙서. `<Backdrop>` 안에 둔다 */
export default function GuestbookDoodles() {
    return GUESTBOOK_DOODLES.map((doodle) => (
        <Doodle
            key={doodle.position}
            shape={doodle.shape}
            tone={doodle.tone}
            lag={doodle.lag}
            className={doodle.position}
        />
    ));
}
