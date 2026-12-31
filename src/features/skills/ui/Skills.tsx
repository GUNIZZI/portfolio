import Image from 'next/image';

import MarkerHeading from '@/shared/ui/markerHeading/MarkerHeading';
import { getMessages } from '@/shared/util/getMessages';

import { SKILLS } from '../model/skills.constants';
import { SKILLS_MESSAGES } from '../model/skills.messages';

export default async function Skills() {
    const { subtitle } = await getMessages(SKILLS_MESSAGES);

    return (
        <div id="skills" className="flex scroll-mt-header flex-col gap-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <MarkerHeading underline="primary" underlineClassName="w-37.5">
                    MY SKILLS
                </MarkerHeading>
                <p className="text-sm font-medium">
                    {subtitle.before}
                    <span className="text-primary">{subtitle.accent}</span>
                    {subtitle.after}
                </p>
            </div>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-3">
                {SKILLS.map((skill) => (
                    <li
                        key={skill.name}
                        className="group flex flex-col items-center gap-2 rounded-xl border border-border-card bg-card px-2 py-3.5 text-caption"
                    >
                        <Image
                            src={`/images/skills/${skill.icon}.png`}
                            alt=""
                            width={44}
                            height={44}
                            className="size-11 rounded-md group-hover:animate-wiggle"
                        />
                        {skill.name}
                    </li>
                ))}
            </ul>
        </div>
    );
}
