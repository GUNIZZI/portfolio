import { Activity, type ReactNode } from 'react';

import { act, render, screen } from '@testing-library/react';

import { markAdminChanged } from '@/shared/util/adminFreshness';

import RefreshOnReturn from '../RefreshOnReturn';

const router = vi.hoisted(() => ({ refresh: vi.fn<() => void>(), bfcacheId: 'a' }));

vi.mock('next/navigation', () => ({ useRouter: () => router }));

/** 서버가 그려 준 목록. 다시 읽기 전까지는 같은 것이다 */
const OLD_LIST = <p>옛 목록</p>;
const NEW_LIST = <p>새 목록</p>;

/** 화면을 숨겼다가 다시 보이는 Next 의 동작을 Activity 로 흉내 낸다 */
function Screen({ isShown, list = OLD_LIST }: { isShown: boolean; list?: ReactNode }) {
    return (
        <Activity mode={isShown ? 'visible' : 'hidden'}>
            <RefreshOnReturn>{list}</RefreshOnReturn>
        </Activity>
    );
}

/** 화면을 떠나고, 그사이 무언가를 바꾼 뒤에 돌아온다 */
function leaveAndChange(rerender: (ui: ReactNode) => void): void {
    rerender(<Screen isShown={false} />);
    act(() => {
        markAdminChanged();
    });
    rerender(<Screen isShown />);
}

beforeEach(() => {
    vi.clearAllMocks();
    router.bfcacheId = 'a';
});

afterEach(() => {
    vi.useRealTimers();
});

describe('RefreshOnReturn', () => {
    it('처음 그릴 때는 다시 읽지 않는다', () => {
        render(<Screen isShown />);

        expect(router.refresh).not.toHaveBeenCalled();
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });

    it('떠난 사이 바뀐 것이 없으면 돌아와도 다시 읽지 않는다', () => {
        const { rerender } = render(<Screen isShown />);

        rerender(<Screen isShown={false} />);
        rerender(<Screen isShown />);

        expect(router.refresh).not.toHaveBeenCalled();
    });

    it('보이는 동안 바꾼 것으로는 돌아올 때 다시 읽지 않는다', () => {
        const { rerender } = render(<Screen isShown />);

        act(() => {
            markAdminChanged();
        });
        rerender(<Screen isShown={false} />);
        rerender(<Screen isShown />);

        expect(router.refresh).not.toHaveBeenCalled();
    });

    it('링크로 새로 들어오면 다시 읽지 않는다', () => {
        const { rerender } = render(<Screen isShown />);

        rerender(<Screen isShown={false} />);
        act(() => {
            markAdminChanged();
        });
        router.bfcacheId = 'b';
        rerender(<Screen isShown />);

        expect(router.refresh).not.toHaveBeenCalled();
    });

    it('떠난 사이 바뀐 것이 있으면 돌아올 때 옛 목록을 숨기고 로더를 그리며 1번 다시 읽는다', () => {
        const { rerender } = render(<Screen isShown />);

        leaveAndChange(rerender);

        expect(router.refresh).toHaveBeenCalledTimes(1);
        // 테스트 환경은 CSS 를 읽지 않는다. 숨겼는지는 감싼 요소의 클래스로 본다
        expect(screen.getByRole('status')).toBeInTheDocument();
        expect(screen.getByText('옛 목록').parentElement).toHaveClass('hidden');
    });

    it('새 목록을 받으면 로더를 거두고, 그 뒤에는 돌아와도 다시 읽지 않는다', () => {
        const { rerender } = render(<Screen isShown />);

        leaveAndChange(rerender);
        rerender(<Screen isShown list={NEW_LIST} />);

        expect(screen.queryByRole('status')).not.toBeInTheDocument();
        expect(screen.getByText('새 목록').parentElement).toHaveClass('contents');

        rerender(<Screen isShown={false} list={NEW_LIST} />);
        rerender(<Screen isShown list={NEW_LIST} />);

        expect(router.refresh).toHaveBeenCalledTimes(1);
    });

    it('새 목록을 받기 전에 떠났다가 돌아오면 다시 읽는다', () => {
        const { rerender } = render(<Screen isShown />);

        leaveAndChange(rerender);
        rerender(<Screen isShown={false} />);
        rerender(<Screen isShown />);

        expect(router.refresh).toHaveBeenCalledTimes(2);
        expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('숨겨진 사이에 새 목록을 받았으면 돌아올 때 다시 읽지 않는다', () => {
        const { rerender } = render(<Screen isShown />);

        leaveAndChange(rerender);
        rerender(<Screen isShown={false} />);
        rerender(<Screen isShown={false} list={NEW_LIST} />);
        rerender(<Screen isShown list={NEW_LIST} />);

        expect(router.refresh).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });

    it('응답이 8초 동안 오지 않으면 로더를 거두고 옛 목록을 보여 준다', () => {
        vi.useFakeTimers();
        const { rerender } = render(<Screen isShown />);

        leaveAndChange(rerender);
        act(() => {
            vi.advanceTimersByTime(8000);
        });

        expect(screen.queryByRole('status')).not.toBeInTheDocument();
        expect(screen.getByText('옛 목록').parentElement).toHaveClass('contents');
    });
});
