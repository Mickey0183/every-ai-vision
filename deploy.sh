#!/usr/bin/env bash
# EVERY AI 비전 포트폴리오 — GitHub Pages 배포 스크립트
# 저장소가 아직 없을 때 한 번만 실행하면 push와 Pages 활성화까지 끝납니다.
#   사용법: ./deploy.sh            (저장소 Mickey0183/every-ai-vision 기준)
set -euo pipefail

REPO="${REPO:-Mickey0183/every-ai-vision}"
BRANCH="main"

echo "→ 저장소 확인: $REPO"
if ! gh api "repos/$REPO" >/dev/null 2>&1; then
  echo "  저장소가 없습니다. GitHub에서 public 저장소를 먼저 만들어 주세요:"
  echo "  https://github.com/new  (name: every-ai-vision, Public, README 없이)"
  exit 1
fi

echo "→ 원격 설정 및 push"
git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/$REPO.git"
git push -u origin "$BRANCH"

echo "→ GitHub Pages 활성화 (main / 루트)"
gh api -X POST "repos/$REPO/pages" \
  -f "source[branch]=$BRANCH" -f "source[path]=/" >/dev/null 2>&1 \
  || gh api -X PUT "repos/$REPO/pages" \
       -f "source[branch]=$BRANCH" -f "source[path]=/" >/dev/null 2>&1 \
  || echo "  (이미 활성화되어 있거나 설정이 필요합니다)"

echo "→ 빌드 대기"
for i in $(seq 1 30); do
  status=$(gh api "repos/$REPO/pages/builds/latest" --jq '.status' 2>/dev/null || echo "pending")
  echo "  [$i] $status"
  [ "$status" = "built" ] && break
  sleep 6
done

URL=$(gh api "repos/$REPO/pages" --jq '.html_url' 2>/dev/null || echo "https://mickey0183.github.io/every-ai-vision/")
echo "→ 라이브: $URL"
curl -s -o /dev/null -w "  HTTP %{http_code}\n" "$URL"
