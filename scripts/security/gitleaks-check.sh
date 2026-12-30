#!/usr/bin/env bash
set -uo pipefail

readonly scanner_version='8.30.1'
readonly range_limit=1000
repo_root="$(git rev-parse --show-toplevel 2>/dev/null)" || {
  printf '%s\n' 'Gitleaks check blocked (code=GITLEAKS_REPO_INVALID scan_id=unavailable).' >&2
  exit 1
}
readonly repo_root
readonly config_path="$repo_root/.gitleaks.toml"
readonly cache_root="${GITLEAKS_CACHE_DIR:-${HOME}/.cache/bazarify/gitleaks/$scanner_version}"
readonly scanner_path="$cache_root/gitleaks"
failure_category=GITLEAKS_CHECK_FAILED

blocked() {
  local category="${1:-$failure_category}"
  printf 'Gitleaks check blocked (code=%s scan_id=%s). Ask the repository maintainer for a private, authorized review.\n' "$category" "${scan_id:-unavailable}" >&2
  exit 1
}

case "${1:-}" in
  staged|working-tree)
    [[ "$#" -eq 1 ]] || blocked GITLEAKS_ARGS_INVALID
    ;;
  push-range)
    [[ "$#" -eq 6 ]] || blocked GITLEAKS_ARGS_INVALID
    ;;
  pr-range)
    [[ "$#" -eq 5 ]] || blocked GITLEAKS_ARGS_INVALID
    ;;
  *) blocked GITLEAKS_ARGS_INVALID ;;
esac

scan_id="$(python3 -c 'import uuid; print(uuid.uuid4().hex)' 2>/dev/null)" || blocked GITLEAKS_SANITIZATION_FAILED
[[ "$scan_id" =~ ^[0-9a-f]{32}$ ]] || blocked GITLEAKS_SANITIZATION_FAILED

[[ -f "$config_path" ]] || blocked GITLEAKS_CONFIG_FAILED

range_base=''
head_sha=''
target_root="$repo_root"
failure_category=GITLEAKS_RANGE_INVALID
if [[ "$1" == push-range || "$1" == pr-range ]]; then
  target_root="$(git -C "$2" rev-parse --show-toplevel 2>/dev/null)" || blocked
  base_sha="$3"
  head_sha="$4"
  first_push_base_ref="${5:-}"
  first_push_base_path="${6:-}"
  [[ "$base_sha" =~ ^[0-9a-f]{40}$ && "$head_sha" =~ ^[0-9a-f]{40}$ ]] || blocked
  [[ "$head_sha" != 0000000000000000000000000000000000000000 ]] || blocked
  target_head="$(git -C "$target_root" rev-parse --verify HEAD 2>/dev/null)" || blocked
  [[ "$target_head" == "$head_sha" ]] || blocked

  if [[ "$1" == push-range ]]; then
    if [[ "$base_sha" == 0000000000000000000000000000000000000000 ]]; then
      [[ -n "$first_push_base_ref" ]] || blocked
      git check-ref-format --branch "$first_push_base_ref" >/dev/null 2>&1 || blocked
      trusted_base_root="$(git -C "$first_push_base_path" rev-parse --show-toplevel 2>/dev/null)" || blocked
      [[ "$trusted_base_root" != "$target_root" ]] || blocked
      trusted_base_sha="$(git -C "$trusted_base_root" rev-parse --verify HEAD 2>/dev/null)" || blocked
      [[ "$trusted_base_sha" =~ ^[0-9a-f]{40}$ ]] || blocked
      git -C "$target_root" fetch --quiet --no-tags --depth="$range_limit" "$trusted_base_root" "$trusted_base_sha" >/dev/null 2>&1 || blocked
      range_base="$(git -C "$target_root" merge-base "$trusted_base_sha" "$head_sha" 2>/dev/null)" || blocked
      [[ "$range_base" =~ ^[0-9a-f]{40}$ ]] || blocked
    else
      git -C "$target_root" cat-file -e "${base_sha}^{commit}" 2>/dev/null || blocked
      git -C "$target_root" merge-base --is-ancestor "$base_sha" "$head_sha" 2>/dev/null || blocked
      range_base="$base_sha"
    fi
  else
    trusted_root="$(git -C "$5" rev-parse --show-toplevel 2>/dev/null)" || blocked
    trusted_head="$(git -C "$trusted_root" rev-parse --verify HEAD 2>/dev/null)" || blocked
    [[ "$trusted_head" == "$base_sha" && "$trusted_root" != "$target_root" ]] || blocked
    git -C "$target_root" fetch --quiet --no-tags --depth="$range_limit" "$trusted_root" "$base_sha" >/dev/null 2>&1 || blocked GITLEAKS_RANGE_FETCH_FAILED
    range_base="$(git -C "$target_root" merge-base "$base_sha" "$head_sha" 2>/dev/null)" || blocked
    [[ "$range_base" =~ ^[0-9a-f]{40}$ ]] || blocked
  fi

  range_count="$(git -C "$target_root" rev-list --count "${range_base}..${head_sha}" 2>/dev/null)" || blocked
  [[ "$range_count" =~ ^[0-9]+$ ]] || blocked
  (( range_count <= range_limit )) || blocked GITLEAKS_RANGE_LIMIT_EXCEEDED
  git -C "$target_root" merge-base --is-ancestor "$range_base" "$head_sha" 2>/dev/null || blocked
