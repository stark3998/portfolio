#!/usr/bin/env bash
# Build the portfolio image in Azure Container Registry and roll the "portfolio" container of the
# Blog Writer container app to it. .github/workflows/deploy.yml runs this script; run it from a
# laptop the same way after `az login`. Needs az, git and jq. No secrets.
# Runs on macOS's bash 3.2 as well as bash 5.
#
# Usage: scripts/deploy-aca.sh [options] [command ...]
#
# Commands (default: freeze build update wait; with --skip-build: freeze image-exists update wait):
#   freeze        refuse to deploy inside a publish window (America/New_York): Monday 08:30-09:30
#                 and Tuesday-Thursday 09:30-12:30, unless --force. Every deploy restarts the
#                 container app Blog Writer shares, so the windows are Blog Writer's own
#                 (scripts/deploy-v2.sh in the Blog-Writer repository): keep the two copies equal.
#                 Needs no Azure access, so the workflow runs it before signing in.
#   build         az acr build of the repository root: portfolio:<tag>
#   image-exists  check that portfolio:<tag> is in the registry (before a rollback)
#   update        az containerapp update --container-name portfolio --image <registry>/portfolio:<tag>
#                 (the image only: the app's Terraform owns every environment variable)
#   wait          poll until the app's latest revision runs the image and is ready (bounded)
#
# Options (each falls back to the environment variable in brackets):
#   -r, --registry NAME         [ACR_NAME]              container registry name
#   -g, --resource-group NAME   [RESOURCE_GROUP]        resource group of the container app
#       --registry-group NAME   [ACR_RESOURCE_GROUP]    resource group of the registry (optional:
#                                                       az finds the registry by name)
#   -a, --app NAME              [CONTAINER_APP]         container app name
#   -t, --tag TAG               [IMAGE_TAG]             image tag. Default: <short HEAD SHA>-<UTC
#                               YYYYMMDDHHMM>, so every deploy gets a new tag and a new revision
#       --site-url URL          [NEXT_PUBLIC_SITE_URL]  canonical site URL baked into the build
#                               (default https://jatinmadan.com)
#       --skip-build                                    deploy an existing tag (rollback)
#   -f, --force                 [DEPLOY_FORCE=true]     deploy inside a publish window
#   -h, --help
# Also: ACR_LOGIN_SERVER (default: read from the registry), DEPLOY_WAIT_TIMEOUT_S (900), and the
# build-time IDs, which next build inlines into the pages (not set or empty: left out of them):
#   NEXT_PUBLIC_GA_MEASUREMENT_ID         or GA_MEASUREMENT_ID         Google Analytics 4 (G-...)
#   NEXT_PUBLIC_CLARITY_PROJECT_ID        or CLARITY_PROJECT_ID        Microsoft Clarity project
#   NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION  or GOOGLE_SITE_VERIFICATION  Search Console tag's content
#   NEXT_PUBLIC_BING_SITE_VERIFICATION    or BING_SITE_VERIFICATION    Bing msvalidate.01 content
# The short names are the deploy workflow's repository variables. Each build replaces the site, so a
# build without them takes them off it: set them before deploying from a laptop. A value must be the
# ID alone (letters, digits, - and _), not a pasted <meta> tag or a URL.
#
# Examples:
#   ACR_NAME=myregistry RESOURCE_GROUP=my-rg CONTAINER_APP=my-app scripts/deploy-aca.sh
#   GA_MEASUREMENT_ID=G-XXXXXXXXXX ACR_NAME=myregistry RESOURCE_GROUP=my-rg CONTAINER_APP=my-app scripts/deploy-aca.sh
#   scripts/deploy-aca.sh -r myregistry -g my-rg -a my-app --skip-build -t 1a2b3c4-202611270930
#
# Output is safe for public CI logs: Azure CLI messages pass through a filter that hides GUIDs
# (subscription, tenant and object IDs) and email addresses.
set -euo pipefail

