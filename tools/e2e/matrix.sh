#!/usr/bin/env bash
# 0.45.0 (E5): the cross-browser subset (start, play, saves, transfer, UI 0.45, accessibility) on each engine.
# Usage: bash tools/e2e/matrix.sh [chromium webkit firefox]   (against npx vite preview --port 4173)
# An engine whose browser is not installed is reported as SKIP — nothing is installed by this script.
# A pass on Chromium says nothing about Safari: WebKit must pass here (and on a real iPhone, docs/DEVICE_TESTING.md).
cd "$(dirname "$0")/../.."
out=${E2E_OUT:-/tmp/empires-e2e-matrix}; mkdir -p $out
engines=${*:-chromium webkit firefox}
suites="launch play saves compact persistence transfer menu ui045"
for e in $engines; do
  for s in $suites; do
    EMPIRES_BROWSER=$e node tools/e2e/$s.cjs http://localhost:4173 $out/$e-$s > $out/$e-$s.log 2>&1
    code=$?
    if [ $code -eq 0 ]; then echo "OK   $e $s $(tail -1 $out/$e-$s.log)"
    elif [ $code -eq 3 ]; then echo "SKIP $e (browser not installed)"; break
    else echo "FAIL $e $s $(grep -c FAIL $out/$e-$s.log)"; fi
  done
done
