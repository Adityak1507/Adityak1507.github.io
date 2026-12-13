#!/usr/bin/env bash
# Locks the img/ folder into photos.enc so the photos never sit in the repo as plain files.
# Usage:  PHOTOS_KEY='your key' ./scripts/pack-photos.sh
# Use the same key that is saved as the PHOTOS_KEY secret on GitHub.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${PHOTOS_KEY:?Set PHOTOS_KEY to the same value as the GitHub secret}"
[ -d img ] || { echo "No img/ folder to pack"; exit 1; }
tar -czf - img | openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt -pass env:PHOTOS_KEY -out photos.enc
echo "Wrote photos.enc. Commit it; img/ stays ignored."