readonly IMAGE_REPO="portfolio"
readonly CONTAINER_NAME="portfolio"
readonly TAG_PATTERN='^[0-9A-Za-z][0-9A-Za-z._-]{0,127}$'
# Azure resource names as this script accepts them (never starting with "-", no spaces).
readonly NAME_PATTERN='^[A-Za-z0-9][A-Za-z0-9._()-]{0,89}$'
# A build-time ID as the pages use it: the value alone (a GA4 or Clarity ID, a verification token).
readonly ID_PATTERN='^[A-Za-z0-9_-]{1,128}$'
readonly BUILD_IDS="GA_MEASUREMENT_ID CLARITY_PROJECT_ID GOOGLE_SITE_VERIFICATION BING_SITE_VERIFICATION"
readonly TIMEZONE="America/New_York"
SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
REPO_ROOT=$(cd "$SCRIPT_DIR/.." && pwd)

ACR_NAME=${ACR_NAME:-}
ACR_RESOURCE_GROUP=${ACR_RESOURCE_GROUP:-}
ACR_LOGIN_SERVER=${ACR_LOGIN_SERVER:-}
RESOURCE_GROUP=${RESOURCE_GROUP:-}
CONTAINER_APP=${CONTAINER_APP:-}
TAG=${IMAGE_TAG:-}
SITE_URL=${NEXT_PUBLIC_SITE_URL:-https://jatinmadan.com}
WAIT_TIMEOUT_S=${DEPLOY_WAIT_TIMEOUT_S:-900}
# Build-time IDs: NEXT_PUBLIC_<name> (what next build reads, and what the workflow sets) or <name>.
GA_MEASUREMENT_ID=${NEXT_PUBLIC_GA_MEASUREMENT_ID:-${GA_MEASUREMENT_ID:-}}
CLARITY_PROJECT_ID=${NEXT_PUBLIC_CLARITY_PROJECT_ID:-${CLARITY_PROJECT_ID:-}}
GOOGLE_SITE_VERIFICATION=${NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION:-${GOOGLE_SITE_VERIFICATION:-}}
BING_SITE_VERIFICATION=${NEXT_PUBLIC_BING_SITE_VERIFICATION:-${BING_SITE_VERIFICATION:-}}
SKIP_BUILD=false
DEPLOY_FORCE=${DEPLOY_FORCE:-false}
COMMANDS=""
WORK_DIR=""

log() { printf '%s\n' "$*" >&2; }

die() {
  if [[ -n "${GITHUB_ACTIONS:-}" ]]; then
    printf '::error::%s\n' "$*" >&2
  else
    printf 'deploy-aca: error: %s\n' "$*" >&2
  fi
  exit 1
}

usage() { sed -n '2,/^$/s/^# \{0,1\}//p' "${BASH_SOURCE[0]}"; }

summary() {
  if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then printf '%s\n' "$*" >>"$GITHUB_STEP_SUMMARY"; fi
}

# Line-buffered sed where the flag exists (GNU: -u, BSD: -l), so build logs stream live.
if sed --version >/dev/null 2>&1; then SED_STREAM="-u"; else SED_STREAM="-l"; fi
readonly SED_STREAM

# Hides GUIDs (subscription, tenant, object and client IDs) and email addresses: Azure messages
# quote resource IDs and principals, and this repository's CI logs are public.
redact() {
  sed -E "$SED_STREAM" \
    -e 's/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/<guid>/g' \
    -e 's/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/<email>/g'
}

# Runs az with its stderr redacted. Stdout stays the caller's: every query here selects plain
# fields (names, states, images), never whole resources.
az_() {
  local err status=0
  err="$WORK_DIR/az.stderr"
  az "$@" --only-show-errors 2>"$err" || status=$?
  redact <"$err" >&2
  return "$status"
}

need_value() { [[ "$2" -ge 2 ]] || die "$1 needs a value"; }

parse_args() {
  while [[ $# -gt 0 ]]; do
    case "$1" in
      -r | --registry) need_value "$1" $#; ACR_NAME=$2; shift 2 ;;
      -g | --resource-group) need_value "$1" $#; RESOURCE_GROUP=$2; shift 2 ;;
      --registry-group) need_value "$1" $#; ACR_RESOURCE_GROUP=$2; shift 2 ;;
      -a | --app) need_value "$1" $#; CONTAINER_APP=$2; shift 2 ;;
      -t | --tag) need_value "$1" $#; TAG=$2; shift 2 ;;
      --site-url) need_value "$1" $#; SITE_URL=$2; shift 2 ;;
      --skip-build) SKIP_BUILD=true; shift ;;
      -f | --force) DEPLOY_FORCE=true; shift ;;
      -h | --help) usage; exit 0 ;;
      -*) die "unknown option: $1 (see --help)" ;;
      freeze | build | image-exists | update | wait) COMMANDS="$COMMANDS $1"; shift ;;
      *) die "unknown command: $1 (see --help)" ;;
    esac
  done
  if [[ -z "$COMMANDS" ]]; then
    if [[ "$SKIP_BUILD" == true ]]; then COMMANDS="freeze image-exists update wait"; else COMMANDS="freeze build update wait"; fi
  fi
  case "$DEPLOY_FORCE" in
    true | 1 | yes) DEPLOY_FORCE=true ;;
    *) DEPLOY_FORCE=false ;;
  esac
}

