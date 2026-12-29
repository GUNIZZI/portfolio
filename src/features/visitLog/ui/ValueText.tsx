import { EMPTY_VALUE } from '../model/visitLog.constants';

interface OwnProps {
    /** 적을 값. 받은 값이 없으면 null */
    value: string | null;
}

/**
 * 값이 없을 수 있는 칸. 없으면 「—」 를 적고 스크린 리더는 「없음」 으로 읽는다.
 * (docs/plan/admin/logs/README.md 「접근성 · 성능 고려」)
 */
export default function ValueText({ value }: OwnProps) {
    if (value !== null) {
        return value;
    }
    return (
        <>
            <span aria-hidden="true">{EMPTY_VALUE.TEXT}</span>
            <span className="sr-only">{EMPTY_VALUE.LABEL}</span>
        </>
    );
}
