#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

APP_NAME="typelab-local"
VERSION="${VERSION:-$(node -p "require('./package.json').version" 2>/dev/null || echo dev)}"
DIST_DIR="${DIST_DIR:-dist}"
TARGETS=(
  "darwin/amd64"
  "darwin/arm64"
  "linux/amd64"
  "linux/arm64"
  "windows/amd64"
)

rm -rf "$DIST_DIR"
mkdir -p "$DIST_DIR"

cat > "$DIST_DIR/README_RUN.txt" <<'RUNEOF'
TypeLab Local / Jianjiang

Run the executable, then open http://localhost:4173 in a browser.

macOS/Linux:
  ./typelab-local

Windows PowerShell:
  .\typelab-local.exe

Useful environment variables:
  PORT                 HTTP port. Default: 4173
  HOST                 Bind address. Default: 0.0.0.0
  KEYTRAINER_DATA_DIR  Data directory for imported lessons. Default: ./data

Example:
  PORT=4180 ./typelab-local
RUNEOF

for target in "${TARGETS[@]}"; do
  goos="${target%/*}"
  goarch="${target#*/}"
  exe="$APP_NAME"
  if [[ "$goos" == "windows" ]]; then
    exe="$APP_NAME.exe"
  fi

  archive_base="${APP_NAME}_${VERSION}_${goos}_${goarch}"
  package_dir="$DIST_DIR/$archive_base"

  echo "Building $archive_base"

  rm -rf "$package_dir"
  mkdir -p "$package_dir"
  CGO_ENABLED=0 GOOS="$goos" GOARCH="$goarch" go build -trimpath -ldflags="-s -w" -o "$package_dir/$exe" .
  cp "$DIST_DIR/README_RUN.txt" "$package_dir/"

  if [[ "$goos" == "windows" ]]; then
    (cd "$DIST_DIR" && zip -qr "${archive_base}.zip" "$archive_base")
  else
    (cd "$DIST_DIR" && tar -czf "${archive_base}.tar.gz" "$archive_base")
  fi
  rm -rf "$package_dir"
done

(
  cd "$DIST_DIR"
  shasum -a 256 *.tar.gz *.zip > SHA256SUMS
)

echo "Release packages written to $DIST_DIR/"
