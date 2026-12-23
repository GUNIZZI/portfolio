#!/usr/bin/env python3
"""PostToolUse(Bash) 기록기 — Codex 교차 검증을 시작한 사실을 파일별로 남긴다.

왜 기록하는가
  guard-commit.py 가 커밋 시점에 이 기록을 보고 교차 검증을 받지 않은 파일을 막는다.
  검증 3종과 대상은 docs/orchestration.md 가 정하고, 이 파일에는 판정에 필요한 값만 둔다.

무엇을 기록하는가
  `orca orchestration worker-start --agent codex --spec-file <경로>` 가 실행되면
  지시문의 첫 줄 표지([한글 문장] · [기획 타당성] · [접근 방식])로 검증 종류를 정한다.
  표지가 없는 지시문은 교차 검증이 아니므로 기록하지 않는다.

    접근 방식    추적 중인 코드 변경 전부와, 지시문에 경로가 적힌 새 코드 파일
    한글 문장    지시문에 경로가 적힌 변경된 .md
    기획 타당성  시각만. 골격을 검증받는 시점에는 파일이 아직 없다

기록이 유효한 기간
  파일의 마지막 커밋보다 기록이 나중이면 유효하다. 커밋하고 나면 그 파일의 기록은 효력을 잃는다.
  검증받은 뒤 지적을 반영해 파일이 달라져도 유효하다. 재검증을 받지 않기 때문이다.(docs/orchestration.md 4절)

파일명이 언더스코어인 이유
  guard-commit.py 와 commit 스킬의 status.sh 가 이 모듈을 import 하거나 실행한다.
  판정을 한 곳에만 정의하려면 모듈명으로 쓸 수 있는 이름이어야 한다.(guard_tokens.py 와 같다)
"""

import contextlib
import fcntl
import fnmatch
import json
import os
import re
import shlex
import subprocess
import sys
import time

LOG_NAME = ".verify-log.json"

APPROACH = "approach"
SENTENCE = "sentence"
PLAN = "plan"

# 지시문 첫 줄의 표지. docs/orchestration.md 3절의 틀과 같은 값이다.
TAGS = {"[접근 방식]": APPROACH, "[한글 문장]": SENTENCE, "[기획 타당성]": PLAN}
LABELS = {APPROACH: "접근 방식", SENTENCE: "한글 문장", PLAN: "기획 타당성"}

