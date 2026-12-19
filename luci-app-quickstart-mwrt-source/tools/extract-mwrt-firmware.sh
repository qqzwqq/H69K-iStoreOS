#!/usr/bin/env bash
set -Eeuo pipefail

usage() {
  echo "Usage: $0 <mwrt-firmware.img|mwrt-firmware.img.gz> [output-dir]" >&2
  echo "Requires: unsquashfs (squashfs-tools), gzip (for .gz input), python3, sha256sum" >&2
}

[[ $# -ge 1 && $# -le 2 ]] || { usage; exit 2; }
INPUT=$(realpath "$1")
OUT=${2:-mwrt-extracted}
OUT=$(mkdir -p "$OUT" && cd "$OUT" && pwd)

command -v unsquashfs >/dev/null || { echo "ERROR: unsquashfs not found; install squashfs-tools." >&2; exit 1; }
command -v python3 >/dev/null || { echo "ERROR: python3 not found." >&2; exit 1; }
command -v sha256sum >/dev/null || { echo "ERROR: sha256sum not found." >&2; exit 1; }
[[ -r "$INPUT" ]] || { echo "ERROR: cannot read $INPUT" >&2; exit 1; }

WORK=$(mktemp -d)
cleanup() { rm -rf "$WORK"; }
trap cleanup EXIT

IMAGE="$INPUT"
case "$INPUT" in
  *.gz)
    echo "[1/5] Decompressing firmware image..."
    IMAGE="$WORK/firmware.img"
    # This vendor sysupgrade image has a valid gzip payload followed by
    # non-gzip trailer data. GNU gzip exits with status 2 after writing the
    # complete image; retain the output and let the SquashFS parser validate it.
    GZIP_STATUS=0
    gzip -dc "$INPUT" > "$IMAGE" || GZIP_STATUS=$?
    if [[ "$GZIP_STATUS" -ne 0 ]]; then
      if [[ "$GZIP_STATUS" -eq 2 && -s "$IMAGE" ]]; then
        echo "WARNING: gzip reported trailing data (status 2); checking the extracted SquashFS image."
      else
        echo "ERROR: gzip decompression failed (status $GZIP_STATUS)." >&2
        exit "$GZIP_STATUS"
      fi
    fi
    ;;
  *)
    echo "[1/5] Using uncompressed firmware image..."
    ;;
esac

echo "[2/5] Locating SquashFS filesystem magic..."
OFFSET=$(python3 - "$IMAGE" <<'PY'
import sys
path = sys.argv[1]
magic = b'hsqs'
with open(path, 'rb') as f:
    pos = 0
    overlap = b''
    while True:
        block = f.read(8 * 1024 * 1024)
        if not block:
            break
        data = overlap + block
        found = data.find(magic)
        if found >= 0:
            print(pos - len(overlap) + found)
            raise SystemExit(0)
        overlap = data[-(len(magic) - 1):]
        pos += len(block)
raise SystemExit("SquashFS magic 'hsqs' not found")
PY
)

echo "Found SquashFS at byte offset: $OFFSET"
echo "[3/5] Extracting the complete firmware root filesystem..."
ROOT="$OUT/rootfs"
mkdir -p "$ROOT"
unsquashfs -no-progress -offset "$OFFSET" -d "$ROOT" "$IMAGE"

echo "[4/5] Indexing web frontend resources..."
ASSET_DIR="$OUT/frontend-assets"
mkdir -p "$ASSET_DIR"
if [[ -d "$ROOT/www" ]]; then
  cp -a "$ROOT/www/." "$ASSET_DIR/"
else
  echo "WARNING: rootfs has no /www directory; inspect rootfs manually." >&2
fi

echo "[5/5] Writing extraction metadata and SHA-256 manifest..."
{
  echo "Firmware: $(basename "$INPUT")"
  echo "SquashFS offset: $OFFSET"
  echo "Extracted at (UTC): $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "unsquashfs: $(unsquashfs -version 2>&1 | head -n 1)"
} > "$OUT/EXTRACTION-INFO.txt"

(
  cd "$ASSET_DIR"
  find . -type f -print0 | sort -z | xargs -0 -r sha256sum
) > "$OUT/frontend-assets.sha256"

echo "Done."
echo "Full rootfs:       $ROOT"
echo "Web assets:        $ASSET_DIR"
echo "Asset manifest:    $OUT/frontend-assets.sha256"
echo "Extraction info:   $OUT/EXTRACTION-INFO.txt"
