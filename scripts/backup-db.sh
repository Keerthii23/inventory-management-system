#!/usr/bin/env bash
set -euo pipefail

: "${MONGO_URI:?Set MONGO_URI before running a database backup}"

BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
ARCHIVE_PATH="$BACKUP_DIR/inventory-$TIMESTAMP.archive.gz"

mkdir -p "$BACKUP_DIR"
mongodump --uri="$MONGO_URI" --archive="$ARCHIVE_PATH" --gzip
sha256sum "$ARCHIVE_PATH" > "$ARCHIVE_PATH.sha256"

printf 'Backup created: %s\n' "$ARCHIVE_PATH"
printf 'Checksum file: %s\n' "$ARCHIVE_PATH.sha256"
