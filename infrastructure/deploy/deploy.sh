#!/usr/bin/env bash
# Releases one image tag:  ./deploy.sh <tag>      (e.g. ./deploy.sh v1.0.0)
# Rolling back is the same command with the previous tag (see README.md).
#
# Order: pull images, back up the database, apply migrations, start the API
# and wait until it is healthy, then the web. If any step fails, it stops
# there and the running version keeps serving.
set -euo pipefail
cd "$(dirname "$0")"

tag="${1:?usage: deploy.sh <tag>}"
[[ "$tag" =~ ^[A-Za-z0-9._-]+$ ]] || { echo "Invalid tag: $tag" >&2; exit 1; }
for file in .env db.env api.env web.env; do
    [[ -f "$file" ]] || { echo "Missing $file (copy it from its .example)" >&2; exit 1; }
done

previous="$(grep -E '^DESKI_TAG=' .env | cut -d= -f2-)"
export DESKI_TAG="$tag"

echo "Pulling $tag"
docker compose --profile release pull migrate api web

docker compose up -d --wait db
if [[ -n "$previous" ]]; then
    ./backup.sh --local "pre-$tag"
fi

echo "Applying migrations"
docker compose run --rm migrate

echo "Starting the API"
docker compose up -d --wait --no-deps api
echo "Starting the web"
docker compose up -d --wait --no-deps web

# Recorded only once the release is up, so .env always names a working tag.
sed -i "s/^DESKI_TAG=.*/DESKI_TAG=$tag/" .env
echo "$(date -u +%FT%TZ) $tag (was ${previous:-none})" >>releases.log
docker image prune -f >/dev/null
echo "Released $tag"
