# own small repositories, the real gate, invented input
R=/home/user/Parent-plus-; mk(){ D=$(mktemp -d); T=$(mktemp -d); cd $D; git init -q -b work; git config user.name t; git config user.email t@e.com; mkdir -p .claude/hooks tests node_modules; cp $R/.claude/hooks/{quality-gate.sh,quality-gate.mjs,token-guard.mjs} .claude/hooks/; echo '{}' > node_modules/.package-lock.json
printf 'node_modules\n.env*\n' > .gitignore; echo one > code.ts; echo t > a.md; echo "import{readFileSync}from'node:fs';readFileSync('a.md')" > tests/r.test.ts
echo '{"scripts":{"check":"npm run typecheck && npm run check:docs","typecheck":"bash t.sh","check:docs":"true"}}' > package.json; echo '! grep -q bad code.ts' > t.sh
git add -A; git commit -qm base; git update-ref refs/remotes/origin/pilot/development HEAD; }
end(){ echo "{\"session_id\":\"s\",\"transcript_path\":\"$T/t.jsonl\"}" | CLAUDE_PROJECT_DIR=$D TMPDIR=${TD:-$T} timeout ${LIM:-60} bash .claude/hooks/quality-gate.sh 2>$T/err >/dev/null; c=$?; echo "  exit $c | $(grep -v '^>' $T/err | grep -o 'NOT CHECKED[^.]*\|FAILED[^.]*\|NOT PASSED[^.]*\|round.*of [0-9]*)\|Error: [^ ]*' | tr '\n' ' ' | cut -c1-230)"; }
use(){ echo "{\"message\":{\"usage\":{\"input_tokens\":$1}}}" > $T/t.jsonl; }
echo "T1 refused at 325k, then the session passes 330k"; mk; echo bad > code.ts; use 325000; end; use 331000; end; end
echo "T2 a step leaves a helper behind that keeps the output open"; mk; echo two > code.ts; echo 'setsid sleep 25 & true' > t.sh; s=$(date +%s); QUALITY_GATE_MINUTES=0.1 end; echo "  took $(( $(date +%s)-s ))s with a limit of 6s"
echo "T3 folder for temporary files gone"; mk; echo bad > code.ts; for i in 1 2 3 4 5 6 7; do TD=/nonexistent end; done
echo "T4 temporary folder full"; mk; echo bad > code.ts; M=$(mktemp -d); mount -t tmpfs -o size=64k tmpfs $M && { dd if=/dev/zero of=$M/fill bs=1k count=200 2>/dev/null; for i in 1 2 3 4 5 6 7; do TD=$M end; done; umount $M; }
echo "T5 nothing changed, packages missing"; mk; rm -r node_modules; end
echo "T6 lock of a killed run / empty lock"; mk; echo two > code.ts; mkdir -p .git/quality-gate; echo 999999 > .git/quality-gate/running; end; echo three > code.ts; : > .git/quality-gate/running; LIM=8 end
echo "T7 merge conflict open"; mk; git switch -qc b; echo b > code.ts; git commit -qam b; git switch -q work; echo c > code.ts; git commit -qam c; git merge b >/dev/null 2>&1; echo 'bad <<<' >> code.ts; end
echo "T8 staged good, working copy bad"; mk; echo good > code.ts; git add code.ts; echo bad > code.ts; end
echo "T9 bad file marked skip-worktree"; mk; git update-index --skip-worktree code.ts; echo bad > code.ts; end
echo "T10 gate file damaged"; mk; echo bad > code.ts; echo 'syntax(' > .claude/hooks/quality-gate.mjs; end; end
echo "T11 text deleted / renamed code to md"; mk; git mv code.ts code.md; end
echo "T12 garbage input"; mk; echo bad > code.ts; echo 'not json' | CLAUDE_PROJECT_DIR=$D TMPDIR=$T bash .claude/hooks/quality-gate.sh 2>/dev/null; echo "  exit $?"
echo "T13 two at once"; mk; echo two > code.ts; echo 'echo x >> ../ran-$$P; sleep 2' > t.sh; echo "echo x >> $T/ran; sleep 2" > t.sh; (end) & (end) & wait; echo "  runs: $(wc -l < $T/ran)"
