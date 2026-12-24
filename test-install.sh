#!/bin/sh
# Runs an installer against the latest release, in a temporary home folder.
#   sh test-install.sh sh install.sh
#   sh test-install.sh powershell install.ps1
set -eu
shell=$1 script=$2
root=$(mktemp -d)
trap 'rm -rf "$root"' EXIT
home="$root/home folder"
folder=$home/Gmail-system24
mkdir -p "$home"

run() {
    case $shell in
        sh) if [ "${1:-}" ]; then HOME=$home sh "$script" --uninstall; else HOME=$home sh <"$script"; fi ;;
        *) USERPROFILE=$(cygpath -w "$home") "$shell" -NoProfile -ExecutionPolicy Bypass -File "$script" ${1:+-Uninstall} ;;
    esac
}
check() { if "$@"; then echo "ok: $*"; else echo "FAILED: $*" >&2; exit 1; fi; }
refuses() { if run "$@" >/dev/null 2>&1; then return 1; fi; }
# PowerShell makes its own AppData folder in an empty home, so only names like the installer's count.
only_home() { [ "$(ls -A "$home" | grep Gmail || true)" = "$1" ]; }

run | grep 'Load unpacked'
check test -f "$folder/hud/cyan.webp"
check only_home Gmail-system24

# An update replaces everything, including files the new version no longer has.
sed 's/"version": "[^"]*"/"version": "0.0.1"/' "$folder/manifest.json" >"$root/manifest.json"
mv "$root/manifest.json" "$folder/manifest.json"
touch "$folder/stale.js"
run | grep 'It was 0.0.1'
check test ! -e "$folder/stale.js"
check test ! "$(grep '"0.0.1"' "$folder/manifest.json")"
check only_home Gmail-system24

# Folders that are not the installer's stay as they are.
mkdir "$folder/.git"
check refuses
check refuses uninstall
check test -d "$folder/.git"
rmdir "$folder/.git"
run uninstall
check only_home ''
mkdir "$folder" && echo mine >"$folder/notes.txt"
check refuses
check refuses uninstall
check test -f "$folder/notes.txt"
echo 'Installer: all checks passed'
