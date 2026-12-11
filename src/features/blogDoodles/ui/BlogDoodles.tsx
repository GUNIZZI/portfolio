import Doodle from '@/shared/ui/doodle/Doodle';

import { BLOG_DOODLES } from '../model/blogDoodles.constants';

interface OwnProps {
    /** 낙서를 놓을 페이지. 목록과 상세의 자리가 다르다 */
    page: keyof typeof BLOG_DOODLES;
}

/** 블로그 목록과 상세의 배경에 흩어 놓는 낙서. `<Backdrop>` 안에 둔다 */
export default function BlogDoodles({ page }: OwnProps) {
    return BLOG_DOODLES[page].map((doodle) => (
        <Doodle
            key={doodle.position}
            shape={doodle.shape}
            tone={doodle.tone}
            lag={doodle.lag}
            className={doodle.position}
        />
    ));
}
