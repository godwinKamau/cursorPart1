#!/usr/bin/env bash
# Add your Chrome extension ID to Clerk's allowed_origins.
# Run this after loading the extension in Chrome (get ID from chrome://extensions).
#
# Usage: ./scripts/add-extension-origin.sh YOUR_EXTENSION_ID
# Or with env: EXTENSION_ID=abc123 ./scripts/add-extension-origin.sh

set -e
EXTENSION_ID="${1:-$EXTENSION_ID}"
CLERK_SECRET_KEY="${CLERK_SECRET_KEY:-$(grep CLERK_SECRET_KEY .env.local 2>/dev/null | cut -d= -f2- | tr -d '"' | tr -d "'")}"

if [ -z "$EXTENSION_ID" ]; then
  echo "Usage: ./scripts/add-extension-origin.sh YOUR_EXTENSION_ID"
  echo "Get your extension ID from chrome://extensions (enable Developer mode)"
  exit 1
fi

if [ -z "$CLERK_SECRET_KEY" ]; then
  echo "Error: CLERK_SECRET_KEY not found. Set it in .env.local or pass as env var."
  exit 1
fi

ORIGIN="chrome-extension://$EXTENSION_ID"
echo "Adding $ORIGIN to Clerk allowed_origins..."
echo "(This fixes 'Unable to authenticate this browser for your development instance')"
echo ""

curl -s -X PATCH "https://api.clerk.com/v1/instance" \
  -H "Authorization: Bearer $CLERK_SECRET_KEY" \
  -H "Content-type: application/json" \
  -d "{\"allowed_origins\": [\"$ORIGIN\"]}" | jq . 2>/dev/null || true

echo ""
echo "Done. Reload the extension in Chrome (chrome://extensions) and try signing in again."
