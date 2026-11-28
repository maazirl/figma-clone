#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# push.sh — create the GitHub repo, push this project, enable GitHub Pages.
#
#   GITHUB_TOKEN=github_pat_xxx ./push.sh <owner> [repo]
#
#   owner : your GitHub username
#   repo  : defaults to "figma-clone"
#
# Token scopes (fine-grained PAT, 7-day expiry is plenty):
#   Contents            : read & write   (push)
#   Administration      : read & write   (create the repo)
#   Pages               : read & write   (enable Pages)
#   Workflows           : read & write   (push the Actions workflow file)
# A classic token needs the `repo` + `workflow` scopes.
# ---------------------------------------------------------------------------
set -euo pipefail

OWNER="${1:?usage: GITHUB_TOKEN=... ./push.sh <owner> [repo]}"
REPO="${2:-figma-clone}"
: "${GITHUB_TOKEN:?set GITHUB_TOKEN}"

API="https://api.github.com"
AUTH=(-H "Authorization: Bearer $GITHUB_TOKEN"
      -H "Accept: application/vnd.github+json"
      -H "X-GitHub-Api-Version: 2022-11-28")

say() { printf '\033[1;34m▸\033[0m %s\n' "$*"; }
ok()  { printf '\033[1;32m✓\033[0m %s\n' "$*"; }
die() { printf '\033[1;31m✗\033[0m %s\n' "$*" >&2; exit 1; }

# --- 0. who am I -----------------------------------------------------------
ME=$(curl -sS "${AUTH[@]}" "$API/user" | python3 -c 'import sys,json; print(json.load(sys.stdin).get("login",""))')
[ -n "$ME" ] || die "token rejected by GitHub (check it is valid and not expired)"
ok "authenticated as $ME"

# --- 1. create the repo (idempotent) --------------------------------------
say "creating $OWNER/$REPO"
CODE=$(curl -sS -o /tmp/repo.json -w '%{http_code}' "${AUTH[@]}" -X POST "$API/user/repos" -d @- <<JSON
{"name":"$REPO","description":"A pixel-faithful, fully interactive Figma clone in vanilla JS — no dependencies.","homepage":"https://$OWNER.github.io/$REPO/","private":false,"has_issues":true,"has_wiki":false,"auto_init":false}
JSON
)
case "$CODE" in
  201) ok "repository created" ;;
  422) ok "repository already exists — reusing it" ;;
  *)   cat /tmp/repo.json; die "could not create repository (HTTP $CODE)" ;;
esac

# --- 2. push --------------------------------------------------------------
say "pushing main"
git remote remove origin 2>/dev/null || true
git remote add origin "https://x-access-token:${GITHUB_TOKEN}@github.com/${OWNER}/${REPO}.git"
git push -u origin main --quiet
git remote set-url origin "https://github.com/${OWNER}/${REPO}.git"   # drop the token from .git/config
ok "pushed $(git rev-parse --short HEAD) to github.com/$OWNER/$REPO"

# --- 3. enable Pages (workflow build) ------------------------------------
say "enabling GitHub Pages"
CODE=$(curl -sS -o /tmp/pages.json -w '%{http_code}' "${AUTH[@]}" -X POST "$API/repos/$OWNER/$REPO/pages" -d '{"build_type":"workflow"}')
if [ "$CODE" = "201" ] || [ "$CODE" = "409" ]; then
  ok "Pages enabled (GitHub Actions source)"
else
  say "workflow source unavailable (HTTP $CODE) — falling back to branch deployment"
  CODE2=$(curl -sS -o /tmp/pages2.json -w '%{http_code}' "${AUTH[@]}" -X POST "$API/repos/$OWNER/$REPO/pages" -d '{"source":{"branch":"main","path":"/"}}')
  [ "$CODE2" = "201" ] || { cat /tmp/pages.json /tmp/pages2.json; die "could not enable Pages (token may lack the Pages scope)"; }
  ok "Pages enabled (branch main / root)"
fi

# --- 4. wait for the first deployment ------------------------------------
say "waiting for the deployment workflow"
for i in $(seq 1 40); do
  STATUS=$(curl -sS "${AUTH[@]}" "$API/repos/$OWNER/$REPO/actions/runs?per_page=1" \
    | python3 -c 'import sys,json; r=json.load(sys.stdin).get("workflow_runs") or [{}]; print(r[0].get("status",""), r[0].get("conclusion") or "")' 2>/dev/null || echo "")
  case "$STATUS" in
    "completed success") ok "deployment finished"; break ;;
    "completed "* ) die "workflow finished with: $STATUS" ;;
  esac
  sleep 6
done

URL="https://$OWNER.github.io/$REPO/"
ok "live at $URL"
printf '\n  repo : https://github.com/%s/%s\n  site : %s\n\n' "$OWNER" "$REPO" "$URL"
printf 'Now revoke the token you pasted: https://github.com/settings/tokens\n'
