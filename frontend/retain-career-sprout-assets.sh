#!/bin/sh
set -eu
umask 022
mkdir -p /var/cache/career-sprout/assets
cp -nR /usr/share/nginx/html/career-sprout/assets/. /var/cache/career-sprout/assets/
chmod 0755 /var/cache
chmod -R a+rX /var/cache/career-sprout
