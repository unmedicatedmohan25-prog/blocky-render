# bash push.sh "<message>" : push scene code, wait for the run, download sheets/film into run/
R=unmedicatedmohan25-prog/blocky-render; git add -A; git commit -qm "$1

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"; git push -q -f origin HEAD:refs/heads/explainers/para3d 2>&1 | grep -v remote: ; S=$(git rev-parse HEAD); sleep 12; for i in $(seq 9); do I=$(gh run list -R $R -c $S -w explainer-para --json databaseId -q '.[0].databaseId'); [ -n "$I" ] && break; sleep 5; done
echo RUN $I; for i in $(seq 480); do s=$(gh run view $I -R $R --json status,conclusion -q '.status+" "+.conclusion'); case "$s" in completed*) break;; esac; sleep 25; done; echo "$I $s"; rm -rf run/$I; gh run download $I -R $R -n film -D run/$I; ls run/$I; gh run view $I -R $R --log 2>/dev/null | grep -oE "RESULT.*|[A-Za-z]*Error.*|line [0-9]+, in .*|[0-9]+ frames of.*" | sort | uniq -c | head -60