# 접근 방식 검증의 대상. .css 는 로직이 아니라 스타일이라 뺀다.
CODE_SUFFIXES = (".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".py", ".sh")

# next dev 가 다시 쓰는 파일이라 문장 검증에서 뺀다.(.claude/skills/doc-write/SKILL.md)
SENTENCE_SKIP = ("AGENTS.md",)

# 새로 생기면 기획 타당성 검증을 요구하는 파일. docs/plan/README.md 는 기획 문서의 규칙이라 뺀다.
# fnmatch 의 * 는 / 도 포함하므로 하위 폴더 깊이와 무관하게 맞는다.
PLAN_PATTERN = "docs/plan/*/README.md"
PLAN_PATHSPEC = ":(glob)docs/plan/**/README.md"

# heredoc 을 여는 연산자. `<<<` 는 치지 않는다.
HEREDOC_OPEN = re.compile(r"(?<!<)<<(-?)\s*(['\"]?)([A-Za-z_][A-Za-z0-9_]*)\2")


def is_code(path):
    return path.endswith(CODE_SUFFIXES)


def is_sentence_target(path):
    return path.endswith(".md") and path not in SENTENCE_SKIP


def is_plan_target(path):
    return fnmatch.fnmatch(path, PLAN_PATTERN)


def git(project_dir, *args):
    result = subprocess.run(
        ["git", *args], cwd=project_dir, capture_output=True, text=True, timeout=10
    )
    return result.stdout if result.returncode == 0 else None


def git_dir(project_dir):
    """이 작업 트리의 Git 폴더. 워크트리에서는 .git 이 파일이라 경로를 Git 에 묻는다.

    워크트리마다 폴더가 다르므로 토큰과 검증 기록도 워크트리마다 따로 남는다.
    """
    out = (git(project_dir, "rev-parse", "--git-dir") or ".git").strip()
    return os.path.join(project_dir, out)


def log_path(project_dir):
    return os.path.join(git_dir(project_dir), LOG_NAME)


def load(project_dir):
    try:
        with open(log_path(project_dir), encoding="utf-8") as file:
            data = json.load(file)
    except (OSError, ValueError):
        data = {}
    return {
        APPROACH: dict(data.get(APPROACH) or {}),
        SENTENCE: dict(data.get(SENTENCE) or {}),
        PLAN: data.get(PLAN) or 0,
    }


def save(project_dir, data):
    # 임시 파일에 쓴 뒤 교체한다. 쓰는 도중에 읽어도 깨진 파일을 보지 않는다.
    path = log_path(project_dir)
    temp = f"{path}.{os.getpid()}.tmp"
    with open(temp, "w", encoding="utf-8") as file:
        json.dump(data, file, ensure_ascii=False, indent=1)
    os.replace(temp, path)


@contextlib.contextmanager
def locked(project_dir):
    """읽기부터 저장까지 한 번에 하나만 실행한다. 워커를 동시에 시작하면 훅도 동시에 돈다."""
    with open(log_path(project_dir) + ".lock", "w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        try:
            yield
        finally:
            fcntl.flock(lock, fcntl.LOCK_UN)


def last_commit_time(project_dir, pathspec, added_only=False):
    """pathspec 을 건드린 마지막 커밋의 시각. 커밋된 적이 없으면 0."""
    args = ["log", "-1", "--format=%ct"]
    if added_only:
        args.append("--diff-filter=A")
    out = git(project_dir, *args, "--", pathspec)
    return int(out.strip()) if out and out.strip() else 0


def changed_files(project_dir):
    """작업 트리의 변경을 (추적 중인 변경, 새 파일) 로 나눠 돌려준다. 지운 파일은 뺀다."""
    # -z 가 없으면 Git 이 한글 경로를 따옴표와 8진수로 바꿔 출력한다.
    out = git(project_dir, "status", "--porcelain", "-z", "--untracked-files=all") or ""
    entries = out.split("\0")
    tracked, untracked = [], []
    i = 0
    while i < len(entries):
        entry = entries[i]
        i += 1
        if len(entry) < 4:
            continue
        status, path = entry[:2], entry[3:]
        if "R" in status or "C" in status:
            i += 1  # 이름을 바꾼 항목은 원래 경로가 다음 칸에 온다
        if status == "??":
            untracked.append(path)
        elif "D" not in status:
            tracked.append(path)
    return tracked, untracked


def staged_changes(project_dir, with_unstaged=False):
    """이 커밋에 들어갈 (상태, 경로) 목록. 지운 파일은 뺀다."""
    args = ["diff", "--name-status", "-z", "--diff-filter=ACMR"]
    args += ["HEAD"] if with_unstaged else ["--cached"]
    out = git(project_dir, *args)
    if out is None:
        return None
    entries = out.split("\0")
    changes = []
    i = 0
    while i + 1 < len(entries):
        status = entries[i][:1]
        # 이름을 바꾼 항목은 원래 경로와 새 경로가 차례로 온다. 새 경로를 본다.
        width = 2 if status in ("R", "C") else 1
        changes.append((status, entries[i + width]))
        i += 1 + width
    return changes


def missing(project_dir, changes):
    """검증 기록이 없는 파일을 종류별로 돌려준다."""
    data = load(project_dir)
    result = {APPROACH: [], SENTENCE: [], PLAN: []}

    for status, path in changes:
        kind = APPROACH if is_code(path) else SENTENCE if is_sentence_target(path) else None
        if kind:
            recorded = data[kind].get(path, 0)
            if not recorded or recorded <= last_commit_time(project_dir, path):
                result[kind].append(path)
        if status == "A" and is_plan_target(path):
            newest = last_commit_time(project_dir, PLAN_PATHSPEC, added_only=True)
            if not data[PLAN] or data[PLAN] <= newest:
                result[PLAN].append(path)
    return result


def split_heredocs(command):
    """(heredoc 본문을 지운 명령, 본문 목록) 을 돌려준다.

    줄 단위로 읽는다. 닫는 줄은 줄 전체가 구분자와 같아야 하고, `<<-` 일 때만 앞의 탭을 떼고 비교한다.
    한 줄에 heredoc 이 여럿이면 적힌 순서대로 본문을 읽는다. 따옴표 안에 적힌 `<<` 는 가려내지 못한다.
    """
    kept, bodies = [], []
    lines = iter(command.split("\n"))
    for line in lines:
        # `\` 로 끝나는 줄은 다음 줄과 한 명령이다. 본문은 이어진 줄이 다 끝난 뒤에 시작한다.
        while line.endswith("\\"):
            following = next(lines, None)
            if following is None:
                break
            line = line[:-1] + " " + following
        kept.append(line)
        for dash, _, delimiter in HEREDOC_OPEN.findall(line):
            body = []
            for inner in lines:
                if (inner.lstrip("\t") if dash else inner) == delimiter:
                    break
                body.append(inner)
            bodies.append("\n".join(body))
    return "\n".join(kept), bodies


def parse_worker_starts(command):
    """(워커 시작 횟수, Codex 워커의 --spec-file 경로 목록) 을 돌려준다. 한 명령으로 여러 워커를 시작할 수 있다."""
    # heredoc 본문을 지우고 토큰으로 나눈다. 지시문을 heredoc 으로 저장한 뒤 워커를 시작하는 명령에서
    # 본문에 적힌 worker-start 라는 낱말과 따옴표가 판정에 섞이지 않는다.
    command, _ = split_heredocs(command)
    try:
        # punctuation_chars 가 없으면 `a.txt; orca …` 의 ; 이 경로에 붙는다.
        lexer = shlex.shlex(command, posix=True, punctuation_chars=True)
        lexer.whitespace_split = True
        tokens = list(lexer)
    except ValueError:
        return 0, []

    starts = [i for i, token in enumerate(tokens) if token == "worker-start"]
    spec_files = []
    for n, start in enumerate(starts):
        end = starts[n + 1] if n + 1 < len(starts) else len(tokens)
        options = {}
        for i in range(start + 1, end):
            token = tokens[i]
            if token.startswith("--") and "=" in token:
                key, value = token.split("=", 1)
                options[key] = value
            elif token.startswith("--") and i + 1 < end:
                options[token] = tokens[i + 1]
            elif token and token[0] in ";&|":
                break
        if options.get("--agent") == "codex" and options.get("--spec-file"):
            spec_files.append(options["--spec-file"])
    return len(starts), spec_files


def record(project_dir, spec_file, cwd):
    path = spec_file if os.path.isabs(spec_file) else os.path.join(cwd, spec_file)
    with open(os.path.expanduser(path), encoding="utf-8") as file:
        spec = file.read()

    first_line = next((line.strip() for line in spec.splitlines() if line.strip()), "")
    kind = TAGS.get(first_line)
    if not kind:
        return None

    now = int(time.time())
    tracked, untracked = changed_files(project_dir)
    covered = []
    with locked(project_dir):
        data = load(project_dir)
        if kind == PLAN:
            data[PLAN] = now
        elif kind == APPROACH:
            # 추적 중인 변경은 `git diff HEAD` 에 나온다. 새 파일은 지시문에 경로를 적어야 Codex 가 읽는다.
            covered = [p for p in tracked if is_code(p)]
            covered += [p for p in untracked if is_code(p) and p in spec]
        else:
            covered = [p for p in tracked + untracked if is_sentence_target(p) and p in spec]

        for covered_path in covered:
            data[kind][covered_path] = now
        save(project_dir, data)
    return kind, covered



def print_status(project_dir):
    """commit 스킬의 status.sh 가 부른다. 지금 커밋하면 걸릴 파일을 미리 보여 준다."""
    tracked, untracked = changed_files(project_dir)
    tracked_set = set(tracked)
    head_files = set((git(project_dir, "ls-tree", "-r", "-z", "--name-only", "HEAD") or "").split("\0"))
    changes = [("M" if p in head_files else "A", p) for p in tracked_set | set(untracked)]

    result = missing(project_dir, changes)
    if not any(result.values()):
        print("걸리는 것 없음")
        return
    for kind, paths in result.items():
        for path in sorted(paths):
            print(f"!! {LABELS[kind]} 검증 기록 없음 · {path}")
    print("docs/orchestration.md 5절대로 처리한다.")


def main():
    project_dir = os.environ.get("CLAUDE_PROJECT_DIR") or os.getcwd()

    if "--status" in sys.argv:
        print_status(project_dir)
        return

    if "--record" in sys.argv:
        # 훅이 지시문을 읽지 못했을 때 같은 지시문으로 기록만 다시 남긴다. 워커를 다시 시작하지 않는다.
        report(project_dir, sys.argv[sys.argv.index("--record") + 1], os.getcwd())
        return

    try:
        payload = json.load(sys.stdin)
    except (json.JSONDecodeError, ValueError):
        return

    command = (payload.get("tool_input") or {}).get("command", "")
    total, spec_files = parse_worker_starts(command) if command else (0, [])
    if not spec_files:
        return

    # worker-start 는 성공한 워커마다 dispatchId 를 출력한다. 시작에 실패한 워커를 검증받은 것으로 기록하지 않는다.
    started = json.dumps(payload.get("tool_response") or "", ensure_ascii=False).count("dispatchId=")
    if started < total:
        print(
            f"verify-log: 워커 {total}개 중 {started}개만 시작되어 검증 기록을 남기지 않았다.\n"
            "시작된 워커의 지시문만 `python3 .claude/hooks/verify_log.py --record <지시문 절대 경로>` 로 기록한다.",
            file=sys.stderr,
        )
        sys.exit(2)

    failed = []
    for spec_file in spec_files:
        try:
            report(project_dir, spec_file, payload.get("cwd") or project_dir)
        except (OSError, ValueError, subprocess.SubprocessError):
            failed.append(spec_file)

    if failed:
        # 경로에 셸 변수가 들어 있으면 훅은 그 값을 알 수 없다. exit 2 로 Claude 에게 알린다.
        print(
            "verify-log: 지시문을 읽지 못해 검증 기록을 남기지 못했다 · " + " · ".join(failed) + "\n"
            "워커를 다시 시작하지 말고 `python3 .claude/hooks/verify_log.py --record <지시문 절대 경로>` 로 기록한다.",
            file=sys.stderr,
        )
        sys.exit(2)


def report(project_dir, spec_file, cwd):
    recorded = record(project_dir, spec_file, cwd)
    if recorded:
        kind, covered = recorded
        print(f"verify-log: {LABELS[kind]} 검증 기록 · {len(covered)}개 파일")

if __name__ == "__main__":
    main()
