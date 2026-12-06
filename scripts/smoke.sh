#!/usr/bin/env bash
# Smoke test for a deployed MCP server over Streamable HTTP.
#   scripts/smoke.sh <base-url> [expected-tool] [read-only-tool]
# Checks /healthz, the MCP initialize handshake, tools/list (optionally that a named tool exists)
# and, if given, one read-only tool call that must succeed. Exits non-zero on any failure.
# Extra request headers (e.g. auth for an external check) come from SMOKE_HEADERS, one per line.
set -euo pipefail

BASE="${1:?usage: smoke.sh <base-url> [expected-tool] [read-only-tool]}"
EXPECT_TOOL="${2:-}"
READ_TOOL="${3:-}"
MCP_PATH="${MCP_PATH:-/mcp}"

hdrs=(-H "content-type: application/json" -H "accept: application/json, text/event-stream")
while IFS= read -r h; do [[ -n "$h" ]] && hdrs+=(-H "$h"); done <<< "${SMOKE_HEADERS:-}"

fail() { echo "SMOKE FAIL: $*" >&2; exit 1; }
rpc() { curl -fsS --max-time 20 -X POST "$BASE$MCP_PATH" "${hdrs[@]}" -d "$1"; }

health=$(curl -fsS --max-time 10 "${hdrs[@]:4}" "$BASE/healthz" 2>/dev/null || true)
[[ "$health" == "ok" ]] || fail "/healthz returned '${health}'"
echo "ok   /healthz"

init=$(rpc '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"smoke","version":"1"}}}') || fail "initialize request failed"
grep -q '"serverInfo"' <<< "$init" || fail "initialize returned no serverInfo"
echo "ok   initialize"

tools=$(rpc '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}') || fail "tools/list request failed"
count=$(grep -o '"name":"[A-Za-z0-9_]*","inputSchema"' <<< "$tools" | wc -l)
(( count > 0 )) || fail "tools/list returned no tools"
echo "ok   tools/list ($count tools)"
if [[ -n "$EXPECT_TOOL" ]]; then
  grep -q "\"name\":\"$EXPECT_TOOL\"" <<< "$tools" || fail "expected tool '$EXPECT_TOOL' missing"
  echo "ok   tool present: $EXPECT_TOOL"
fi

if [[ -n "$READ_TOOL" ]]; then
  call=$(rpc "{\"jsonrpc\":\"2.0\",\"id\":3,\"method\":\"tools/call\",\"params\":{\"name\":\"$READ_TOOL\",\"arguments\":{}}}") || fail "$READ_TOOL request failed"
  grep -q '"result"' <<< "$call" || fail "$READ_TOOL returned no result"
  grep -q '"isError":true' <<< "$call" && fail "$READ_TOOL returned an error: $(head -c 300 <<< "$call")"
  echo "ok   $READ_TOOL (live round trip to the backend)"
fi
echo "SMOKE PASS"
