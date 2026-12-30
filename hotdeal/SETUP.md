# 오늘의 핫템 (Every Hotdeal) — 연동 3단계 안내

`hotdeal/`은 쿠팡 파트너스 기반 **요즘 핫템 최저가 추천** 서브페이지입니다.
지금은 **샘플 큐레이션 화면**(`deals.json`의 `isDemo: true`, 예시 가격 구간)으로만 동작하며, 아래 3가지를 하면 실제 제휴 위젯·상품으로 바뀝니다.

- 페이지 주소: `https://mickey0183.github.io/every-ai-vision/hotdeal/`
- 데이터: `hotdeal/deals.json` (프론트가 `fetch('./deals.json')`로 읽음)
- 갱신 스크립트: `scripts/fetch_coupang_deals.py` (표준 라이브러리만 사용, HMAC-SHA256 서명)
- 워크플로: `.github/workflows/update-hotdeal.yml` (매일 09:00 · 19:00 KST + 수동 실행)
  - 이 PR에는 같은 내용의 복사본이 `hotdeal/update-hotdeal.workflow.yml` 에 들어 있습니다(아래 ③-0 참고).

> 모두 **본인 쿠팡 파트너스 계정**에서 직접 하는 단계입니다. (로그인·본인 확인이 필요한 절차는 대신할 수 없습니다.)
> 세 단계는 순서대로 하지 않아도 되며, 하나만 끝내도 그 기능부터 바로 동작합니다.

---

## ① 쿠팡 파트너스 채널(활동 사이트) 등록

쿠팡 파트너스는 활동 채널을 등록해야 승인·정산이 됩니다.

1. <https://partners.coupang.com> 로그인 → **채널 등록 / 활동 채널 관리** 메뉴로 이동
2. 채널 유형에서 **웹사이트(직접 운영)** 를 선택하고 주소에 아래를 입력
   - `https://mickey0183.github.io/every-ai-vision/hotdeal/`
3. **스크린샷 첨부**: 페이지 상단·하단에 대가성 고지 문구가 보이도록 캡처한 이미지 1~2장
   - 고지 문구(이미 페이지에 있음): `이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.`
   - 히어로 상단의 `샘플 큐레이션 화면 · Open API 키 연동 전` 배지는 연동 후 자동으로 사라지지 않으므로, 채널 심사용 캡처는 연동(②·③) 후에 찍는 것을 권장합니다.
4. 저장 후 심사 결과를 기다립니다. (채널 승인 전에는 제휴 링크가 정산되지 않을 수 있습니다.)

---

## ② 검색바 위젯 `id` / `trackingCode` 넣기

히어로의 `#coupang-widget-slot` 자리에 **쿠팡 파트너스 공식 검색 위젯**을 자동 마운트합니다.

1. 쿠팡 파트너스 → **링크 생성 → 검색창(검색 위젯)** → 키워드 입력 → 위젯 코드 생성
2. 생성된 코드에서 두 값만 확인합니다.

   ```html
   <script src="https://ads-partners.coupang.com/g.js"></script>
   <script>
     new PartnersCoupang.G({"id":1234567,"template":"search","trackingCode":"AF1234567", ...});
   </script>
   ```

   - 위젯 ID → `searchWidgetId` 에 `'1234567'` (문자열)
   - `AF…` 코드 → `trackingCode` 에 `'AF1234567'`

3. `hotdeal/index.html` 상단 스크립트의 설정값을 채웁니다.

   ```js
   window.COUPANG_PARTNERS_CONFIG = { trackingCode: 'AF1234567', searchWidgetId: '1234567' };
   ```

   선택값(필요할 때만 추가): `template`(기본 `'search'`), `width`(기본 `'100%'`), `height`(기본 `64`).

4. 커밋·PR → 머지·배포 후 페이지를 열면, 공식 스크립트(`https://ads-partners.coupang.com/g.js`)가 로드되어 슬롯에 위젯이 표시되고 자체 검색바는 숨겨집니다.
   - 값이 비어 있으면 자체 검색바가 그대로 보이며, 이 검색바는 제휴 추적 없이 쿠팡 일반 검색(`https://www.coupang.com/np/search?q=키워드`)으로만 이동합니다.
   - 위젯 스크립트가 실패하거나 2.5초 안에 iframe이 생기지 않으면 자동으로 자체 검색바로 되돌아갑니다.

---

## ③ Open API 키를 GitHub Repository Secrets에 등록

매일 09:00·19:00(KST)에 실제 상품·가격으로 `hotdeal/deals.json`을 갱신하게 합니다.

### ③-0. 워크플로 파일 위치 옮기기 (처음 한 번)

