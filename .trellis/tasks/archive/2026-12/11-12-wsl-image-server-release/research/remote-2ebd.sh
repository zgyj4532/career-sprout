#!/bin/bash
set -u
echo "=== release 2ebd ==="
sudo find /opt/career-sprout/releases/2ebd263b785676685d34fb073499520f21fc36b0 -printf '%M %s %p\n' | sort
echo "=== private 2ebd names ==="
sudo find /opt/career-sprout/private/2ebd263b785676685d34fb073499520f21fc36b0 -printf '%M %s %f\n' | sort
echo "=== override ==="
sudo cat /opt/career-sprout/releases/81b7d14cacaaf90c5e10a90ff26b539ff8dd620a/frontend.override.yml
echo "=== private 9946 names ==="
sudo find /opt/career-sprout/private/9946f38b2d434f429e968c7bdaaff9f1d49e4df1 -printf '%M %s %f\n' | sort