# --- freeze -------------------------------------------------------------------------------------

# Prints the publish window a moment falls in, or nothing. $1: ISO weekday (1 = Monday), $2: HHMM,
# both in America/New_York. Windows are half-open: 09:30 on a Monday is already outside.
freeze_window() {
  local day=$1 hhmm=$((10#$2))
  if [[ "$day" == 1 ]] && ((hhmm >= 830 && hhmm < 930)); then
    printf 'Monday 08:30-09:30\n'
  elif [[ "$day" == [234] ]] && ((hhmm >= 930 && hhmm < 1230)); then
    printf 'Tuesday-Thursday 09:30-12:30\n'
  fi
}

cmd_freeze() {
  local window
  window=$(freeze_window "$(TZ="$TIMEZONE" date +%u)" "$(TZ="$TIMEZONE" date +%H%M)")
  if [[ -z "$window" ]]; then
    log "Deploy freeze: outside the publish windows."
  elif [[ "$DEPLOY_FORCE" == true ]]; then
    log "Deploy freeze: inside the $window publish window ($TIMEZONE); continuing (--force)."
  else
    die "Deploy freeze: inside the $window publish window ($TIMEZONE). Deploy after it ends, or re-run with --force (workflow input: force)."
  fi
}

# Fails unless every named variable is set and looks like an Azure resource name.
require() {
  local name value
  for name in "$@"; do
    value=${!name:-}
    [[ -n "$value" ]] || die "missing $name (an option or environment variable; see --help)"
    [[ "$value" =~ $NAME_PATTERN ]] || die "$name is not a valid resource name: $value"
  done
}

for_commands() {
  local command
  for command in "$@"; do
    case " $COMMANDS " in *" $command "*) return 0 ;; esac
  done
  return 1
}

need_tools() {
  local tool
  for tool in "$@"; do
    command -v "$tool" >/dev/null 2>&1 || die "$tool is required but not installed"
  done
}

# Without leading and trailing whitespace (a value pasted into a repository variable).
trim() {
  local value=$1
  value=${value#"${value%%[![:space:]]*}"}
  value=${value%"${value##*[![:space:]]}"}
  printf '%s' "$value"
}

# Trims the build-time IDs and fails on anything but an ID alone: a pasted <meta> tag, a URL or
# quotes would end up in the pages as they are. The values are not printed.
check_build_ids() {
  local name value
  for name in $BUILD_IDS; do
    value=$(trim "${!name}")
    [[ -z "$value" || "$value" =~ $ID_PATTERN ]] \
      || die "$name must be the ID alone (letters, digits, - and _), not a tag, a URL or quotes"
    printf -v "$name" '%s' "$value"
  done
}

resolve_config() {
  local sha
  if [[ -z "$TAG" ]]; then
    [[ "$SKIP_BUILD" == false ]] || die "--skip-build needs --tag (the image to roll back to)"
    sha=$(git -C "$REPO_ROOT" rev-parse --short HEAD 2>/dev/null) || die "not a git checkout: pass --tag"
    TAG="${sha}-$(date -u +%Y%m%d%H%M)"
  fi
  [[ "$TAG" =~ $TAG_PATTERN ]] || die "not a valid image tag: $TAG"
  [[ "$SITE_URL" =~ ^https://[A-Za-z0-9.-]+(:[0-9]{1,5})?$ ]] || die "--site-url must be an https origin, not $SITE_URL"
  require ACR_NAME
  if [[ -n "$ACR_RESOURCE_GROUP" ]]; then require ACR_RESOURCE_GROUP; fi
  if for_commands update wait; then require RESOURCE_GROUP CONTAINER_APP; fi
  if for_commands build; then check_build_ids; fi
  [[ "$WAIT_TIMEOUT_S" =~ ^[0-9]{1,5}$ ]] || die "DEPLOY_WAIT_TIMEOUT_S must be a number of seconds"
}

login_server() {
  local server=""
  if [[ -n "$ACR_LOGIN_SERVER" ]]; then
    printf '%s\n' "$ACR_LOGIN_SERVER"
  elif server=$(az_ acr show --name "$ACR_NAME" ${ACR_RESOURCE_GROUP:+--resource-group "$ACR_RESOURCE_GROUP"} \
    --query loginServer --output tsv) && [[ -n "$server" ]]; then
    printf '%s\n' "$server"
  else
    log "Could not read the registry's login server; assuming <name>.azurecr.io."
    printf '%s.azurecr.io\n' "$(printf '%s' "$ACR_NAME" | tr '[:upper:]' '[:lower:]')"
  fi
}

cmd_build() {
  local path name missing=""
  for path in Dockerfile .dockerignore package.json package-lock.json start.mjs next.config.ts; do
    [[ -e "$REPO_ROOT/$path" ]] || die "$path is missing; the image cannot be built"
  done
  if [[ -n "$(git -C "$REPO_ROOT" status --porcelain 2>/dev/null)" ]]; then
    log "Note: the checkout has uncommitted changes; they are part of the build context."
  fi
  for name in $BUILD_IDS; do
    [[ -n "${!name}" ]] || missing="${missing} ${name}"
  done
  if [[ -n "$missing" ]]; then
    log "Note: not set, so left out of the pages:${missing} (a search console verified by DNS needs no tag)."
  fi
  log "Building ${IMAGE_REPO}:${TAG} in registry ${ACR_NAME} (az acr build) ..."
  # ${ACR_RESOURCE_GROUP:+...} stays unquoted: it expands to nothing or to two words.
  az acr build --registry "$ACR_NAME" ${ACR_RESOURCE_GROUP:+--resource-group "$ACR_RESOURCE_GROUP"} \
    --image "${IMAGE_REPO}:${TAG}" --build-arg "NEXT_PUBLIC_SITE_URL=${SITE_URL}" \
    --build-arg "NEXT_PUBLIC_GA_MEASUREMENT_ID=${GA_MEASUREMENT_ID}" \
    --build-arg "NEXT_PUBLIC_CLARITY_PROJECT_ID=${CLARITY_PROJECT_ID}" \
    --build-arg "NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=${GOOGLE_SITE_VERIFICATION}" \
    --build-arg "NEXT_PUBLIC_BING_SITE_VERIFICATION=${BING_SITE_VERIFICATION}" \
    --file "$REPO_ROOT/Dockerfile" --platform linux/amd64 --timeout 3600 --output none \
    "$REPO_ROOT" 2>&1 | redact
  summary "Built \`${IMAGE_REPO}:${TAG}\`."
}

cmd_image_exists() {
  az_ acr repository show --name "$ACR_NAME" --image "${IMAGE_REPO}:${TAG}" --output none \
    || die "${IMAGE_REPO}:${TAG} was not found in registry ${ACR_NAME} (or cannot be read)"
  log "Found ${IMAGE_REPO}:${TAG} in registry ${ACR_NAME}."
}

current_image() {
  az_ containerapp show --name "$CONTAINER_APP" --resource-group "$RESOURCE_GROUP" \
    --query "properties.template.containers[?name=='${CONTAINER_NAME}'].image | [0]" --output tsv || true
}

cmd_update() {
  local image previous
  image="$(login_server)/${IMAGE_REPO}:${TAG}"
  previous=$(current_image)
  [[ -n "$previous" ]] || die "${CONTAINER_APP} has no container named ${CONTAINER_NAME} (or it cannot be read). The app's Terraform adds it (site_hosts)."
  log "Updating ${CONTAINER_APP}/${CONTAINER_NAME}: ${previous} -> ${image}"
  az_ containerapp update --name "$CONTAINER_APP" --resource-group "$RESOURCE_GROUP" \
    --container-name "$CONTAINER_NAME" --image "$image" --output none
  summary "Rolled \`${CONTAINER_NAME}\` to \`${IMAGE_REPO}:${TAG}\` (previous: \`${previous##*/}\`)."
  if [[ "$previous" == */"${IMAGE_REPO}:"* && "$previous" != "$image" ]]; then
    log "To roll back: scripts/deploy-aca.sh --skip-build --tag ${previous##*:} (workflow input rollback_to)."
  fi
}

cmd_wait() {
  local image deadline app latest ready revision provisioning running health state=""
  image="$(login_server)/${IMAGE_REPO}:${TAG}"
  deadline=$((SECONDS + WAIT_TIMEOUT_S))
  log "Waiting up to ${WAIT_TIMEOUT_S}s for a ready revision running ${image} ..."
  while :; do
    if app=$(az_ containerapp show --name "$CONTAINER_APP" --resource-group "$RESOURCE_GROUP" \
      --query "{latest: properties.latestRevisionName, ready: properties.latestReadyRevisionName}" --output json); then
      latest=$(jq -r '.latest // ""' <<<"$app")
      ready=$(jq -r '.ready // ""' <<<"$app")
      if [[ -n "$latest" ]] && revision=$(az_ containerapp revision show --name "$CONTAINER_APP" \
        --resource-group "$RESOURCE_GROUP" --revision "$latest" \
        --query "{images: properties.template.containers[].image, provisioning: properties.provisioningState, running: properties.runningState, health: properties.healthState}" \
        --output json); then
        if jq -e --arg image "$image" 'any(.images[]?; . == $image)' <<<"$revision" >/dev/null; then
          provisioning=$(jq -r '.provisioning // ""' <<<"$revision")
          running=$(jq -r '.running // ""' <<<"$revision")
          health=$(jq -r '.health // ""' <<<"$revision")
          state="revision ${latest}: provisioning ${provisioning:-?}, running ${running:-?}, health ${health:-?}; latest ready: ${ready:-none}"
          if [[ "$provisioning" == Failed || "$running" == Failed ]]; then die "Rollout failed: $state"; fi
          if [[ "$latest" == "$ready" && "$provisioning" == Provisioned && "$running" == Running* && "$health" != Unhealthy ]]; then
            log "Ready: $state"
            summary "Revision \`${latest}\` is running \`${IMAGE_REPO}:${TAG}\`."
            return 0
          fi
        else
          state="latest revision ${latest} does not run ${image}"
        fi
      fi
    fi
    ((SECONDS < deadline)) || die "Timed out after ${WAIT_TIMEOUT_S}s waiting for the rollout. Last state: ${state:-unknown}"
    log "  ${state:-waiting for the app}"
    sleep 15
  done
}

main() {
  parse_args "$@"
  # The freeze needs no tools or Azure access: check it first, and stop when it is all there is.
  if for_commands freeze; then
    cmd_freeze
    [[ "$COMMANDS" != " freeze" ]] || return 0
  fi
  need_tools az git jq
  WORK_DIR=$(mktemp -d)
  trap 'rm -rf "$WORK_DIR"' EXIT
  resolve_config
  log "Image: ${IMAGE_REPO}:${TAG}; commands:${COMMANDS}"
  local command
  for command in $COMMANDS; do
    case "$command" in
      freeze) ;; # checked above
      build) cmd_build ;;
      image-exists) cmd_image_exists ;;
      update) cmd_update ;;
      wait) cmd_wait ;;
    esac
  done
}

# Sourcing the file (tests) defines the functions without running anything.
if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then
  main "$@"
fi
