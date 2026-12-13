#!/usr/bin/env bash
# Unlocks photos.enc into img/ for local preview or for adding new photos.
# Usage:  PHOTOS_KEY='your key' ./scripts/unpack-photos.sh
set -euo pipefail
cd "$(dirname "$0")/.."
: "${PHOTOS_KEY:?Set PHOTOS_KEY to the same value as the GitHub secret}"
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass env:PHOTOS_KEY -in photos.enc | tar -xz
echo "Photos unpacked into img/ (ignored by git)."
