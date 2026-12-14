# Herdr 단지 모드 성능 작업 인수인계 (2026-12-14)

다른 Mac에서 이어서 하기 위한 문서다. 이 브랜치(perf-002)와 perf-exp 둘 다 필요하다.

## 브랜치

| 브랜치 | 기준 | 내용 | 상태 |
|---|---|---|---|
| `perf-exp` | main 4b0bcce | PERF-001 실험 스위치(perf.js), 측정 결과, 보고서, 자동차 loop 프로토타입(b1) | 실험 전용. main에 합치지 않는다 |
| `perf-002` | main 4b0bcce | PERF-002 구현(픽셀 보존 병합, 정리 3건), 측정 계획, 증거 자료, 이 문서 | 측정 전. 승인 전 병합·푸시 금지 |

- 원래 Mac에서는 `~/herdr-mod-danji` 저장소의 worktree로 있었다(`~/herdr-mod-danji-perf`, `~/herdr-mod-danji-perf2`).
- `~/herdr-mod-danji`(main)와 `~/herdr-danji`(main)에는 이 작업과 무관한 커밋 안 된 변경(assistant 비서 카디건 스프라이트 5개)이 있다. 건드리지 않았다.

## 완료된 것

### TASK-HERDR-PERF-001 (분석, 승인됨)
- 보고서: perf-exp `docs/perf/HERDR-PERF-001-report.md`(한글), 결과 `results-herdr-perf-001.jsonl`, 코드 분석 `code-analysis.md`.
- 결론:
  - 애니메이션이 하나라도 돌면 Herdr가 창 전체를 매 프레임 다시 그린다(루프 약 16fps, transition 60fps).
  - 비용은 루프 개수가 아니라 프레임 수 × 단지 트리 크기다.
  - 서울 낮 전부 켬은 약 41%, 기본 Herdr는 0.8%다.

### TASK-HERDR-PERF-002 (구현 중)
사용자 지시 원문 요지: A(정적 아트 이미지화) 먼저, 그다음 자동차 비교, 기타 최적화, 검증, 영문 Issue 초안, 보고서, 승인 대기.

1. **A. 정적 아트 이미지화: 중단(사용자 결정 2026-12-12).**
   - 이유: Herdr는 div 경계를 화면 픽셀에 맞추고, 이미지는 통째로 스케일해서 내부 경계가 흐려진다.
   - 사용자 설정(줌 1.1, 사이드바 280)에서는 647–4,805 px가 다르다. 줌 1.0, u=2에서만 0 px이 나온다.
   - 증거: `evidence/images-vs-divs/`(8배 확대 비교, 시험 모드 pxtest).
2. **대신 픽셀 보존 병합(a0853a0).**
   - 같은 색 인접 rect를 합치고 가려진 rect를 뺀다. 반 픽셀 경계는 거부한다. 계획은 첫 렌더 뒤 planner 작업에서 세운다(QuickJS 렌더 시간 제한 때문).
   - 요소 수 −2.1%(파리·프라하 5–7%, 서울 약 1%).
   - 픽셀 검증: 14개 도시 × 시간대 × 계절, 564개 조합에서 0 px 차이.
   - 단, 렌더당 계산이 늘어서(Node에서 5–15%) **CPU 순이득은 미측정**이다. 이득이 없으면 이 커밋만 빼면 된다.
3. 정리:
   - 잠든 비서의 보이지 않는 루프 중단(2a02f95)
   - 장면의 중복 분 단위 타이머 제거(5dd19cd)
   - 색·일출일몰 캐시(3920248, 렌더 트리 해시 동일)
4. **자동차 loop 프로토타입(perf-exp 0b1e63a).**
   - Herdr 루프는 전역 공유 시계라서, 보정용 숨은 probe로 시계 원점을 읽어 이동을 계획한다.
   - 시험 인스턴스에서 역주행 없이 동작한다. 증거: `evidence/car-loop/` 시트.
   - 위험: 문서에 없는 동작에 의존한다. 좌표가 약 ±50,000 px로 크다. danji-app shim(CSS)에서는 기존 방식을 써야 한다.
   - **권장: 측정 전까지 채택하지 않는다.** 가벼우면 60fps를 유지하고 Herdr에 transition 속도 제한을 요청한다.

## 남은 것(순서대로)

