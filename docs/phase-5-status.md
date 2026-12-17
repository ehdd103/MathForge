# MathForge Phase 5 — 공개 배포 상태

작성일: 2026-12-17  
상태: 공개 배포·CI/CD·브라우저 검증 완료. Phase 6 진입 가능.

## 공개 배포 결과

| 항목 | 결과 |
|---|---|
| 공개 저장소 | [ehdd103/MathForge](https://github.com/ehdd103/MathForge) |
| 공개 URL | [https://ehdd103.github.io/MathForge/](https://ehdd103.github.io/MathForge/) |
| 공개 기본 브랜치 | `master` |
| 최초 Pages 배포 성공 commit | `aaa5f3e75f5d36901857f64cbb8cc2d5f41bc05e` |
| 검증 workflow | [run 50002964424 — 성공](https://github.com/ehdd103/MathForge/actions/runs/50002964424) |
| Pages workflow | [run 50002964464 — 재실행 성공](https://github.com/ehdd103/MathForge/actions/runs/50002964464) |
| Pages 설정 | `build_type=workflow`, HTTPS 적용 |
| 프로젝트 라이선스 | 사용자가 무라이선스(기본 권리 유보) 공개를 선택. `LICENSE` 없음 |

## 공개 파일·개인정보·의존성 점검

- 최초 push 전 공개 후보 80개 파일을 확인했다. 흔한 access token, 개인 키, 비밀번호, 이메일 주소, 사용자 프로필, 로컬 경로 패턴은 staged 파일에서 발견되지 않았다.
- `.gitignore`는 `node_modules/`, `dist/`, `.playwright-cli/`, 실험 산출물 `output/`, 환경 파일을 공개 후보에서 제외한다. `docs/experiments/`의 계획된 재현 원자료는 보존한다.
- Git commit에는 개인 이메일 대신 계정의 GitHub noreply 주소를 사용했다.
- 학습 기록은 브라우저 IndexedDB, 테마는 localStorage에 남는다. 로그인이나 서버 저장은 없다. 생성·채점 과정에서 외부 API를 사용하지 않는다.
- 설치된 100개 package manifest의 라이선스 표기: MIT 82, ISC 5, Apache-2.0 3, BSD-3-Clause 1, CC-BY-4.0 1. manifest 메타데이터 누락은 0개였다. 각 배포물의 고지 의무는 의존성 업데이트 때 다시 확인한다.
- 저장소 공개는 사용자가 승인했고, 프로젝트 자체 라이선스를 부여하지 않는 선택도 승인했다. README에 코드 재사용 허가가 부여되지 않았음을 명시했다.

## CI/CD와 로컬 빌드

- `npm run check`: GitHub Actions 성공. 타입 검사, Vitest 5개 파일·40개 테스트, 14×5 생성 실험 70개 코호트·700,000회 요청/생성 완료. 요청 실패 0, 검증 실패 0.
- GitHub Pages workflow: 초기 실행은 저장소 Pages 사이트가 비활성화되어 `configure-pages` 단계에서 실패했다. Pages REST API에서 workflow 배포를 설정하고 같은 workflow를 재실행해 성공했다.
- 배포 workflow는 `actions/configure-pages@v5` → npm 설치·검사·빌드 → Pages artifact 업로드·배포로 동작한다. 두 workflow에서 Node.js 24를 사용한다.
- `GITHUB_ACTIONS=true npm run build`: 종료 코드 0, `/MathForge/` base 적용. 앱 JS 316.95 kB (gzip 98.20 kB), KaTeX JS 261.80 kB (gzip 77.87 kB), CSS 69.81 kB (gzip 16.52 kB).

## 실제 공개 URL 브라우저 검증

Playwright가 제어하는 Chromium에서 `https://ehdd103.github.io/MathForge/`를 열어 아래 흐름을 실행했다.

- 홈과 `#generate`, `#exam`, `#stats` 메뉴 이동 및 GitHub Pages 하위 경로 리소스 로딩 확인.
- 문항 생성 후 Seed 재현을 실행했다. 화면에 `재현 확인: 1개 문항의 fingerprint가 모두 같습니다.`가 표시됐다.
- 객관식 답을 제출해 정오답, 정답 및 단계별 해설 표시를 확인했다. 2회 제출 기록이 IndexedDB에 저장됐고 새로고침 후 통계 페이지에서 2건이 복원됐다. 오답 노트에서도 오답 문항이 보였다.
- 10문항 시험지 생성 후 PDF 저장을 확인했다. 결과 파일은 [public-exam-sample.pdf](experiments/phase-5/public-exam-sample.pdf)이며 263,624 bytes다. 모바일 화면 증거는 [mobile-exam-preview.png](experiments/phase-5/mobile-exam-preview.png)다.
- 390×844 viewport에서 문서 너비가 390px로 유지되어 가로 넘침이 없었다. 어두운 테마에서도 문서 너비가 동일하게 유지됐다.
- 브라우저 console: 오류 0, 경고 0. 관측한 외부 origin 리소스 0개. HTML·앱 JS·KaTeX JS·CSS·favicon은 Pages 도메인에서 로드됐다.
- 새로고침으로 `#generate` 상태에서 앱이 다시 로드되고 브라우저 저장 기록이 복원되는 것을 확인했다.

## 공개 후 가독성 보완

2026-12-17 사용자 화면 의견에 따라 8~13px로 지정되어 있던 작은 UI 문구를 14~15px로 키웠다. 성취기준 표기 `12인수01-02` 배지, 설명·입력 라벨·문항 메타 정보도 함께 커졌다. 주요 앱 페이지 폭은 1120px에서 1200px로 넓혔으며, 모바일 탐색 메뉴는 13px 글자와 간격 조정으로 390px 화면에 모두 표시되도록 했다.

- Pages production base와 동일한 빌드에서 TypeScript 검사 및 빌드 성공. 회귀 테스트 5개 파일·40개 통과, 전체 70개 생성 코호트에서 생성·검증 실패 0.
- Playwright 화면 점검: 1920px 데스크톱, 390px 모바일 문서 폭 390px, 메뉴 scrollWidth와 표시 너비 모두 364px. 콘솔 오류·경고 0.
- 수정 화면 증거: [데스크톱](experiments/phase-5/ui-readability-desktop.png), [모바일](experiments/phase-5/ui-readability-mobile.png).

## 한계와 완료 판정

지원 성취기준은 인공지능 수학 전체가 아닌 구현된 일부 요소에 한정된다. 난이도는 교사·학생 평가로 보정되지 않은 규칙 기반 추정치다. 교사 검토와 학생 사용 평가는 수행되지 않았다. 본 Phase는 배포 및 기술적 동작 검증 완료로 판정하며, 이를 교육 효과 검증으로 해석하지 않는다.

**Phase 5 완료. Phase 6 진입 가능.**
