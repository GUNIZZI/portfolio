/**
 * 관리 화면이 데이터를 바꾼 횟수. 브라우저의 메모리에만 있고 새로 고치면 0 으로 돌아간다.
 * 뒤로 가기로 돌아온 목록 화면이 그사이 바뀐 것이 있는지 견주는 데 쓴다.(src/widgets/adminReturn/RefreshOnReturn.tsx)
 */
let version = 0;

/**
 * 관리 화면이 저장소의 데이터를 바꿨다고 적는다. 서버 액션이 끝난 뒤에 부른다.
 * 실패했을 때 불러도 된다. 돌아온 화면이 1번 더 읽을 뿐이다.(2026-12-29 사용자 결정)
 */
export function markAdminChanged(): void {
    version += 1;
}

/** 지금까지 바꾼 횟수 */
export function getAdminVersion(): number {
    return version;
}
