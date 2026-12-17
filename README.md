# MY SPECIAL Recipe

나의 장비에 맞춘 필터커피 레시피.

원두 정보(사진 또는 직접 입력)와 내 드리퍼·필터·그라인더·취향을 바탕으로, **세계 브루어스컵 우승 레시피**나 **테츠 카스야 레시피**를 기준 삼아 필터커피 레시피를 설계하는 홈바리스타용 웹앱이에요.

## 주요 기능

- **원두 정보**: 봉투 사진을 AI가 읽어 채우거나 직접 입력 (가공 방식 15종, 로스팅 레벨, 고도, 로스팅 날짜 등)
- **기준 템플릿**: 세계 브루어스컵 우승 레시피 최근 5년(2022~2026) + 테츠 카스야 4:6 / 하이브리드 / 뉴 하이브리드
- **자동 보정**: 가공 방식, 로스팅, 고도, 경과일, 드리퍼(18종), 필터(12종), HOT/ICE, 산미·바디 취향
- **분쇄도**: 코만단테 C40 클릭 기준 (1클릭 ≈ 30μm), 다른 그라인더는 환산값 입력
- **추출 타이머**: 단계별 목표 g, 단계별 물 온도, 단계 전환 알림음
- **맛 피드백**: 평가를 저장하면 같은 원두·템플릿·HOT/ICE의 다음 레시피에 반영
- **연간 업데이트**: 최신 세계 브루어스컵 우승 레시피를 AI 웹 검색으로 찾아 템플릿 추가
- **백업**: 기록·설정을 JSON 파일로 내보내기 / 불러오기

## 폴더 구조

```
.
├── index.html          # 앱 전체 (HTML·CSS·Vanilla JS, 빌드 불필요)
├── config.js           # AI 서버 주소 설정
├── worker/             # AI 프록시 (Cloudflare Worker)
│   ├── src/index.js
│   ├── wrangler.toml
│   └── .dev.vars.example
└── README.md
```

## 1. 앱 배포 (GitHub Pages)

1. 이 저장소를 GitHub에 올려요.
2. 저장소 **Settings → Pages**에서 Source를 `Deploy from a branch`, 브랜치를 `main` / `/ (root)`로 지정해요.
3. 잠시 뒤 `https://<GitHub 아이디>.github.io/<저장소 이름>/`에서 열려요.

AI 서버 없이도 **레시피 계산, 타이머, 맛 평가, 기록, 템플릿 8종**은 모두 동작해요.
AI 기능(라벨 읽기, 최신 우승 레시피 찾기)만 2단계 설정이 필요해요.

## 2. AI 기능 켜기 (선택)

브라우저에 API 키를 넣으면 누구나 볼 수 있어서, 키는 Cloudflare Worker에만 보관하고 앱은 Worker를 호출해요.

### 준비물
- [Claude API 키](https://console.anthropic.com/)
- Cloudflare 계정 (무료 플랜으로 충분)
- Node.js 18 이상

### 배포

```bash
cd worker
# wrangler.toml의 ALLOWED_ORIGINS를 내 GitHub Pages 주소로 바꾸기
npx wrangler login
npx wrangler secret put ANTHROPIC_API_KEY   # 키 입력
npx wrangler deploy
```

배포가 끝나면 나오는 주소(예: `https://my-special-recipe-api.<이름>.workers.dev`)를 `config.js`에 넣어요.

```js
window.APP_CONFIG = {
  API_BASE: "https://my-special-recipe-api.<이름>.workers.dev"
};
```

### 로컬 테스트

```bash
# 터미널 1: Worker
cd worker && cp .dev.vars.example .dev.vars   # 키 입력
npx wrangler dev                              # http://localhost:8787

# 터미널 2: 앱
python3 -m http.server 8000                   # http://localhost:8000
```

로컬에서는 `config.js`의 `API_BASE`를 `http://localhost:8787`로 바꿔서 테스트하세요.

### 비용과 보안
- 라벨 읽기 1회와 웹 검색 1회는 Claude API 사용량으로 과금돼요. 웹 검색은 검색 횟수만큼 추가 요금이 붙어요.
- `ALLOWED_ORIGINS`는 다른 웹사이트가 내 Worker를 쓰지 못하게 막지만, 브라우저가 아닌 요청까지 완전히 막지는 못해요. 아래 두 가지를 함께 설정해 두는 걸 권장해요.
  - Claude Console에서 **월 사용 한도(spend limit)** 설정
  - Cloudflare 대시보드에서 Worker에 **Rate limiting 규칙** 추가
- API 키는 절대 `index.html`, `config.js`, `wrangler.toml`에 직접 적지 마세요.

## 데이터 저장

모든 기록과 설정은 **이 브라우저의 localStorage**에 저장돼요. 브라우저 데이터를 지우면 함께 사라지니, 설정 → **백업 파일 내보내기**로 가끔 보관해 두세요. 다른 기기에서는 **백업 불러오기**로 옮길 수 있어요.

## 레시피 설계 방식 (요약)

1. 기준 템플릿의 온도·비율·C40 클릭·푸어 구조에서 시작
2. 원두 보정: 가공 방식의 발효 강도, 로스팅 레벨, 고도, 로스팅 후 경과일
3. 장비 보정: 드리퍼·필터의 물 빠짐 속도, 하이브리드 레시피를 일반 드리퍼로 변환
4. 취향 보정: 산미(투과 비율·첫 푸어), 바디(비율·4:6 푸어 횟수)
5. HOT/ICE: ICE는 물의 60%를 뜨거운 물로 추출하고 40%는 얼음
6. 피드백: 지난 추출 평가(시큼/쓴맛/연함/무거움)로 분쇄·온도·비율 이어서 보정

각 레시피 화면의 "왜 이렇게 설계했나"에서 적용된 보정을 확인할 수 있어요.

## 참고한 레시피

- World Brewers Cup 2022~2026 우승자 레시피 (World Coffee Championships 및 공개 인터뷰·정리 자료)
- 테츠 카스야(Tetsu Kasuya) 4:6 메소드, 하이브리드, 뉴 하이브리드

공개 자료에 정확한 값이 없는 항목(일부 분쇄도·푸어 시점)은 추정값이며, 앱의 템플릿 카드에 표시돼 있어요.
