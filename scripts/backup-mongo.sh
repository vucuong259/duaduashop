#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$(dirname "$SCRIPT_DIR")"
BACKUP_DIR="$APP_DIR/backups"
ENV_FILE="$APP_DIR/.env.prod"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Không tìm thấy $ENV_FILE" >&2
  exit 1
fi

set -a
# shellcheck disable=SC1090
source "$ENV_FILE"
set +a

mkdir -p "$BACKUP_DIR"
TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
OUT_FILE="$BACKUP_DIR/duaduashop-$TIMESTAMP.archive.gz"

docker exec duaduashop-mongo-prod mongodump \
  --username "$MONGO_INITDB_ROOT_USERNAME" \
  --password "$MONGO_INITDB_ROOT_PASSWORD" \
  --authenticationDatabase admin \
  --db duaduashop \
  --archive \
  --gzip > "$OUT_FILE"

echo "Đã tạo bản sao lưu: $OUT_FILE"

# Giữ lại 14 bản sao lưu gần nhất
ls -1t "$BACKUP_DIR"/duaduashop-*.archive.gz 2>/dev/null | tail -n +15 | while IFS= read -r old_file; do
  rm -f "$old_file"
done
