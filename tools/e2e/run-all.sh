#!/usr/bin/env bash
# Runs every e2e in series against the preview server (npx vite preview --port 4173). Usage: bash tools/e2e/run-all.sh
cd "$(dirname "$0")/../.."
out=${E2E_OUT:-/tmp/empires-e2e-all}; rm -rf $out; mkdir -p $out
for s in play camera collection contracts debt decor desktop events expansion fame features identity interactions launch pause persistence products profiles progression relations roles routines scope sequels industry bigproduction marketing creative teams2 twogames research tree finance label crew business saves catalog timeline community deals platforms sound story style team tutorial menu moves editor lessons funds postpone topics movereq layouts wizard computers navigation hr transfer tabletop pets petcare compact ui045 uxgoals hardware economy b1 b3 b4 b5 b6 b7 b8 rotatetip wallart gamenames acquire railfit sales activities fans plancontrols insight; do
  if node tools/e2e/$s.cjs http://localhost:4173 $out/$s > $out/$s.log 2>&1; then echo "OK $s $(tail -1 $out/$s.log)"; else echo "FAIL $s $(grep -c FAIL $out/$s.log)"; fi
done
# UI audit regression (0.35.0): three representative sizes (laptop, phone landscape, small phone portrait); fails on any issue.
node tools/e2e/audit.cjs http://localhost:4173 $out/audit laptop,phoneL,smallP > $out/audit.log 2>&1; echo "audit $? $(tail -1 $out/audit.log)"
# The public web build with the .htaccess headers (CSP), offline and updates (0.39.0): needs `npm run build` first.
node tools/e2e/webprod.cjs dist $out/webprod > $out/webprod.log 2>&1; echo "webprod $? $(tail -1 $out/webprod.log)"
node tools/e2e/firstminutes.cjs http://localhost:4173 $out/fm > $out/fm.log 2>&1; echo "firstminutes $? $(grep -i 'errors' $out/fm.log | tail -1)"
echo DONE
