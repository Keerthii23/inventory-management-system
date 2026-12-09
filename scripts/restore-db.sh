#!/usr/bin/env bash
set -euo pipefail

: "${MONGO_URI:?Set MONGO_URI before running a database restore}"

if [[ $# -ne 1 ]]; then
  echo "Usage: MONGO_URI=... bash scripts/restore-db.sh <backup.archive.gz>" >&2
  exit 2
fi

ARCHIVE_PATH="$1"
if [[ ! -f "$ARCHIVE_PATH" ]]; then
  echo "Backup archive not found: $ARCHIVE_PATH" >&2
  exit 2
fi

if [[ -f "$ARCHIVE_PATH.sha256" ]]; then
  sha256sum --check "$ARCHIVE_PATH.sha256"
fi

echo "WARNING: --drop replaces collections present in this backup."
read -r -p "Type RESTORE to continue: " CONFIRMATION
if [[ "$CONFIRMATION" != "RESTORE" ]]; then
  echo "Restore cancelled."
  exit 1
fi

mongorestore --uri="$MONGO_URI" --archive="$ARCHIVE_PATH" --gzip --drop
echo "Restore completed."
