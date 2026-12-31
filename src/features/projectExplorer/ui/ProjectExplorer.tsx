import { Suspense } from 'react';
import Image from 'next/image';

import MarkerHeading from '@/shared/ui/markerHeading/MarkerHeading';
import { getMessages } from '@/shared/util/getMessages';

import { PROJECT_EXPLORER_MESSAGES } from '../model/projectExplorer.messages';
import type { ProjectFilterItem } from '../model/projectExplorer.types';
import { toCategoryList } from '../model/projectExplorer.utils';
import ProjectFilterGrid from './ProjectFilterGrid';
import ProjectFilterGridView from './ProjectFilterGridView';

interface OwnProps {
    items: ProjectFilterItem[];
}

/**
 * 작업 목록 페이지의 본문. 페이지 제목과, 분류로 거를 수 있는 작업 격자.
 * 머리는 소개 페이지의 첫 화면과 좌우가 반대인 짜임이다. 왼쪽에 제목과 소개 문단, 오른쪽에 색 면을 깐 캐릭터
 */
export default async function ProjectExplorer({ items }: OwnProps) {
    const messages = await getMessages(PROJECT_EXPLORER_MESSAGES);
    return (
        <section className="mx-auto flex max-w-page flex-col gap-8 px-gutter pt-6 pb-16">
            <div className="flex flex-wrap items-center gap-x-10 gap-y-8">
                <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-5">
                    <span
                        aria-hidden="true"
                        className="inline-block -rotate-6 self-start font-hand text-greeting font-bold"
                    >
                        Take a look!
                    </span>
                    <MarkerHeading as="h1" underline="primary" className="text-hero-sub">
                        ALL PROJECTS
                    </MarkerHeading>
                    <div className="flex max-w-140 flex-col gap-3 text-lead leading-relaxed text-foreground">
                        {messages.introLines.map((line) => (
                            <p key={line}>{line}</p>
                        ))}
                    </div>
                </div>

                <div className="flex min-w-0 flex-[1_1_320px] justify-center">
                    <div className="relative aspect-570/521 w-full max-w-110">
                        {/* 소개의 색 면은 보라다. 여기는 하늘색으로 두고 반대로 기울여 두 페이지를 구분한다 */}
                        <div
                            aria-hidden="true"
                            className="absolute inset-x-[8%] top-[10%] bottom-0 z-base rotate-3 rounded-blob bg-doodle-sky"
                        />
                        <Image
                            src="/images/characters/project_new.png"
                            alt={messages.characterAlt}
                            fill
                            sizes="(max-width: 920px) 100vw, 440px"
                            loading="eager"
                            className="z-raised object-contain"
                        />
                        <p
                            aria-hidden="true"
                            className="absolute top-0 left-0 z-float -rotate-6 font-hand text-note font-bold whitespace-pre-line"
                        >
                            {'Made\nby me!'}
                        </p>
                    </div>
                </div>
            </div>
            {/* 주소를 읽기 전에는 전체 목록을 그려 둔다. 미리 그린 HTML 에 카드가 다 들어 있다 */}
            <Suspense
                fallback={
                    <ProjectFilterGridView
                        items={items}
                        categories={toCategoryList(items)}
                        selected={null}
                    />
                }
            >
                <ProjectFilterGrid items={items} />
            </Suspense>
        </section>
    );
}
