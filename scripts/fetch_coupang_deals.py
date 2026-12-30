#!/usr/bin/env python3
"""쿠팡 파트너스 Open API → hotdeal/deals.json 갱신 스크립트.

- 환경변수 COUPANG_ACCESS_KEY / COUPANG_SECRET_KEY / COUPANG_SUB_ID 가 모두 있을 때만
  쿠팡 파트너스 Open API(api-gateway.coupang.com, HMAC-SHA256 서명)를 호출해
  골드박스(Goldbox)·카테고리 베스트 상품으로 hotdeal/deals.json 을 갱신한다.
- 키가 하나라도 없으면 기존 deals.json 을 그대로 두고 안전하게 종료한다(exit 0).
- 상품이 바뀌지 않았으면 파일을 다시 쓰지 않는다.
- 표준 라이브러리만 사용한다(워크플로에서 pip install 불필요).

사용 예:
    COUPANG_ACCESS_KEY=... COUPANG_SECRET_KEY=... COUPANG_SUB_ID=hotdeal-web \\
        python3 scripts/fetch_coupang_deals.py
"""
from __future__ import annotations

import hashlib
import hmac
import json
import os
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DEALS_PATH = REPO_ROOT / "hotdeal" / "deals.json"

DOMAIN = "https://api-gateway.coupang.com"
PRODUCTS_BASE = "/v2/providers/affiliate_open_api/apis/openapi/v1/products"
KST = timezone(timedelta(hours=9))

DISCLOSURE = "이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다."
NOTICE = "쿠팡 파트너스 Open API로 갱신된 상품 목록입니다. 가격·재고·배송 조건은 쿠팡 판매 페이지 기준이며 시점에 따라 달라질 수 있습니다."

CATEGORIES = [
    {"id": "all", "label": "전체"},
    {"id": "tech", "label": "가전·디지털"},
    {"id": "living", "label": "생활·리빙"},
    {"id": "beauty", "label": "뷰티·헬스"},
    {"id": "food", "label": "식품·간편식"},
    {"id": "travel", "label": "여행·아웃도어"},
]

# (우리 카테고리 id, 라벨, 조회할 쿠팡 카테고리 ID 목록, 카테고리당 limit)
CATEGORY_PLAN = [
    ("tech", "가전·디지털", ["1016"], 4),            # 가전디지털
    ("living", "생활·리빙", ["1014", "1015"], 3),      # 생활용품, 홈인테리어
    ("beauty", "뷰티·헬스", ["1010", "1024"], 3),      # 뷰티, 헬스/건강식품
    ("food", "식품·간편식", ["1012"], 4),              # 식품
    ("travel", "여행·아웃도어", ["1026", "1017"], 3),   # 해외여행, 스포츠/레저
]

COUPANG_CATEGORY_TO_OURS = {
    "1016": "tech",
    "1013": "living", "1014": "living", "1015": "living", "1021": "living",
    "1010": "beauty", "1024": "beauty",
    "1012": "food",
    "1017": "travel", "1025": "travel", "1026": "travel",
}

LABEL_BY_ID = {c["id"]: c["label"] for c in CATEGORIES}


def log(msg: str) -> None:
    print(msg, flush=True)


def warn(msg: str) -> None:
    print(msg, file=sys.stderr, flush=True)


def build_authorization(method: str, path: str, query: str, access_key: str, secret_key: str) -> str:
    """쿠팡 파트너스 Open API CEA HMAC-SHA256 Authorization 헤더 생성."""
    signed_date = datetime.now(timezone.utc).strftime("%y%m%dT%H%M%SZ")
    message = signed_date + method + path + query
    signature = hmac.new(secret_key.encode("utf-8"), message.encode("utf-8"), hashlib.sha256).hexdigest()
    return (
        f"CEA algorithm=HmacSHA256, access-key={access_key}, "
        f"signed-date={signed_date}, signature={signature}"
    )


