# MathForge Phase 5 — 공개 배포 상태

작성일: 2026-12-17  
상태: 로컬 공개 준비 및 검증 완료. GitHub 공개 저장소 생성 승인을 기다리는 중이며 공개 배포는 아직 수행하지 않았다.

## 완료한 준비 작업

- 저장소 상태: 로컬 Git 저장소 `master`, 준비 커밋 `f57ab0f1e83b33a2a46d5596738a85317b9e36c1`, 원격 미설정. 인증된 GitHub 계정에서 이름이 MathForge인 저장소를 확인하지 못했다.
- 공개 파일 점검: 코드·문서·설정에서 흔한 토큰, 개인 키, 비밀번호 패턴을 검색했으며 발견하지 못했다. 프로젝트 문서에서 사용자 프로필·로컬 경로 패턴도 검색했으며 발견하지 못했다. `node_modules/`, `dist/`, `.playwright-cli/`, 실험용 `output/`, 환경 파일을 `.gitignore`에서 제외한다.
- 개인정보: 앱은 로그인·서버 저장소 없이 학습 기록을 브라우저 IndexedDB에 보관하고, 테마 설정을 localStorage에 저장한다. 문항 생성 과정의 외부 API 호출은 Phase 4 브라우저 관측에서 0건이었다.
- 의존성: 설치된 100개 패키지 manifest의 라이선스 표기를 확인했다(MIT 82, ISC 5, Apache-2.0 3, BSD-3-Clause 1, CC-BY-4.0 1). 설치 트리 범위의 패키지 manifest에서 라이선스 메타데이터 누락은 0개였다. 최종 공개 시 lockfile 및 각 배포물의 고지 의무를 다시 확인해야 한다.
- 프로젝트 자체 라이선스: 아직 선택되지 않아 `LICENSE`를 추가하지 않았다. README에서 이 상태와 공개 저장소의 권리 한계를 알린다.
- CI/CD: GitHub Actions 검증과 Pages workflow가 존재한다. 검증 workflow Node 버전을 배포 workflow와 동일하게 24로 맞췄고, Pages workflow에 `actions/configure-pages@v5` 초기화 단계를 추가했다. 실제 GitHub 실행은 원격 저장소가 없어 아직 확인할 수 없다.
- README와 공개 제외 규칙을 추가했다. 기능 코드 변경은 없다.

## 로컬 검증

Phase 5 변경 후 `npm run check`는 종료 코드 0으로 통과했다. TypeScript 검사 성공, Vitest 5개 파일·40개 테스트 통과, 실험 70개 코호트·700,000회 요청/생성, 요청 실패 0·검증 실패 0을 기록했다. `$env:GITHUB_ACTIONS='true'; npm run build`도 종료 코드 0으로 완료했고 `/MathForge/` base를 사용하는 Pages 산출물을 생성했다. 빌드 출력 기준 앱 JS 316.95 kB (gzip 98.20 kB), KaTeX JS 261.80 kB (gzip 77.87 kB), CSS 69.81 kB (gzip 16.52 kB)다.

Pages workflow는 `main` 또는 `master` 브랜치 push 후 체크와 빌드를 수행하고, 성공하면 Pages artifact를 배포한다. YAML 파일과 로컬 빌드는 확인했으나 GitHub hosted runner, repository Pages 설정 및 원격 workflow 실행은 원격 저장소가 없어 확인할 수 없었다.

## 배포 정보

| 항목 | 결과 |
|---|---|
| GitHub 원격 URL | 없음 |
| 저장소 공개 여부 | 미생성, 승인 대기 |
| 공개 URL | 없음 |
| 공개 배포 commit SHA | 없음 (원격 승인 전 로컬 준비 commit: `f57ab0f1e83b33a2a46d5596738a85317b9e36c1`) |
| CI/CD 실행 | 원격 workflow 미실행 |
| 실제 공개 서비스 검증 | 미실행 |

## 공개 배포 전 남은 승인 및 검증

1. MathForge 공개 GitHub 저장소를 새로 만들고 코드를 공개하는 승인
2. 프로젝트 자체 라이선스 결정 또는 무라이선스 상태로 공개 진행 결정
3. 초기 commit과 원격 push 후 GitHub Actions/Pages 활성화 및 실행 확인
4. 실제 공개 URL에서 생성·채점·IndexedDB 저장/복원·시험지 인쇄·모바일·새로고침·콘솔·네트워크 검사

교육과정 지원은 일부 성취기준 범위이며 전체 교육과정 지원을 의미하지 않는다. 난이도는 보정되지 않은 규칙 기반 추정치다. 교사 검토 및 학생 사용 평가가 완료된 것으로 표시하지 않는다.

