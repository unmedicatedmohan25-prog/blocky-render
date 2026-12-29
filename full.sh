# quick small local look: bash pv.sh bus gear [pct] [spp]
PCT=${3:-25} SPP=${4:-16} THREADS=3 timeout 1500 "/c/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup --python-exit-code 1 -P $1.py -- $2 2>&1 | grep -E "Error|error|line|RENDER|Traceback|^[A-Z][a-z]+Error" | tail -20
