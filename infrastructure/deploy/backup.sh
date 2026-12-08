#!/usr/bin/env bash
# Dumps the Deski database.
#   ./backup.sh              nightly (cron): a local copy, plus an encrypted copy sent to R2
#   ./backup.sh --local <label>   before a release (deploy.sh): a local copy only
#
# Off-site copies are encrypted with age to BACKUP_AGE_RECIPIENT (a public key;
# the private key lives off this server, in the password manager) and uploaded
# with rclone to BACKUP_REMOTE (e.g. r2:deski-backups). R2 deletes them after
# 30 days (a lifecycle rule on the bucket). Settings: backup.env.
set -euo pipefail
cd "$(dirname "$0")"

KEEP_LOCAL=7
mode=nightly
label="nightly"
if [[ "${1:-}" == "--local" ]]; then
    mode=local
    label="${2:?usage: backup.sh --local <label>}"
fi

mkdir -p backups
chmod 700 backups
file="backups/deski-$(date -u +%Y%m%dT%H%M%SZ)-${label}.dump"

# Custom format: compressed, and pg_restore can restore it table by table.
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom' >"$file.partial"
# A dump the tools cannot list is not a backup.
docker compose exec -T db pg_restore --list >/dev/null <"$file.partial"
mv "$file.partial" "$file"
chmod 600 "$file"
echo "Saved $file ($(du -h "$file" | cut -f1))"

# Keep the newest few of each kind.
ls -1t backups/*-"${label%%-*}"*.dump 2>/dev/null | tail -n +$((KEEP_LOCAL + 1)) | xargs -r rm --

[[ "$mode" == local ]] && exit 0

# shellcheck source=/dev/null
source backup.env
: "${BACKUP_AGE_RECIPIENT:?set in backup.env}" "${BACKUP_REMOTE:?set in backup.env}"
age --recipient "$BACKUP_AGE_RECIPIENT" --output "$file.age" "$file"
rclone copyto --s3-no-check-bucket "$file.age" "$BACKUP_REMOTE/$(basename "$file").age"
rm -- "$file.age"
echo "Uploaded to $BACKUP_REMOTE"

# Tells the uptime monitor the backup ran; it alerts when a night is missed.
if [[ -n "${BACKUP_HEARTBEAT_URL:-}" ]]; then
    curl -fsS --max-time 10 "$BACKUP_HEARTBEAT_URL" >/dev/null
fi