def api_get(path: str, params: dict, access_key: str, secret_key: str):
    """GET 요청 1회. 쿠팡 API는 HTTP 200이어도 rCode를 확인해야 한다."""
    query = urllib.parse.urlencode(params)
    authorization = build_authorization("GET", path, query, access_key, secret_key)
    url = DOMAIN + path + ("?" + query if query else "")
    req = urllib.request.Request(
        url,
        method="GET",
        headers={
            "Authorization": authorization,
            "Content-Type": "application/json;charset=UTF-8",
        },
    )
    with urllib.request.urlopen(req, timeout=25) as resp:
        payload = json.loads(resp.read().decode("utf-8"))
    rcode = str(payload.get("rCode", "0"))
    if rcode not in ("0", "200"):
        raise RuntimeError(f"쿠팡 API 오류: rCode={payload.get('rCode')} rMessage={payload.get('rMessage')}")
    return payload.get("data")


def as_product_list(data) -> list:
    """골드박스·베스트 응답은 list, 검색 응답은 {productData: [...]} 형태."""
    if isinstance(data, list):
        return data
    if isinstance(data, dict):
        for key in ("productData", "products", "items"):
            if isinstance(data.get(key), list):
                return data[key]
    return []


def clean_title(name: str, limit: int = 64) -> str:
    name = " ".join((name or "").split())
    if len(name) <= limit:
        return name
    return name[: limit - 1].rstrip() + "…"


def to_deal(product: dict, our_category: str, popularity: int, fetched_at: str) -> dict | None:
    product_id = str(product.get("productId") or "").strip()
    name = " ".join(str(product.get("productName") or "").split())
    if not product_id or not name:
        return None
    try:
        price = int(product.get("productPrice") or 0)
    except (TypeError, ValueError):
        price = 0
    rocket = bool(product.get("isRocket"))
    label = LABEL_BY_ID.get(our_category, our_category)
    comment = ("로켓배송 · " if rocket else "") + f"{label} 베스트 인기 상품"
    url = str(product.get("productUrl") or product.get("shortUrl") or "").strip()
    return {
        "id": product_id,
        "category": our_category,
        "title": clean_title(name),
        "comment": comment,
        "searchQuery": name,
        "tags": [],
        "priceLabel": f"{price:,}원" if price > 0 else "가격 확인",
        "price": price,
        "priceFrom": price if price > 0 else None,
        "priceTo": price if price > 0 else None,
        "discountRate": None,  # Open API는 정가(할인 전 가격)를 주지 않아 할인율을 계산하지 않는다.
        "popularity": max(1, popularity),
        "url": url,
        "image": str(product.get("productImage") or "").strip(),
        "categoryName": str(product.get("categoryName") or "").strip(),
        "isRocket": rocket,
        "isFreeShipping": bool(product.get("isFreeShipping")),
        "isDemo": False,
        "fetchedAt": fetched_at,
    }


def guess_category(product: dict) -> str:
    cat_id = str(product.get("categoryId") or "").strip()
    if cat_id in COUPANG_CATEGORY_TO_OURS:
        return COUPANG_CATEGORY_TO_OURS[cat_id]
    name = str(product.get("categoryName") or "")
    if any(k in name for k in ("가전", "디지털", "컴퓨터", "모바일", "태블릿")):
        return "tech"
    if any(k in name for k in ("뷰티", "헬스", "화장품", "건강")):
        return "beauty"
    if any(k in name for k in ("식품", "가공", "커피", "간편")):
        return "food"
    if any(k in name for k in ("여행", "스포츠", "레저", "아웃도어", "캠핑")):
        return "travel"
    return "living"