저장소에 연결된 GitHub 토큰이 `.github/workflows` 경로에 파일을 직접 만들 권한이 없어, 이 PR에는 워크플로가 `hotdeal/update-hotdeal.workflow.yml` 복사본으로 포함되어 있습니다. 머지 후 GitHub 웹에서 한 번만 옮겨 주세요.

1. 저장소에서 `hotdeal/update-hotdeal.workflow.yml` 파일을 연다
2. 연필(Edit) 아이콘을 눌러 파일 이름 경로를 `.github/workflows/update-hotdeal.yml` 로 바꾼다
3. 맨 위 `# ── 설치 방법` 안내 주석 5줄을 지우고 **Commit changes**

(저장소에 연결된 GitHub 앱에 `Workflows: Read and write` 권한을 주면 이런 수동 단계 없이도 동작합니다.)

1. 쿠팡 파트너스 → **오픈 API 신청** → Access Key / Secret Key 발급
   - `COUPANG_SUB_ID` 는 본인이 정하는 추적용 문자열입니다(예: `hotdeal-web`). API 호출 시 `subId` 파라미터로 전달되어 정산·유입 구분에 쓰입니다.
2. GitHub 저장소 `Mickey0183/every-ai-vision` → **Settings → Secrets and variables → Actions → New repository secret** 에 3개 등록

   | Secret 이름 | 값 |
   | --- | --- |
   | `COUPANG_ACCESS_KEY` | 발급받은 Access Key |
   | `COUPANG_SECRET_KEY` | 발급받은 Secret Key |
   | `COUPANG_SUB_ID` | 본인이 정한 추적 ID (예: `hotdeal-web`) |

3. **Actions 탭 → `Update Hotdeal Deals` → Run workflow** 로 한 번 수동 실행해 확인합니다.
   - 실행 후 `hotdeal/deals.json` 이 바뀌면 워크플로가 자동 커밋(`chore(hotdeal): 쿠팡 Open API로 오늘의 핫템 갱신`) → GitHub Pages 자동 배포
   - 상품 목록(상품 ID·가격·URL)이 이전과 같으면 커밋하지 않습니다.
   - Secret이 하나라도 없으면 워크플로는 Notice만 남기고 아무것도 변경하지 않고 끝납니다.
   - Actions 탭 목록에 `Update Hotdeal Deals`가 안 보이면 ③-0의 파일 위치를 아직 옮기지 않은 것입니다.
   - API 오류가 나면 기존 `deals.json`을 유지한 채 해당 실행만 실패로 표시됩니다.

### 로컬에서 미리 확인하기

```bash
# 키 없이 실행 → 기존 deals.json 유지, exit 0
python3 scripts/fetch_coupang_deals.py

# 키를 넣고 실행 → hotdeal/deals.json 갱신
COUPANG_ACCESS_KEY='...' COUPANG_SECRET_KEY='...' COUPANG_SUB_ID='hotdeal-web' \
  python3 scripts/fetch_coupang_deals.py
```

---

## 연동 후 달라지는 것

| 항목 | 연동 전 (현재) | 연동 후 |
| --- | --- | --- |
| `deals.json` `isDemo` | `true` | `false` |
| 상품 카드 | 샘플 큐레이션 15개, 예시 시세 구간 | Open API 골드박스 + 카테고리 베스트 상품 |
| 카드 버튼 링크 | 쿠팡 일반 검색 URL (추적 없음) | API가 돌려준 제휴 상품 URL (`subId` 포함) |
| 할인율 배지 | `-32% 예시` | Open API는 정가를 제공하지 않으므로 배지 없음(할인율순 정렬에서는 뒤로) |
| 이미지 | 카테고리 라인 아트 SVG | 상품 이미지 (`productImage`, 실패 시 SVG로 자동 대체) |
| 검색바 | 자체 검색바 | `COUPANG_PARTNERS_CONFIG` 입력 시 공식 검색 위젯 |

## 주의 사항

- 고지 문구(`이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.`)는 상단 고지 바와 하단 푸터에 **고정**되어 있습니다. 삭제하지 마세요.
- 쿠팡 파트너스 정책상 허용되지 않는 표현(최저가 보장 등)이나 과장 문구를 상품 코멘트에 넣지 않습니다. 스크립트가 만드는 코멘트는 `로켓배송 · {카테고리} 베스트 인기 상품` 형태의 사실 문구만 사용합니다.
- Access Key / Secret Key / `trackingCode`는 코드·PR 본문에 직접 적지 말고, 키는 GitHub Secrets에만 둡니다. (`trackingCode`는 위젯 태그에 공개되는 값이지만 키와 혼동하지 마세요.)
- API 호출 한도는 계정 등급에 따라 다릅니다. 하루 2회(골드박스 1회 + 베스트 9회 = 10회 내외)만 호출합니다.
