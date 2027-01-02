# 지원금킥

20대부터 60대 이상까지, 몰라서 못 받는 정부 지원금과 숨은 돈을 찾아주는 토스 미니앱이에요.

## 실행

Node 24 이상을 권장해요.

```
npm install
npm run dev
npm test
npm run build
```

## 내용 고치기

- 지원금 조건과 금액: `data/programs.json` (신청 링크는 기사·블로그 금지, 공식 신청 페이지만. 새 공식 사이트는 `src/match.test.ts`의 `OFFICIAL_HOSTS`에 추가)
- 접수가 끝난 지원금: 마감이 확인되면 `closed`는 `true`, `phase`는 `soon`, `timing`은 `지금은 마감 · 2027년 공고 확인`처럼 마감이 먼저 보이게 쓰고, `sourceLabel`에 "신청"을 쓰지 않아요. 접수가 다시 열리면 `closed`를 지우고 `now`와 신청 링크로 바꿔요.
- 숨은 돈 조회처: `data/hidden.json`
- 지역 정책: `public-data/policies.json` (자동 생성)

앱은 이 저장소 `main`의 위 파일을 바로 읽어요(`src/remote.ts`의 `BASE`). 파일만 고쳐도 앱을 다시 심사받지 않고 반영되고, 인터넷이 안 되면 앱에 들어 있는 정보를 보여줘요. 저장소는 공개(Public)여야 해요.

## 지역 정책 자동 업데이트

1. 온통청년(youthcenter.go.kr)에서 청년정책 오픈 API 인증키를 신청해요.
2. 저장소 Settings > Secrets and variables > Actions에 `YOUTH_CENTER_KEY`로 등록해요.
3. Actions 탭에서 `update-data`를 한 번 실행해 결과를 확인해요.

실제 인증키로는 아직 실행해 보지 않았어요.

## 출시 전 할 일

1. 앱인토스 콘솔에 앱을 등록하고 appName을 `apps-in-toss.config.ts`와 맞춰요. 지금 값은 `jiwongeumkick`이에요.
2. `npx ait token add`로 키를 등록한 뒤 `npm run deploy`로 올려요.
3. 토스 앱에서 저장과 외부 링크를 확인해요.
4. 검수를 요청해요.
