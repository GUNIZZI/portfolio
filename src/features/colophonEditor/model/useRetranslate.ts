'use client';

import { useTransition } from 'react';

import { retranslateColophonSectionAction } from '@/entities/colophon/actions/colophon.actions';
import type { ColophonSection } from '@/entities/colophon/model/colophon.constants';
import { useToast } from '@/shared/ui/toast/ToastProvider';
import { withObjectParticle } from '@/shared/util/josa';

import { EDITOR_MESSAGE, SECTION_LABEL } from './colophonEditor.constants';

interface Retranslate {
    isRetranslating: boolean;
    /** 섹션을 모든 언어로 다시 번역한다. 끝나면 화면이 번역 상태를 다시 읽는다 */
    hndlRetranslate: () => void;
}

/**
 * 섹션 하나를 다시 번역하는 버튼의 상태. 저장해 둔 원문으로 번역한다. 폼에서 고치는 중인 값은 쓰지 않는다.
 * 언어마다의 결과는 번역 상태에 나온다. 토스트는 번역을 돌렸는지만 알린다
 */
export function useRetranslate(section: ColophonSection): Retranslate {
    const [isRetranslating, startTransition] = useTransition();
    const toast = useToast();

    function hndlRetranslate() {
        if (isRetranslating) return;

        startTransition(async () => {
            const isDone = await retranslateColophonSectionAction(section);
            if (isDone) {
                toast.success(`${withObjectParticle(SECTION_LABEL[section])} 다시 번역했습니다`);
                return;
            }
            toast.error(EDITOR_MESSAGE.RETRANSLATE_FAILED);
        });
    }

    return { isRetranslating, hndlRetranslate };
}
