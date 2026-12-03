#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "Cách dùng: ./scripts/release.sh v1.0.1" >&2
  exit 1
fi

TAG="$1"
if [[ ! "$TAG" =~ ^v[0-9]+\.[0-9]+\.[0-9]+([.-][0-9A-Za-z.-]+)?$ ]]; then
  echo "Tag phải bắt đầu bằng 'v' theo định dạng semver, ví dụ: v1.0.1" >&2
  exit 1
fi

if [[ -n "$(git status --porcelain)" ]]; then
  echo "Working tree đang có thay đổi chưa commit. Hãy commit trước khi tạo tag." >&2
  exit 1
fi

git push origin HEAD
git tag -a "$TAG" -m "Release $TAG"
git push origin "$TAG"

echo "Đã đẩy tag $TAG lên GitHub. GitHub Actions sẽ tự động build, merge vào nhánh production và deploy lên VPS."
