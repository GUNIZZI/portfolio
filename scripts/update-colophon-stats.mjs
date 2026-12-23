/*
 * 제작 과정 페이지의 숫자를 지금 저장소의 값으로 맞추는 스크립트.(docs/commit.md 「제작 과정 숫자」)
 * 실행: node --env-file=.env.local scripts/update-colophon-stats.mjs [--run]
 * --run 이 없으면 무엇을 바꿀지만 적는다.
 *
 * - 머리 섹션의 커밋 · 테스트 수와 집계일, 장치 섹션의 규칙 문서 · 훅 · 스킬 · 에이전트 개수만 바꾼다. 글은 건드리지 않는다
 * - 관리 화면에서 한 번도 저장하지 않은 섹션은 문서가 없다. 그 섹션은 건너뛴다. 화면은 코드의 처음 값을 그린다
 * - 세션 검사와 캐시 지우기를 거치지 않고 저장소에 바로 쓴다. 배포된 사이트는 캐시가 끝나야 새 값을 그린다
 */
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { cert, initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

const isRun = process.argv.includes('--run');

const COLLECTION = 'colophon';

/** 진행 상황을 터미널에 적는다 */
function log(...parts) {
    process.stdout.write(`${parts.map(String).join(' ')}\n`);
}

/** 폴더에서 조건에 맞는 항목의 수를 센다 */
function countEntries(dir, isMatch) {
    return readdirSync(dir, { withFileTypes: true }).filter(isMatch).length;
}

/** 테스트를 한 번 돌려 통과한 수를 읽는다. 하나라도 실패하면 명령이 실패해 여기서 멈춘다 */
function countTests() {
    const output = execFileSync('pnpm', ['test'], { encoding: 'utf8' });
    const match = /Tests\s+(\d+) passed \((\d+)\)/.exec(output);
    if (!match || match[1] !== match[2]) {
        throw new Error('테스트 결과에서 통과한 수를 읽지 못했다');
    }
    return Number(match[1]);
}

/** 오늘 날짜를 화면의 표기(2026.12.23)로 적는다 */
function toDateText(date) {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}.${month}.${day}`;
}

const commitCount = Number(
    execFileSync('git', ['rev-list', '--count', 'HEAD'], { encoding: 'utf8' }).trim(),
);

/** 머리 섹션의 숫자. 키는 관리 화면에 적은 이름이다 */
const STAT_VALUES = {
    커밋: `${commitCount}개`,
    테스트: `${countTests()}개`,
};

/** 장치 섹션의 개수. 키는 관리 화면에 적은 이름이다 */
const GUARD_COUNTS = {
    '규칙 문서': `${countEntries('docs', (entry) => entry.isFile() && entry.name.endsWith('.md'))}개`,
    훅: `${countEntries('.claude/hooks', (entry) => entry.isFile() && entry.name.endsWith('.py'))}개`,
    스킬: `${countEntries('.claude/skills', (entry) => entry.isDirectory())}개`,
    에이전트: `${countEntries('.claude/agents', (entry) => entry.isFile() && entry.name.endsWith('.md'))}개`,
};

initializeApp({
    credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replaceAll('\\n', '\n'),
    }),
});
const db = getFirestore();

/**
 * 목록에서 이름이 맞는 항목의 값만 바꾼다. 이름이 없는 항목은 그대로 둔다
 * @returns 바꾼 목록과 바뀐 내용의 설명
 */
function replaceValues(items, nameKey, valueKey, values) {
    const changes = [];
    const next = items.map((item) => {
        // 상속된 이름(constructor 등)을 값으로 읽지 않게 직접 가진 이름만 본다
        if (!Object.hasOwn(values, item[nameKey])) return item;
        const value = values[item[nameKey]];
        if (value === item[valueKey]) return item;
        changes.push(`${item[nameKey]}: ${item[valueKey]} → ${value}`);
        return { ...item, [valueKey]: value };
    });
    return { next, changes };
}

/**
 * 섹션 1건을 트랜잭션 안에서 읽고 고친다. 읽은 뒤에 관리 화면에서 저장한 글을 예전 값으로 덮지 않는다.
 * 저장한 시각은 관리 화면의 저장과 같이 서버 시각으로 적는다
 * @param section - 섹션의 문서 이름
 * @param decide - 읽은 문서로 바꿀 항목과 바뀐 내용의 설명을 만든다. 고칠 모양이 아니면 null
 */
async function updateSection(section, decide) {
    const doc = db.collection(COLLECTION).doc(section);
    const changes = await db.runTransaction(async (transaction) => {
        const snapshot = await transaction.get(doc);
        const decided = snapshot.exists ? decide(snapshot.data()) : null;
        if (!decided) return null;
        if (isRun && decided.changes.length > 0) {
            transaction.update(doc, { ...decided.patch, updatedAt: FieldValue.serverTimestamp() });
        }
        return decided.changes;
    });
    if (!changes) {
        log(`[${section}] 저장된 문서가 없어 건너뛴다`);
    } else if (changes.length === 0) {
        log(`[${section}] 바뀐 것 없음`);
    } else {
        for (const change of changes) log(`[${section}] ${change}`);
    }
}

await updateSection('head', (head) => {
    if (!Array.isArray(head.stats)) return null;
    const { next, changes } = replaceValues(head.stats, 'label', 'value', STAT_VALUES);
    const statsDate = toDateText(new Date());
    // 숫자가 그대로면 집계일도 그대로 둔다. 날짜만 바뀌는 저장을 만들지 않는다
    if (changes.length === 0 || head.statsDate === statsDate) {
        return { patch: { stats: next }, changes };
    }
    return {
        patch: { stats: next, statsDate },
        changes: [...changes, `집계일: ${head.statsDate} → ${statsDate}`],
    };
});

await updateSection('guards', (guards) => {
    if (!Array.isArray(guards.items)) return null;
    const { next, changes } = replaceValues(guards.items, 'name', 'count', GUARD_COUNTS);
    return { patch: { items: next }, changes };
});

log(isRun ? '저장했다.' : '--run 을 붙이면 저장한다.');
