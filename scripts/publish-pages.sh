#!/bin/sh
# نشر الموقع على gh-pages.
#
# مهم: البناء بيطلع dist/client/_shell.html بس — مفيش index.html ولا 404.html.
# لازم الاتنين يتعملوا نسخة من الـ shell، وإلا الموقع بيرجع 404 على طول
# (حصل مرة، والـ rsync --delete مسح index.html القديم).
#
# الاستخدام:  ./scripts/publish-pages.sh /tmp/pub
set -e

OUT="${1:-/tmp/pub}"
BASE="${PAGES_BASE:-/salati-v2/}"

PAGES_BASE="$BASE" npm run build:pages

rsync -a --delete \
  --exclude='.git' --exclude='.nojekyll' --exclude='index.html' --exclude='404.html' \
  dist/client/ "$OUT/"

cp dist/client/_shell.html "$OUT/index.html"
cp dist/client/_shell.html "$OUT/404.html"

echo "copied. commit and push $OUT to gh-pages:"
echo "  cd $OUT && git add -A && git commit -m 'Publish' && git push origin HEAD:gh-pages"
