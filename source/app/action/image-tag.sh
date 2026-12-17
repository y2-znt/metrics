#!/usr/bin/env bash
# Identical on checkout and in the action archive, even after SVG-only commits.
set -euo pipefail
export LC_ALL=C
digest=$(
  find Dockerfile .dockerignore package.json package-lock.json action.yml source .github/scripts -type f -print0 |
    sort -z | xargs -0 sha256sum | sha256sum
)
echo "source-${digest%% *}"