def collect_products(access_key: str, secret_key: str, sub_id: str, now: datetime):
    """골드박스 + 카테고리 베스트 상품을 모아 (deal dict 리스트)로 반환."""
    fetched_at = now.isoformat(timespec="seconds")
    seen: set[str] = set()
    deals: list[dict] = []
    popularity = 100

    def add(product: dict, category: str) -> None:
        nonlocal popularity
        pid = str(product.get("productId") or "").strip()
        if not pid or pid in seen:
            return
        deal = to_deal(product, category, popularity, fetched_at)
        if not deal:
            return
        seen.add(pid)
        deals.append(deal)
        popularity = max(1, popularity - 2)

    # 1) 골드박스 (상한 limit=10)
    try:
        goldbox = as_product_list(api_get(f"{PRODUCTS_BASE}/goldbox", {"limit": 10, "subId": sub_id}, access_key, secret_key))
        log(f"골드박스 상품 {len(goldbox)}건 수신")
        for product in goldbox[:10]:
            add(product, guess_category(product))
    except (urllib.error.URLError, urllib.error.HTTPError, RuntimeError, ValueError) as exc:
        warn(f"골드박스 조회 실패(건너뜀): {exc}")

    # 2) 카테고리별 베스트
    for our_cat, label, coupang_cats, limit in CATEGORY_PLAN:
        for coupang_cat in coupang_cats:
            path = f"{PRODUCTS_BASE}/bestcategories/{coupang_cat}"
            try:
                items = as_product_list(api_get(
                    path,
                    {"limit": limit, "subId": sub_id, "imageSize": "256x256"},
                    access_key, secret_key,
                ))
                log(f"베스트[{label} · 쿠팡 {coupang_cat}] {len(items)}건 수신")
                for product in items[:limit]:
                    add(product, our_cat)
            except (urllib.error.URLError, urllib.error.HTTPError, RuntimeError, ValueError) as exc:
                warn(f"베스트[{label} · 쿠팡 {coupang_cat}] 조회 실패(건너뜀): {exc}")

    return deals


def fingerprint(doc: dict) -> list:
    """상품 목록이 바뀌었는지 비교하기 위한 간단한 지문."""
    return [
        (str(d.get("id")), d.get("price"), d.get("url"))
        for d in (doc.get("deals") or [])
        if isinstance(d, dict)
    ]


def write_json_atomic(path: Path, doc: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=".deals-", suffix=".json", dir=str(path.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(doc, fh, ensure_ascii=False, indent=2)
            fh.write("\n")
        os.replace(tmp_name, path)
    except Exception:
        try:
            os.unlink(tmp_name)
        except OSError:
            pass
        raise


def main() -> int:
    access_key = os.environ.get("COUPANG_ACCESS_KEY", "").strip()
    secret_key = os.environ.get("COUPANG_SECRET_KEY", "").strip()
    sub_id = os.environ.get("COUPANG_SUB_ID", "").strip()

    missing = [
        name for name, value in (
            ("COUPANG_ACCESS_KEY", access_key),
            ("COUPANG_SECRET_KEY", secret_key),
            ("COUPANG_SUB_ID", sub_id),
        )
        if not value
    ]
    if missing:
        log("쿠팡 파트너스 Open API 키가 없어 건너뜁니다(기존 deals.json 유지): " + ", ".join(missing))
        return 0

    now = datetime.now(KST).replace(microsecond=0)
    try:
        deals = collect_products(access_key, secret_key, sub_id, now)
    except Exception as exc:  # 네트워크·인증 등 예상 못 한 오류 → 파일 유지, 실패로 알림
        warn(f"쿠팡 Open API 갱신 실패(기존 deals.json 유지): {exc}")
        return 1

    if not deals:
        warn("수신한 상품이 없어 기존 deals.json을 유지합니다.")
        return 1

    doc = {
        "schemaVersion": 1,
        "isDemo": False,
        "source": "coupang-open-api",
        "updatedAt": now.isoformat(timespec="seconds"),
        "notice": NOTICE,
        "disclosure": DISCLOSURE,
        "categories": CATEGORIES,
        "deals": deals,
    }

    previous = None
    if DEALS_PATH.exists():
        try:
            previous = json.loads(DEALS_PATH.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            previous = None

    if (
        isinstance(previous, dict)
        and previous.get("isDemo") is False
        and fingerprint(previous) == fingerprint(doc)
    ):
        log(f"상품 목록 변경 없음({len(deals)}건) — deals.json을 다시 쓰지 않습니다.")
        return 0

    write_json_atomic(DEALS_PATH, doc)
    log(f"hotdeal/deals.json 갱신 완료 — 상품 {len(deals)}건 (updatedAt {doc['updatedAt']})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
