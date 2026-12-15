set -e
api=${API_URL:-http://127.0.0.1:3001}
out=.vercel/output
VITE_SHOW_PLACEHOLDERS=true npx vite build
rm -rf $out
mkdir -p $out/static/api/event-photos
cp -r dist/. $out/static/
for path in products categories store session events; do
  curl -fsS "$api/api/$path" -o "$out/static/api/$path"
done
for id in $(grep -oE '"id":"[0-9a-f-]{36}"' "$out/static/api/events" | cut -d'"' -f4 | sort -u); do
  curl -fsS "$api/api/event-photos/$id" -o "$out/static/api/event-photos/$id"
done
echo '{"version":3,"routes":[{"src":"/api/event-photos/.*","headers":{"content-type":"image/jpeg"},"continue":true},{"src":"/api/(?!event-photos/).*","headers":{"content-type":"application/json","cache-control":"no-store"},"continue":true},{"handle":"filesystem"},{"src":"/api/.*","status":404},{"src":"/.*","dest":"/index.html"}]}' > $out/config.json
