import MarkerHeading from '@/shared/ui/markerHeading/MarkerHeading';

import { USES_TITLE } from '../model/uses.constants';

interface OwnProps {
    /** 한 줄 소개. 페이지가 entity uses 에서 읽어 넘긴다 */
    summary: string;
}

/** 페이지의 머리. 제목과 한 줄 소개만 둔다 */
export default function UsesIntro({ summary }: OwnProps) {
    return (
        <section className="mx-auto flex max-w-page flex-col gap-6 px-gutter pt-10">
            <MarkerHeading
                as="h1"
                underline="brand"
                className="text-hero-sub"
                underlineClassName="w-60 md:w-80"
            >
                {USES_TITLE}
            </MarkerHeading>
            <p className="text-lead leading-relaxed text-foreground">{summary}</p>
        </section>
    );
}
