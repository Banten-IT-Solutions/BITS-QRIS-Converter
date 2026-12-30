#!/usr/bin/env bash
set -euo pipefail

retention_days="${RETENTION_DAYS:-3}"
repository="${GITHUB_REPOSITORY:-}"

if [[ ! "$retention_days" =~ ^[1-9][0-9]*$ ]]; then
  echo "RETENTION_DAYS must be a positive integer" >&2
  exit 2
fi
if [[ -z "${GH_TOKEN:-}" ]]; then
  echo "GH_TOKEN is required" >&2
  exit 2
fi
if [[ -z "$repository" ]]; then
  echo "GITHUB_REPOSITORY is required" >&2
  exit 2
fi

cutoff="$(date -u -d "$retention_days days ago" +%Y-%m-%dT%H:%M:%SZ)"
list_candidates() {
  gh api --paginate \
    "repos/${repository}/actions/runs?per_page=100" \
    --jq '.workflow_runs[] | [.id, .status, .created_at] | @tsv' |
    awk -F '\t' -v cutoff="$cutoff" '$2 == "completed" && $3 < cutoff { print $1 }'
}

initial="$(list_candidates)"
found=0
deleted=0
failed=0
if [[ -n "$initial" ]]; then
  while IFS= read -r run_id; do
    [[ -n "$run_id" ]] || continue
    found=$((found + 1))
    if gh api -X DELETE "repos/${repository}/actions/runs/${run_id}" >/dev/null 2>&1; then
      deleted=$((deleted + 1))
    else
      failed=$((failed + 1))
      echo "failed to delete run ${run_id}" >&2
    fi
  done <<< "$initial"
fi

remaining_list="$(list_candidates)"
remaining=0
if [[ -n "$remaining_list" ]]; then
  remaining="$(printf '%s\n' "$remaining_list" | awk 'NF { count++ } END { print count+0 }')"
fi
printf 'found=%s deleted=%s failed=%s remaining=%s cutoff=%s\n' \
  "$found" "$deleted" "$failed" "$remaining" "$cutoff"

if (( remaining > 0 )); then
  exit 1
fi
