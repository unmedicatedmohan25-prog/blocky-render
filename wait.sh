# bash wait.sh "<commit message>"  -> push, wait for the cloud run, print result
R=unmedicatedmohan25-prog/blocky-render; git add -A; git commit -qm "$1

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"; git push -q origin explainers/707 2>/dev/null; S=$(git rev-parse HEAD); sleep 10; for i in $(seq 9); do I=$(gh run list -R $R -c $S --json databaseId -q '.[0].databaseId'); [ -n "$I" ] && break; sleep 5; done
for i in $(seq 150); do s=$(gh run view $I -R $R --json status,conclusion -q '.status+" "+.conclusion'); case "$s" in completed*) break;; esac; sleep 20; done; echo "$I $s"
