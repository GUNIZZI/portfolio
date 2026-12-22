import Doodle from '@/shared/ui/doodle/Doodle';

import { USES_DOODLES } from '../model/usesDoodles.constants';

/** 「사용 도구」 배경에 흩어 놓는 낙서. `<Backdrop>` 안에 둔다 */
export default function UsesDoodles() {
    return USES_DOODLES.map((doodle) => (
        <Doodle
            key={doodle.position}
            shape={doodle.shape}
            tone={doodle.tone}
            lag={doodle.lag}
            className={doodle.position}
        />
    ));
}