1. **측정 세션(약 1시간, 시험 창이 앞에 와야 하므로 사용자 허락 필요).** 절차: `docs/perf/HERDR-PERF-002-plans.md`.
   - main vs perf-002: `tools/plan_cpu.py`
   - 창 상태(앞, 보이지만 포커스 없음, 숨김, 최소화): `plan_window.py`
   - 메모리 20분(캐시인지 누수인지): `plan_memory.py`
   - 자동차 60fps vs loop: perf-exp `docs/perf/tools/plan11-b1.py`
   - 자동차 비교 영상: 시험 창을 앞에 두고 화면 녹화
2. 측정 결과로 결정: 병합 커밋 유지 여부, 자동차 방식(사용자 결정).
3. **Herdr GitHub Issue 영문 초안: 작성함(2026-12-14, `HERDR-ISSUE-draft.md`, 등록 안 함).** 측정 뒤 재현 모드 수치와 "Not measured" 줄을 고친다. 들어간 것:
   - 최소 재현 코드(1px 루프 모드)
   - 기본 0.8% vs 1px 루프 8.8% vs 단지 트리 23%
   - 이미지 한 장 8.6%
   - transition 16.7ms vs loop 63ms 간격
   - 부분 렌더링·정적 레이어 캐시 제안, 애니메이션 속도 API 제안
   - 확인된 사실과 추정을 구분한다. **등록하지 않는다.**
4. PERF-002 보고서: **측정 전 중간본 작성함**(`HERDR-PERF-002-report.md`, 측정 항목은 미측정). 측정 뒤 3·5·7·10장을 고쳐 최종본으로 만들고 승인 대기. 원래 지시 8번의 항목 목록을 찾지 못해 TASK 보고서 형식 10장으로 썼다.

## 측정 환경 다시 만들기(새 Mac)

- 사용자의 라이브 Herdr는 건드리지 않는다. 별도 인스턴스를 띄운다:
  `HERDR_APP_HOME=<scratch home> HC_SESSION=<이름> HERDR_TELEMETRY=0 HERDR_APP_NO_UPDATE=1 HERDR_APP_NO_SOUND=1 /Applications/Herdr.app/Contents/MacOS/Herdr`
- scratch home은 `docs/perf/tools/setup.sh`로 만든다(main을 mods/danji, perf-002를 mods/danjinext로).
- **외부 서비스를 부르는 모드는 사본에서 반드시 뺀다:** usage(Anthropic usage API, 키체인 자격 증명), jira, github-prs, assistant, quickbar, workspace-status. 원래 Mac에서 usage가 한 번 실행된 적이 있다.
- 가짜 에이전트: `tools/fake-agent.sh`(OSC 7501 `app=claude-code:state=…`만 보고, 네트워크 없음). space가 없으면 `space.new`로 먼저 만든다. 없이 `tab.new`만 하면 조용히 실패한다.
- 창 표시 여부를 probe 모드로 기록한다. visible·active가 1.0인 측정만 쓴다. 가려진 창은 그리지 않아서 CPU가 0에 가깝게 나온다.
- prototype을 덮어쓰는 실험 스위치는 리로드해도 남는다. 원본을 저장했다가 복원한다(perf.js 참고).
- 끝나면 시작한 시험 인스턴스만 종료한다: `herdr-app do app.quit`(그 HERDR_APP_HOME으로), `HC_SESSION=<이름> hc server stop`.

## 지켜야 할 것

- main 병합, 원격 push, 릴리스는 사용자 승인 전 금지(perf-exp, perf-002 모두).
- 사용자의 라이브 Herdr 설정과 설치된 모드(`~/.config/herdr-app`)는 변경 금지.
- perf.js, flat.png 등 실험 파일은 배포 코드에 넣지 않는다.
- danji-app의 `renderer.lock`과 task-004 브랜치는 변경 금지. 공유 렌더러 변경의 danji-app 호환성은 별도 시험 환경에서 확인한다.
- 신규 그래픽 에셋 금지. 네트워크와 외부 서비스 금지.
- 커밋 작성자: `git -c user.name=danmin20 -c user.email=50590192+danmin20@users.noreply.github.com`, 본문 끝에 `AI-Use: yes`와 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## 증거 자료(evidence/)

| 파일 | 내용 |
|---|---|
| `images-vs-divs/` | div와 이미지 8배 확대 비교, 시험 모드 |
| `car-loop/` | 자동차 loop(b1)와 기존 방식 프레임 시트(서울, 파리, 눈) |
| `tools/` | PNG 비교 도구(Node), 요소 수 집계 harness, 병합 효과 집계 harness. 모드 사본은 빠져 있으니 mods/danji를 다시 복사해 쓴다 |
