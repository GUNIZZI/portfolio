import { toAdminMemoText } from '../adminMemo';

const MEMO = { title: '방명록 · 새 낙서', name: '지나가던 개발자', message: '반가워요!' };

describe('toAdminMemoText', () => {
    it('제목 다음 줄에 이름과 글을 적는다', () => {
        expect(toAdminMemoText(MEMO, 200)).toBe('[방명록 · 새 낙서]\n지나가던 개발자: 반가워요!');
    });

    it('보류한 이유가 있으면 제목 다음 줄에 적는다. 글이 잘려도 이유는 남는다', () => {
        const text = toAdminMemoText(
            { ...MEMO, reason: '광고인지 가리기 어렵다', message: '가'.repeat(300) },
            200,
        );

        expect(text.startsWith('[방명록 · 새 낙서]\n보류 사유: 광고인지 가리기 어렵다\n')).toBe(
            true,
        );
        expect(text).toHaveLength(200);
    });

    it('한도를 넘으면 뒤를 자르고 말줄임표를 붙인다', () => {
        const text = toAdminMemoText({ ...MEMO, message: '가'.repeat(300) }, 200);

        expect(text).toHaveLength(200);
        expect(text.endsWith('…')).toBe(true);
    });

    it('자르는 자리에 이모지가 걸리면 반쪽을 남기지 않는다', () => {
        const head = '[방명록 · 새 낙서]\n지나가던 개발자: ';
        // 이모지의 앞 칸이 199번째 칸(말줄임표 바로 앞)에 오게 한다
        const text = toAdminMemoText(
            { ...MEMO, message: `${'가'.repeat(198 - head.length)}😀${'가'.repeat(50)}` },
            200,
        );

        expect(text).toHaveLength(199);
        expect(text.endsWith('가…')).toBe(true);
    });
});
