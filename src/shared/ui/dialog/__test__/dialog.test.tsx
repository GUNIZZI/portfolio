import { useState } from 'react';

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Dialog } from '../dialog';

/** 쓰는 쪽이 열림 상태를 쥐고, 안의 버튼을 누르면 닫는다 */
function ShareDialog() {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <>
            <button type="button">좋아요</button>
            <Dialog
                title="공유하기"
                open={isOpen}
                onOpenChange={setIsOpen}
                trigger={<button type="button">공유</button>}
            >
                <button
                    type="button"
                    onClick={() => {
                        setIsOpen(false);
                    }}
                >
                    카카오톡
                </button>
            </Dialog>
        </>
    );
}

async function openDialog() {
    render(<ShareDialog />);
    const trigger = screen.getByRole('button', { name: '공유' });
    await userEvent.click(trigger);
    return trigger;
}

async function waitForClosed() {
    // 사라지는 연출이 끝난 뒤에 걷어 낸다
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
}

describe('Dialog', () => {
    it('트리거를 누르면 제목이 이름인 모달이 열리고 트리거가 열림을 알린다', async () => {
        render(<ShareDialog />);
        const trigger = screen.getByRole('button', { name: '공유' });
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

        await userEvent.click(trigger);

        expect(screen.getByRole('dialog', { name: '공유하기' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: '공유하기' })).toBeInTheDocument();
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
    });

    it('설명 문장이 없어도 Radix 가 경고하지 않고 aria-describedby 를 붙이지 않는다', async () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

        await openDialog();

        expect(screen.getByRole('dialog')).not.toHaveAttribute('aria-describedby');
        expect(error).not.toHaveBeenCalled();
        expect(warn).not.toHaveBeenCalled();

        error.mockRestore();
        warn.mockRestore();
    });

    it('닫기 버튼을 누르면 닫히고 포커스가 트리거로 돌아간다', async () => {
        const trigger = await openDialog();
        await userEvent.click(screen.getByRole('button', { name: '닫기' }));

        await waitForClosed();
        await waitFor(() => expect(trigger).toHaveFocus());
    });

    it('Esc 를 누르면 닫히고 포커스가 트리거로 돌아간다', async () => {
        const trigger = await openDialog();
        await userEvent.keyboard('{Escape}');

        await waitForClosed();
        await waitFor(() => expect(trigger).toHaveFocus());
    });

    it('바깥의 배경을 누르면 닫힌다', async () => {
        await openDialog();
        const overlay = document.querySelector('[data-slot="dialog-overlay"]');
        expect(overlay).toBeInstanceOf(HTMLElement);
        await userEvent.click(overlay as HTMLElement);

        await waitForClosed();
    });

    it('열려 있는 동안 포커스는 모달 안에서만 돈다', async () => {
        await openDialog();
        const close = screen.getByRole('button', { name: '닫기' });
        const item = screen.getByRole('button', { name: '카카오톡' });

        // 열리면 포커스가 모달 안의 첫 버튼으로 간다
        await waitFor(() => expect(close).toHaveFocus());
        await userEvent.tab();
        expect(item).toHaveFocus();
        await userEvent.tab();
        expect(close).toHaveFocus();
        await userEvent.tab({ shift: true });
        expect(item).toHaveFocus();
    });

    it('열려 있는 동안 뒤의 화면을 보조 기술에서 가리고 누르지 못하게 막는다', async () => {
        await openDialog();
        const behind = screen.getByText('좋아요');

        expect(behind.closest('[aria-hidden="true"]')).not.toBeNull();
        expect(document.body).toHaveStyle({ pointerEvents: 'none' });

        await userEvent.keyboard('{Escape}');
        await waitForClosed();
        expect(behind.closest('[aria-hidden="true"]')).toBeNull();
        expect(document.body).not.toHaveStyle({ pointerEvents: 'none' });
    });

    it('쓰는 쪽이 안의 버튼으로 닫으면 포커스가 트리거로 돌아간다', async () => {
        const trigger = await openDialog();
        await userEvent.click(screen.getByRole('button', { name: '카카오톡' }));

        await waitForClosed();
        await waitFor(() => expect(trigger).toHaveFocus());
    });
});
