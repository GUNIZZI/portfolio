import Image from 'next/image';

import type { ProjectData } from '@/entities/project/model/project.types';
import Icon from '@/shared/ui/icon/Icon';
import LocaleLink from '@/shared/ui/localeLink/LocaleLink';
import { cn } from '@/shared/util/cn';
import { getMessages } from '@/shared/util/getMessages';
import { CONTENT_LANG } from '@/config/locale';

import { FEATURED_PROJECTS_MESSAGES } from '../model/featuredProjects.messages';
import ProjectCardFrame from './ProjectCardFrame';

interface OwnProps {
    project: ProjectData;
}

/**
 * 작업 카드. 카드 전체가 상세로 가는 링크다.
 * 글자와 이미지는 서버에서 그리고, hover 연출만 ProjectCardFrame 이 맡는다
 */
export default async function ProjectCard({ project }: OwnProps) {
    const messages = await getMessages(FEATURED_PROJECTS_MESSAGES);
    return (
        <ProjectCardFrame>
            {project.image ? (
                // 커진 썸네일이 아래 글자를 덮지 않게 이 칸에서 자른다
                <div className="overflow-hidden">
                    <Image
                        src={project.image.src}
                        alt={project.image.alt}
                        width={project.image.width}
                        height={project.image.height}
                        sizes="(max-width: 640px) 100vw, 300px"
                        className={cn(
                            'aspect-[2/1] w-full object-cover',
                            'motion-safe:group-focus-within:scale-105 motion-safe:group-hover:scale-105',
                            'transition-[scale] duration-slow ease-move',
                        )}
                    />
                </div>
            ) : (
                <div
                    role="img"
                    aria-label={messages.noImage}
                    className="flex aspect-[2/1] w-full items-center justify-center bg-linear-135 from-doodle-indigo to-brand text-caption text-brand-foreground"
                >
                    {messages.imagePlaceholder}
                </div>
            )}
            <div className="flex flex-col gap-2 px-4 pt-3.5 pb-4">
                <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-badge px-2 py-0.75 text-2xs font-semibold">
                        {project.category}
                    </span>
                    {project.periodText ? (
                        <span className="text-caption text-muted-foreground tabular-nums">
                            <span className="sr-only">{messages.period} </span>
                            {project.periodText}
                        </span>
                    ) : null}
                </div>
                <div className="flex items-center justify-between gap-2">
                    <h3 lang={CONTENT_LANG} className="text-base font-bold">
                        {project.title}
                    </h3>
                    {/*
                      카드 어디를 눌러도 상세로 간다. 링크는 하나만 두고, 보이지 않는 면(after)을 카드 전체로 넓힌다.
                      카드를 통째로 링크로 감싸면 스크린 리더가 카드 안의 글자를 전부 링크 이름으로 읽는다
                    */}
                    <LocaleLink
                        href={project.href}
                        aria-label={messages.open(project.title)}
                        className="flex p-1 after:absolute after:inset-0"
                    >
                        <Icon name="external" size={18} strokeWidth={2} />
                    </LocaleLink>
                </div>
                {project.role ? (
                    <p className="text-caption text-foreground">
                        <span className="sr-only">{messages.role} </span>
                        {project.role}
                    </p>
                ) : null}
                <p lang={CONTENT_LANG} className="text-caption text-muted-foreground">
                    {project.summary}
                </p>
            </div>
        </ProjectCardFrame>
    );
}
