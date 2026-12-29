# bash go.sh "<message>" '["scenes:shelves","hook:hook"]' [hd] [spp]  -> renders in the cloud, pictures land in ../slides/final
cd "$(dirname "$0")"; export PATH="$PATH:/c/Program Files/GitHub CLI"; R=unmedicatedmohan25-prog/blocky-render
for f in kit host hscenes scenes scenes_a dress hook extras alt hero2 baby worn heroset; do [ -f ../slides/$f.py ] && cp ../slides/$f.py .; done; echo "{\"ids\":$2,\"hd\":${3:-1.5},\"spp\":${4:-96},\"t\":$(date +%s)}" > job.json
grep -nEi "api[_-]?key|token|password|secret_|@gmail" *.py && { echo "STOP: check these lines"; exit 1; }
git add -A; git commit -qm "$1

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"; for z in 1 2 3 4; do timeout 60 git push -q -f origin HEAD:refs/heads/mm/stills && break; sleep 4; done; S=$(git rev-parse HEAD); sleep 10
for i in $(seq 12); do I=$(gh run list -R $R -c $S --json databaseId -q '.[0].databaseId'); [ -n "$I" ] && break; sleep 5; done; echo RUN $I
for i in $(seq 250); do s=$(gh run view $I -R $R --json status,conclusion -q '.status+" "+.conclusion'); case "$s" in completed*) break;; esac; sleep 6; done; echo "$I $s"
rm -rf run/$I; gh run download $I -R $R -D run/$I; mkdir -p ../slides/final; find run/$I -name '*.png' -exec cp {} ../slides/final/ \; ; ls -la ../slides/final; case "$s" in *success) ;; *) gh run view $I -R $R --log-failed | grep -E "Error|line [0-9]" | head -20;; esac
