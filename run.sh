# bash run.sh <shot> : renders $FR (frames a-b) or $TS (still positions) of one shot into raw/
PY=python; python3 -c 1 2>/dev/null && PY=python3; S=$($PY -c "import json;print(json.load(open('shots.json'))['$1']['s'],end='')"); "${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.2/blender.exe}" -b --factory-startup --python-exit-code 1 -P $S.py -- $1
