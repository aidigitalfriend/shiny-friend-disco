#!/bin/bash
# Admin Dashboard Theme Update Script
# Updates: navy backgrounds, sky-blue accents, brighter text for readability

cd /Users/onelastai/Downloads/shiny-friend-disco

FILES=$(find frontend/app/admin/dashboard -name "*.tsx" -type f)

echo "Target files:"
echo "$FILES" | wc -l

# === STEP 1: Background colors ===
echo "Step 1: Backgrounds..."
for f in $FILES; do
  sed -i '' 's/bg-\[#0a0a0c\]/bg-[#060B18]/g' "$f"
  sed -i '' 's/bg-\[#080808\]/bg-[#060B18]/g' "$f"
  sed -i '' 's/bg-\[#0d0d10\]/bg-[#0A1128]/g' "$f"
  sed -i '' 's/bg-\[#111113\]/bg-[#0F1A2E]/g' "$f"
done

# === STEP 2: Border colors (compound first) ===
echo "Step 2: Borders..."
for f in $FILES; do
  sed -i '' 's/border-slate-200 dark:border-white\/\[0\.06\]/border-sky-500\/10/g' "$f"
  sed -i '' 's/border-slate-200 dark:border-white\/\[0\.08\]/border-sky-500\/15/g' "$f"
  sed -i '' 's/hover:border-white\/\[0\.1\]/hover:border-sky-500\/25/g' "$f"
  sed -i '' 's/border-white\/\[0\.06\]/border-sky-500\/10/g' "$f"
  sed -i '' 's/border-white\/\[0\.08\]/border-sky-500\/15/g' "$f"
  sed -i '' 's/border-white\/\[0\.1\]/border-sky-500\/20/g' "$f"
  sed -i '' 's/border-white\/\[0\.03\]/border-slate-700\/30/g' "$f"
done

# === STEP 3: Hover/active backgrounds (compound first) ===
echo "Step 3: Hover/active backgrounds..."
for f in $FILES; do
  sed -i '' 's/bg-slate-50 dark:bg-white\/\[0\.02\]/bg-sky-500\/5/g' "$f"
  sed -i '' 's/bg-slate-100 dark:bg-white\/\[0\.02\]/bg-sky-500\/5/g' "$f"
  sed -i '' 's/bg-slate-100 dark:bg-white\/\[0\.03\]/bg-[#0A1128]/g' "$f"
  sed -i '' 's/bg-slate-100 dark:bg-white\/5/bg-sky-500\/10/g' "$f"
  sed -i '' 's/hover:bg-white\/\[0\.02\]/hover:bg-sky-500\/5/g' "$f"
  sed -i '' 's/hover:bg-white\/\[0\.04\]/hover:bg-sky-500\/[0.08]/g' "$f"
  sed -i '' 's/hover:bg-white\/\[0\.06\]/hover:bg-sky-500\/10/g' "$f"
  sed -i '' 's/bg-white\/\[0\.02\]/bg-sky-500\/5/g' "$f"
  sed -i '' 's/bg-white\/\[0\.03\]/bg-[#0A1128]/g' "$f"
  sed -i '' 's/bg-white\/5/bg-sky-500\/10/g' "$f"
done

# === STEP 4: Violet → Sky accent ===
echo "Step 4: Violet → Sky..."
for f in $FILES; do
  sed -i '' 's/from-violet-600 to-cyan-600/from-sky-600 to-cyan-500/g' "$f"
  sed -i '' 's/hover:from-violet-500 hover:to-cyan-500/hover:from-sky-400 hover:to-cyan-400/g' "$f"
  sed -i '' 's/from-violet-500 to-cyan-500/from-sky-500 to-cyan-400/g' "$f"
  sed -i '' 's/violet-500\/10/sky-500\/10/g' "$f"
  sed -i '' 's/violet-500\/20/sky-500\/20/g' "$f"
  sed -i '' 's/violet-500\/50/sky-500\/50/g' "$f"
  sed -i '' 's/violet-400/sky-400/g' "$f"
  sed -i '' 's/border-violet-500/border-sky-500/g' "$f"
done

# === STEP 5: Text colors ===
echo "Step 5: Text colors..."
for f in $FILES; do
  sed -i '' 's/hover:text-slate-900 dark:hover:text-white/hover:text-white/g' "$f"
  sed -i '' 's/text-slate-900 dark:text-white/text-white/g' "$f"
  sed -i '' 's/text-gray-600/text-slate-500/g' "$f"
  sed -i '' 's/text-gray-500/text-slate-400/g' "$f"
  sed -i '' 's/text-gray-400/text-slate-400/g' "$f"
  sed -i '' 's/text-gray-300/text-slate-300/g' "$f"
  sed -i '' 's/placeholder-gray-600/placeholder-slate-500/g' "$f"
  sed -i '' 's/bg-slate-400 dark:bg-black\/60/bg-black\/60/g' "$f"
  sed -i '' 's/scrollbar-thumb-white\/5/scrollbar-thumb-slate-700/g' "$f"
done

# === STEP 6: Chart colors ===
echo "Step 6: Chart colors..."
for f in $FILES; do
  sed -i '' "s/fill: '#6b7280'/fill: '#94a3b8'/g" "$f"
  sed -i '' "s/fill: '#9ca3af'/fill: '#cbd5e1'/g" "$f"
  sed -i '' "s/background: '#1a1a1d'/background: '#0F1A2E'/g" "$f"
  sed -i '' "s/border: '1px solid rgba(255,255,255,0.1)'/border: '1px solid rgba(14,165,233,0.15)'/g" "$f"
  sed -i '' "s/stroke=\"rgba(255,255,255,0.04)\"/stroke=\"rgba(14,165,233,0.08)\"/g" "$f"
done

echo ""
echo "=== VERIFICATION ==="
echo "New bg-[#060B18] count:"
grep -rc "bg-\[#060B18\]" frontend/app/admin/dashboard/ 2>/dev/null | tail -1
echo "New border-sky-500 count:"
grep -rc "border-sky-500" frontend/app/admin/dashboard/ 2>/dev/null | tail -1
echo "Old bg-[#0a0a0c] remaining:"
grep -rc "bg-\[#0a0a0c\]" frontend/app/admin/dashboard/ 2>/dev/null | tail -1
echo "Old bg-[#111113] remaining:"
grep -rc "bg-\[#111113\]" frontend/app/admin/dashboard/ 2>/dev/null | tail -1
echo "Old violet-400 remaining:"
grep -rc "violet-400" frontend/app/admin/dashboard/ 2>/dev/null | tail -1
echo "Old text-gray-400 remaining:"
grep -rc "text-gray-400" frontend/app/admin/dashboard/ 2>/dev/null | tail -1

echo ""
echo "DONE!"
