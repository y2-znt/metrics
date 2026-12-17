#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/source/app/action" "$tmp/.github/scripts"
cp source/app/action/image-tag.sh "$tmp/source/app/action/"
sed -n '/^# Image name$/,/^# Run docker image/{ /^# Run docker image/d;p; }' source/app/action/run.sh > "$tmp/select.sh"
cd "$tmp"
touch Dockerfile .dockerignore package.json package-lock.json action.yml
tag=$(bash source/app/action/image-tag.sh)
[[ $tag =~ ^source-[0-9a-f]{64}$ ]]
touch metrics.classic.svg
[[ $tag == "$(bash source/app/action/image-tag.sh)" ]]
for input in source/plugin.mjs .github/scripts/build.mjs Dockerfile package-lock.json action.yml; do
  echo change >> "$input"
  next=$(bash source/app/action/image-tag.sh)
  [[ $tag != "$next" ]]
  tag=$next
done

METRICS_SOURCE=y2-znt
METRICS_VERSION=test
METRICS_REQUIRE_MATCHING_IMAGE=true
docker() {
  echo "$*" >> calls
  [[ $* == "image pull ghcr.io/y2-znt/metrics:$tag" && $available == yes ]] ||
    [[ $* == "image inspect ghcr.io/y2-znt/metrics:$tag" ]]
}
available=yes
source select.sh
[[ $METRICS_IMAGE == "ghcr.io/y2-znt/metrics:$tag" ]]
available=no
if (source select.sh); then
  echo "Expected a missing image to fail" >&2
  exit 1
fi
[[ $(wc -l < calls) -eq 3 ]]
