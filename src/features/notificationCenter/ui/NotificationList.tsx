'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { markNotificationsCheckedAction } from '@/entities/notification/actions/notification.actions';
import { HOLD_REASON_LABEL } from '@/shared/util/adminMemo';
import { cn } from '@/shared/util/cn';

import { CENTER_MESSAGE, KIND_LABEL, SOURCE_LABEL } from '../model/notificationCenter.constants';
import type { NotificationData } from '../model/notificationCenter.types';

interface OwnProps {
    /** 최근 것부터 놓은 알림. 1건 이상이다 */
    notifications: NotificationData[];
    /** 새 알림이 있는가. 있으면 화면을 열면서 확인한 것으로 적는다 */
    hasNew: boolean;
    /** 서버가 알림을 읽은 시각(ISO 8601). 이 시각까지 확인한 것으로 적는다 */
    readAt: string;
}

/**
 * 알림의 목록. 한 줄이 그 낙서나 댓글을 처리하는 관리 화면으로 가는 링크다.
 * 화면이 열리면 모두 확인한 것으로 적고 머리의 종을 다시 그린다.(2026-12-17 사용자 결정)
 * 처음 받은 목록을 그대로 쥐고 있어, 다시 그린 뒤에도 이 화면을 떠나기 전까지는 새 알림의 표시가 남는다.
 * 떠났다가 뒤로 가기로 돌아오면 지금의 목록을 그린다.
 */
export default function NotificationList({ notifications, hasNew, readAt }: OwnProps) {
    const router = useRouter();
    /** 처음 받은 목록. 화면을 떠나면 놓는다. 돌아왔을 때는 지금의 목록을 그려 새 알림의 표시가 남지 않는다 */
    const [firstList, setFirstList] = useState<NotificationData[] | null>(notifications);

    // Next 는 떠난 화면을 없애지 않고 숨긴다. 숨길 때 이 정리 함수가 돈다.(2026-12-29 사용자 확인: 뒤로 가기로 돌아와도 표시가 그대로였다)
    // 개발 모드는 처음 그릴 때 효과를 한 번 정리했다가 다시 돌린다. 그때는 놓지 않게, 바로 다시 돌면 거둔다
    const leaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    useLayoutEffect(() => {
        if (leaveTimerRef.current !== null) {
            clearTimeout(leaveTimerRef.current);
            leaveTimerRef.current = null;
        }
        return () => {
            leaveTimerRef.current = setTimeout(() => {
                setFirstList(null);
            }, 0);
        };
    }, []);

    /** 확인한 것으로 적는 데 성공한 목록의 읽은 시각. 그 목록을 다시 그릴 때 새 알림으로 치지 않는다 */
    const [checkedReadAt, setCheckedReadAt] = useState<string | null>(null);
    /** 확인한 것으로 적어 달라고 보낸 목록의 읽은 시각. 같은 목록으로 두 번 보내지 않는다 */
    const sentReadAtRef = useRef<string | null>(null);
    const isChecked = checkedReadAt === readAt;

    useEffect(() => {
        if (!hasNew) {
            return;
        }
        // 이미 적은 목록이다. 머리의 종과 이 목록을 지금 것으로 다시 읽기만 한다.
        // 적은 뒤 새 목록을 받기 전에 화면을 떠났다가 돌아온 때에도 여기로 온다
        if (isChecked) {
            router.refresh();
            return;
        }
        if (sentReadAtRef.current === readAt) {
            return;
        }
        sentReadAtRef.current = readAt;
        // 화면을 떠난 뒤에 끝나도 적어 둔다. 돌아왔을 때 다시 보내지 않는다
        void markNotificationsCheckedAction(readAt).then((isMarked) => {
            if (isMarked) {
                setCheckedReadAt(readAt);
            } else {
                sentReadAtRef.current = null;
            }
        });
    }, [hasNew, isChecked, readAt, router]);

    // 떠났다가 돌아온 목록이 이미 확인한 것이면 새 알림의 표시를 그리지 않는다. 서버의 새 목록을 기다리지 않는다
    const list =
        firstList ??
        (isChecked ? notifications.map((item) => ({ ...item, isNew: false })) : notifications);

    return (
        <ul className="flex flex-col">
            {list.map((notification) => (
                <li key={notification.id} className="border-t border-border-card first:border-t-0">
                    <Link
                        href={notification.href}
                        className={cn(
                            // 배치와 모양
                            'flex flex-col gap-1.5 rounded-md px-2 py-3',
                            // hover
                            'hover:bg-state-hover',
                        )}
                    >
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            {notification.isNew ? (
                                <span className="size-1.5 shrink-0 rounded-full bg-primary">
                                    <span className="sr-only">{CENTER_MESSAGE.NEW}</span>
                                </span>
                            ) : null}
                            <span
                                className={cn(
                                    'text-caption',
                                    // 색만으로 구분하지 않게 새 알림은 굵게 적는다
                                    notification.isNew
                                        ? 'font-semibold text-strong'
                                        : 'text-foreground',
                                )}
                            >
                                {KIND_LABEL[notification.source][notification.kind]}
                            </span>
                            <span className="rounded-md bg-badge px-2 py-0.75 text-2xs font-semibold">
                                {SOURCE_LABEL[notification.source]}
                            </span>
                            <span className="text-caption wrap-anywhere text-muted-foreground">
                                {notification.name}
                            </span>
                            <span className="ml-auto text-2xs text-muted-foreground tabular-nums">
                                {notification.timeText}
                            </span>
                        </span>
                        <span className="text-body wrap-anywhere whitespace-pre-line text-foreground">
                            {notification.message}
                        </span>
                        {notification.holdReason ? (
                            <span className="text-caption wrap-anywhere text-muted-foreground">
                                {HOLD_REASON_LABEL}: {notification.holdReason}
                            </span>
                        ) : null}
                    </Link>
                </li>
            ))}
        </ul>
    );
}
