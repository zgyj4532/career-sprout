#!/bin/sh
set -eu
umask 022
mkdir -p /var/cache/career-sprout/assets
for entry in /usr/share/nginx/html/career-sprout/assets/*; do
  [ -e "$entry" ] || continue
  cp -nR "$entry" /var/cache/career-sprout/assets/
done
chmod 0755 /var/cache
chmod -R a+rX /var/cache/career-sprout
