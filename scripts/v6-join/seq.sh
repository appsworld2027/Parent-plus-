for r in "$@"; do git merge --no-edit -q origin/$r >/dev/null 2>&1; u=$(git diff --name-only --diff-filter=U); [ -z "$u" ] && { echo "ok $r"; continue; }
 if echo "$u" | grep -q copy-seed; then echo '[]' > public/admin/copy-seed.json; git add public/admin/copy-seed.json; fi
 if echo "$u" | grep -q TRACE.csv; then echo "TRACE theirs in $r"; python3 $J/theirs.py docs/product/coach-v6/TRACE.csv; git add docs/product/coach-v6/TRACE.csv; u=$(git diff --name-only --diff-filter=U); [ -z "$u" ] && { git commit -qm "Merge $r"; echo "ok $r"; continue; }; fi
 if echo "$u" | grep -q "05-DECISIONS.md"; then python3 $J/both.py docs/product/coach-v6/05-DECISIONS.md >/dev/null; git add docs/product/coach-v6/05-DECISIONS.md; u=$(git diff --name-only --diff-filter=U); fi
 o=$(echo "$u" | grep -v "copy-seed")
 if [ "$o" = "docs/engineering/DATABASE_CHANGES.md" ]; then sed -i '/^<<<<<<< /d;/^>>>>>>> /d;s/^=======$//' $o; o=""; fi
 if [ -z "$o" ]; then node scripts/build-copy-seed.mjs >/dev/null; git add -A; git commit -qm "Merge $r into v6/integration"; echo "ok* $r"; continue; fi
 echo "$r CONFLICT:" $o; git diff $o | cut -c1-600 | head -260; break; done
