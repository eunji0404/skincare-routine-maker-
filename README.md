# 내 화장대

이미 가진 화장품으로 오늘 피부 상태에 맞는 조합을 고르고, 사용 기록을 남기는 웹앱입니다.

## 실행 방법

1. [Node.js](https://nodejs.org) LTS 버전을 설치합니다.
2. 이 폴더에서 터미널을 열고 아래 명령을 차례로 실행합니다.

```bash
npm install
npm run dev
```

3. 브라우저에서 http://localhost:3000 을 엽니다.

Supabase를 연결하기 전에는 제품이 이 컴퓨터의 `.data` 폴더에만 저장됩니다.

## Supabase 연결하기

1. [supabase.com](https://supabase.com)에 가입하고 **New project**로 프로젝트를 만듭니다.
2. 왼쪽 메뉴의 **SQL Editor**를 열고, `supabase/schema.sql` 파일 내용을 전부 붙여 넣은 뒤 **Run**을 누릅니다.
3. `.env.example` 파일을 복사해 이름을 `.env.local`로 바꿉니다.
4. `.env.local`에 값 두 개를 채웁니다.
   - `SUPABASE_URL`: 화면 위쪽 **Connect** 버튼을 누르면 나오는 Project URL
   - `SUPABASE_SECRET_KEY`: **Settings > API Keys**의 Secret key (`sb_secret_`로 시작)
5. 터미널에서 `Ctrl + C`로 앱을 끄고 `npm run dev`로 다시 켭니다. "이 컴퓨터에만 저장돼요" 문구가 사라지면 연결된 것입니다.

Secret key는 데이터를 모두 읽고 지울 수 있는 열쇠입니다. 채팅이나 GitHub에 올리지 마세요.

`supabase/schema.sql`이 바뀐 버전을 받았다면 2번을 한 번 더 하면 됩니다. 저장한 제품은 지워지지 않습니다.

## AI 연결하기

1. [Claude Console](https://platform.claude.com)에 가입하고 크레딧을 충전합니다. 쓴 만큼 요금이 나가니 지출 한도도 정해 두세요.
2. **API Keys**에서 키를 만들어 `.env.local`의 `ANTHROPIC_API_KEY`에 넣습니다.
3. 앱을 껐다 켜면 제품 추가 화면에 "AI로 찾기"가 나옵니다.

키가 없어도 직접 입력으로 등록할 수 있습니다.

## AI와 규칙의 역할

- **AI** (`lib/product-finder.ts`): 사진 읽기, 웹에서 전성분과 공개 함량 찾기, 용기 생김새 읽기
- **그림** (`components/bottle.tsx`): AI가 읽은 모양, 색, 투명한 정도로 유리병을 그립니다. 이미지 생성 AI는 쓰지 않습니다.
- **규칙** (`lib/understand.ts`): "수분 세럼이에요", "PDRN 효과는 보기 어려워요" 같은 판단. 성분별 기준과 출처가 표로 적혀 있습니다.

- **조합 규칙** (`lib/rules.ts`): 함께 쓰면 자극이 될 수 있는 액티브 조합과 출처. AI는 관여하지 않습니다.
- **기록판 계산** (`lib/actives.ts`): 사용자가 정한 간격과 조합 규칙으로 쉬는 날을 계산합니다. 약이 든 액티브는 앱이 조합 때문에 쉬라고 하지 않고, 확인하라고만 합니다.

규칙을 고쳤다면 `npm test`로 확인하세요.

## 폴더 구조

- `app/`: 화면. `page.tsx`(홈), `vanity/`(내 화장대), `today/`(오늘의 조합), `logs/`(기록)
- `components/`: 여러 화면에서 같이 쓰는 부품
- `lib/`: 화면과 상관없는 규칙과 계산, 저장
- `supabase/`: Supabase에 만들 표

## 진행 상황

- [x] 1단계: 기본 레이아웃, 모바일 화면
- [x] 2단계: 제품 수동 등록(클렌징 포함), Supabase 저장, 목록
- [x] 3단계: 성분표 사진에서 성분 추출
- [x] 4단계: 제품명 인식, 웹 검색으로 성분과 제형 점수, 성분으로 본 한 줄 평, 용기 그림
- [x] 추가: 유통기한(선택) 입력, 30일 안으로 남거나 지나면 화장대에 표시
- [x] 5단계: 액티브 감지, 기록판(홈에는 액티브만 표시), 사용 간격 설정
- [ ] 6단계: 오늘의 조합 추천(피부 상태 + 그날 쓴 클렌징 + 액티브 기록)
- [ ] 7단계: 사용 기록(클렌징 포함), 아침 피부 기록
- [ ] 8단계: 예시 데이터, 배포
