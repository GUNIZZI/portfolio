import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { TranslationStateData } from '@/shared/util/translation';

import TranslationStatus from '../TranslationStatus';

const refresh = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));

const ITEMS: TranslationStateData[] = [
    { locale: 'en', status: 'DONE', reason: null, texts: ['Hello', 'Projects'] },
    {
        locale: 'ja',
        status: 'FAILED',
        reason: '언어 검사: 다른 언어의 글자가 섞였습니다.',
        texts: [],
    },
    { locale: 'zh', status: 'NONE', reason: null, texts: [] },
];

beforeEach(() => {
    vi.resetAllMocks();
});

afterEach(() => {
    vi.useRealTimers();
});

describe('TranslationStatus', () => {
    it('언어마다 상태를 적고, 실패한 언어는 이유를 함께 적는다', () => {
        render(<TranslationStatus items={ITEMS} isRetranslating={false} onRetranslate={vi.fn()} />);

        const [en, ja, zh] = screen.getAllByRole('listitem');
        expect(en).toHaveTextContent('English완료');
        expect(ja).toHaveTextContent('日本語실패');
        expect(zh).toHaveTextContent('中文번역 없음');
        expect(screen.getByText(/언어 검사: 다른 언어의 글자가 섞였습니다/)).toBeInTheDocument();
    });

    it('번역을 마친 언어의 글을 「번역 보기」 안에 적는다', () => {
        render(<TranslationStatus items={ITEMS} isRetranslating={false} onRetranslate={vi.fn()} />);

        expect(screen.getByText('번역 보기')).toBeInTheDocument();
        expect(screen.getByText('Hello')).toBeInTheDocument();
        expect(screen.getByText('Projects')).toBeInTheDocument();
    });

    it('「다시 번역」 을 누르면 알린다', async () => {
        const onRetranslate = vi.fn();
        render(
            <TranslationStatus
                items={ITEMS}
                isRetranslating={false}
                onRetranslate={onRetranslate}
            />,
        );

        await userEvent.click(screen.getByRole('button', { name: '다시 번역' }));

        expect(onRetranslate).toHaveBeenCalledTimes(1);
    });

    it('다시 번역하는 중에는 모든 언어를 번역 중으로 적고 앞선 실패 이유를 숨긴다', () => {
        render(<TranslationStatus items={ITEMS} isRetranslating onRetranslate={vi.fn()} />);

        expect(screen.getAllByText('번역 중')).toHaveLength(3);
        expect(screen.queryByText(/언어 검사/)).not.toBeInTheDocument();
    });

    it('번역하는 중인 언어가 있을 때만 화면을 주기적으로 다시 읽는다', () => {
        vi.useFakeTimers();
        const { rerender } = render(
            <TranslationStatus
                items={[{ locale: 'en', status: 'PENDING', reason: null, texts: [] }]}
                isRetranslating={false}
                onRetranslate={vi.fn()}
            />,
        );

        vi.advanceTimersByTime(10_000);
        expect(refresh).toHaveBeenCalledTimes(2);

        rerender(
            <TranslationStatus items={ITEMS} isRetranslating={false} onRetranslate={vi.fn()} />,
        );
        vi.advanceTimersByTime(10_000);
        expect(refresh).toHaveBeenCalledTimes(2);
    });
});
