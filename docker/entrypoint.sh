#!/bin/sh
# Startet als root nur, um /data vorzubereiten. Migrationen und App laufen als User "app".
set -e
mkdir -p /data/fotos /data/skripte
if [ "$(id -u)" = "0" ]; then
  chown -R app:app /data
  exec setpriv --reuid=app --regid=app --init-groups env HOME=/home/app "$0" "$@"
fi
cd /migrate
node node_modules/prisma/build/index.js migrate deploy --config prisma.config.mjs
cd /app
exec node server.js
