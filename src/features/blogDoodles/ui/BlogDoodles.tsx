import Doodle from '@/shared/ui/doodle/Doodle';

import { BLOG_DOODLES } from '../model/blogDoodles.constants';

/** 블로그 목록의 배경에 흩어 놓는 낙서. `<Backdrop>` 안에 둔다 */
export default function BlogDoodles() {
    return BLOG_DOODLES.map((doodle) => (
        <Doodle
            key={doodle.position}
            shape={doodle.shape}
            tone={doodle.tone}
            lag={doodle.lag}
            className={doodle.position}
        />
    ));
}
