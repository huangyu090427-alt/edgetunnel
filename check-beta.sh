#!/bin/bash
# Run at the root of a development archive. No class data needed.
set -euo pipefail
mkdir -p proof ../shared
npm test >proof/test.log 2>&1
python3 preview/build.py
python3 -u preview/travel.py ../shared/Shitu-4.0-Beta1.html >proof/journey.log 2>&1
python3 -u preview/test.py >proof/ui.log 2>&1
node preview/compact.mjs | tee proof/size.log >>proof/ui.log
test "$(wc -c < ../shared/Shitu-Beta1.html)" -lt 10485760
python3 -u preview/alpha5.py | tee proof/compact.log >>proof/ui.log
python3 -u preview/touch.py >proof/touch.log 2>&1
python3 -u smoke.py >proof/smoke.log 2>&1
echo 'PASS suite, full and compact HTML, touch emulation and server browser tests'
