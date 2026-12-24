#!/usr/bin/env bash
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
cache=$root/build/linux
out=$root/dist
mkdir -p "$cache" "$out"
cd "$cache"
# Keep downloads separate from the fresh staging tree. Verify all inputs before extraction.
fetch() {
    if [[ ! -e "$1" ]]; then
        curl --fail --location --silent --show-error --retry 3 "$2" -o "$1.tmp"
        mv "$1.tmp" "$1"
    fi
}
fetch python.tgz https://github.com/astral-sh/python-build-standalone/releases/download/20260623/cpython-3.12.13%2B20260623-x86_64-unknown-linux-gnu-install_only_stripped.tar.gz
fetch runtime-x86_64 https://github.com/AppImage/type2-runtime/releases/download/continuous/runtime-x86_64
if ! sha256sum --check --status "$root/linux/sha256.txt" 2>/dev/null; then
    python3 -m pip download --only-binary=:all: --dest wheels -r "$root/requirements.txt"
fi
sha256sum --check "$root/linux/sha256.txt"
stage=$(mktemp -d "$cache/stage.XXXXXXXX")
trap 'rm -rf -- "$stage"' EXIT
tar -xzf python.tgz -C "$stage"
mapfile -t wheels < <(awk '$2 ~ /^wheels\// {print $2}' "$root/linux/sha256.txt")
python3 -m pip install --no-deps --no-index --no-compile --target "$stage/qt" "${wheels[@]}"
cd "$stage"
python3 -B "$root/linux/assemble.py"
mksquashfs AppDir payload -noappend -processors 2 -comp zstd -Xcompression-level 12 \
    -b 256K -all-root -no-xattrs -no-progress -all-time 0 -mkfs-time 0
name=HoopLandEditor-x86_64.AppImage
cat "$cache/runtime-x86_64" payload > "$name"
chmod 755 "$name"
mv "$name" "$out/"
cd "$out"
sha256sum "$name" > "$name.sha256"
cat "$name.sha256"
