R=unmedicatedmohan25-prog/blocky-render; git add -A; git commit -qm "$1

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"; git push -q -f origin HEAD:refs/heads/explainers/707-film 2>/dev/null; S=$(git rev-parse HEAD); sleep 12; for i in $(seq 9); do I=$(gh run list -R $R -c $S -w explainer-film --json databaseId -q '.[0].databaseId'); [ -n "$I" ] && break; sleep 5; done
echo RUN $I; for i in $(seq 420); do s=$(gh run view $I -R $R --json status,conclusion -q '.status+" "+.conclusion'); case "$s" in completed*) break;; esac; sleep 30; done; echo "$I $s"; gh run view $I -R $R --log 2>/dev/null | grep -oE "[0-9]+ frames, avg.*|Error.*|Assert.*" | sort | uniq -c | head -40
