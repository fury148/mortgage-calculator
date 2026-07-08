#!/bin/sh
set -e

# The named volume mounted at /data may be root-owned on first creation;
# fix it up, then drop from root to the unprivileged app user for everything else.
mkdir -p /data
chown -R nextjs:nodejs /data

exec gosu nextjs sh -c './node_modules/.bin/prisma migrate deploy && exec node server.js'