fi

failure_category=GITLEAKS_INSTALL_FAILED
if [[ ! -x "$scanner_path" ]]; then
  command -v curl >/dev/null 2>&1 || blocked
  command -v tar >/dev/null 2>&1 || blocked
  if command -v shasum >/dev/null 2>&1; then
    checksum_command=shasum
  elif command -v sha256sum >/dev/null 2>&1; then
    checksum_command=sha256sum
  else
    blocked
  fi

  os_name="$(uname -s)"
  machine="$(uname -m)"
  case "$os_name:$machine" in
    Darwin:arm64) os_name=darwin; arch=arm64; expected_sha='b40ab0ae55c505963e365f271a8d3846efbc170aa17f2607f13df610a9aeb6a5' ;;
    Darwin:x86_64) os_name=darwin; arch=x64; expected_sha='dfe101a4db2255fc85120ac7f3d25e4342c3c20cf749f2c20a18081af1952709' ;;
    Linux:aarch64) os_name=linux; arch=arm64; expected_sha='e4a487ee7ccd7d3a7f7ec08657610aa3606637dab924210b3aee62570fb4b080' ;;
    Linux:x86_64) os_name=linux; arch=x64; expected_sha='551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb' ;;
    *) blocked ;;
  esac

  mkdir -p "$cache_root" || blocked
  download_dir="$(mktemp -d "${TMPDIR:-/tmp}/bazarify-gitleaks.XXXXXX")" || blocked
  trap 'rm -rf "$download_dir"' EXIT
  archive="$download_dir/gitleaks.tar.gz"
  asset="gitleaks_${scanner_version}_${os_name}_${arch}.tar.gz"
  url="https://github.com/gitleaks/gitleaks/releases/download/v${scanner_version}/${asset}"
  curl --fail --silent --show-error --location "$url" --output "$archive" 2>/dev/null || blocked
  if [[ "$checksum_command" == shasum ]]; then
    actual_sha="$(shasum -a 256 "$archive" 2>/dev/null | awk '{print $1}')"
  else
    actual_sha="$(sha256sum "$archive" 2>/dev/null | awk '{print $1}')"
  fi
  [[ "$actual_sha" == "$expected_sha" ]] || blocked GITLEAKS_CHECKSUM_FAILED
  tar -xzf "$archive" -C "$download_dir" gitleaks >/dev/null 2>&1 || blocked
  chmod 700 "$download_dir/gitleaks" || blocked
  mv "$download_dir/gitleaks" "$scanner_path" || blocked
fi

actual_version="$("$scanner_path" version 2>/dev/null | tr -d '\r')"
[[ "$actual_version" == "$scanner_version" ]] || blocked GITLEAKS_VERSION_FAILED

config_probe="$(mktemp -d "${TMPDIR:-/tmp}/bazarify-gitleaks-config.XXXXXX")" || blocked GITLEAKS_CONFIG_FAILED
set +e
"$scanner_path" -c "$config_path" --gitleaks-ignore-path /dev/null --ignore-gitleaks-allow --redact=100 --no-banner --no-color --timeout 120 --exit-code 10 dir "$config_probe" >/dev/null 2>&1
config_status=$?
set -e
rm -rf "$config_probe" || blocked GITLEAKS_CLEANUP_FAILED
if [[ "$config_status" -eq 1 ]]; then
  blocked GITLEAKS_CONFIG_FAILED
elif [[ "$config_status" -ne 0 ]]; then
  blocked GITLEAKS_SCAN_FAILED
fi

failure_category=GITLEAKS_SCAN_FAILED
set +e
if [[ "$1" == staged ]]; then
  "$scanner_path" -c "$config_path" --gitleaks-ignore-path /dev/null --ignore-gitleaks-allow --redact=100 --no-banner --no-color --timeout 120 --exit-code 10 git --staged >/dev/null 2>&1
elif [[ "$1" == working-tree ]]; then
  "$scanner_path" -c "$config_path" --gitleaks-ignore-path /dev/null --ignore-gitleaks-allow --redact=100 --no-banner --no-color --timeout 120 --exit-code 10 dir "$target_root" >/dev/null 2>&1
else
  "$scanner_path" -c "$config_path" --gitleaks-ignore-path /dev/null --ignore-gitleaks-allow --redact=100 --no-banner --no-color --timeout 120 --exit-code 10 git --log-opts="-m ${range_base}..${head_sha}" "$target_root" >/dev/null 2>&1
fi
scan_status=$?
set -e

if [[ "$scan_status" -eq 0 ]]; then
  printf 'Gitleaks check passed (scan_id=%s).\n' "$scan_id"
elif [[ "$scan_status" -eq 10 ]]; then
  blocked GITLEAKS_FINDINGS
else
  blocked GITLEAKS_SCAN_FAILED
fi
