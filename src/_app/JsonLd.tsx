interface Props {
    /** schema.org 의 구조화 데이터 한 건 */
    data: Record<string, unknown>;
}

/**
 * 검색 엔진이 읽는 구조화 데이터(JSON-LD)를 적는다.
 * `<` 를 유니코드로 바꿔, 글의 제목 같은 값이 script 를 닫지 못하게 한다.
 * (node_modules/next/dist/docs/01-app/02-guides/json-ld.md)
 */
export default function JsonLd({ data }: Props) {
    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
        />
    );
}
