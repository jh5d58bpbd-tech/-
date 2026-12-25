#!/bin/bash
# 通信サーバーの検査43項目。毎回まっさらな場所で動かす（前の状態が残ると、合言葉の総当たり止めで落ちる）
cd "$(dirname "$0")/.."; [ -x node_modules/.bin/wrangler ] || npm ci --silent; D=$(mktemp -d); cp -r server viewer package.json wrangler.jsonc $D; ln -s $PWD/node_modules $D/node_modules; cd $D
node_modules/.bin/wrangler dev --port 8793 --var OWNER_KEY:test-owner-key-123 >log 2>&1 & P=$!
for i in $(seq 40); do curl -so /dev/null localhost:8793/ && break; sleep 1; done; node server/test.mjs http://localhost:8793 | tail -${1:-4}; r=${PIPESTATUS[0]}; kill $P; exit $r
