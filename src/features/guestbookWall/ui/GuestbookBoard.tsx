'use client';

import { useState } from 'react';

import type {
    GuestbookNoteData,
    GuestbookPageData,
} from '@/entities/guestbook/model/guestbook.types';
import { Button } from '@/shared/ui/button/button';
import LocaleLink from '@/shared/ui/localeLink/LocaleLink';
import { useMessages } from '@/shared/util/useLocale';

import { GUESTBOOK_WALL_MESSAGES } from '../model/guestbookWall.messages';
import GuestbookWall from './GuestbookWall';
import GuestbookWriter from './GuestbookWriter';

interface OwnProps {
    /** 낙서 벽의 첫 묶음. 페이지가 읽어 넘긴다. 읽지 못했으면 null */
    page: GuestbookPageData | null;
}

/**
 * 낙서 벽과 낙서 남기기 버튼을 묶는다. 새로 남긴 낙서를 벽의 맨 위에 올리려고 낙서 목록을 여기서 쥔다.
 * 목록을 읽지 못해도 낙서는 남길 수 있다. 오류는 낙서 벽의 자리에만 적는다(S-04).
 */
export default function GuestbookBoard({ page }: OwnProps) {
    const messages = useMessages(GUESTBOOK_WALL_MESSAGES);
    const [notes, setNotes] = useState(page?.notes ?? []);
    const [nextCursor, setNextCursor] = useState(page?.nextCursor ?? null);
    const [freshId, setFreshId] = useState<string | null>(null);

    function hndlPublished(note: GuestbookNoteData) {
        setNotes((current) => [note, ...current.filter((item) => item.id !== note.id)]);
        setFreshId(note.id);
    }

    function hndlLoaded(loaded: GuestbookNoteData[], cursor: string | null) {
        // 그 사이에 새로 남긴 낙서가 있으면 묶음의 경계가 밀려 같은 낙서가 다시 온다
        setNotes((current) => {
            const ids = new Set(current.map((item) => item.id));
            return [...current, ...loaded.filter((item) => !ids.has(item.id))];
        });
        setNextCursor(cursor);
    }

    function hndlHidden(id: string) {
        setNotes((current) => current.filter((item) => item.id !== id));
    }

    return (
        <div className="flex flex-col gap-14">
            {page ? (
                <GuestbookWall
                    notes={notes}
                    nextCursor={nextCursor}
                    freshId={freshId}
                    hndlLoaded={hndlLoaded}
                    hndlHidden={hndlHidden}
                />
            ) : (
                <div role="alert" className="flex flex-col items-center gap-4 py-16">
                    <p className="text-lead font-bold text-strong">{messages.loadFailed}</p>
                    <Button asChild variant="outline" size="sm" className="items-center">
                        <LocaleLink href="/guestbook" isDocument>
                            {messages.retry}
                        </LocaleLink>
                    </Button>
                </div>
            )}
            {/* 맨 끝에 둔다. 버튼이 이 묶음의 아래 끝에 걸려 그 아래의 연락 섹션으로 내려가지 않는다 */}
            <GuestbookWriter hndlPublished={hndlPublished} />
        </div>
    );
}
