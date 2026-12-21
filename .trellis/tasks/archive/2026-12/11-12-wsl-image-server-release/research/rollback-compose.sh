#!/bin/bash
set -euo pipefail
PREV=9946f38b2d434f429e968c7bdaaff9f1d49e4df1
FRONT=81b7d14cacaaf90c5e10a90ff26b539ff8dd620a
OLD=/opt/career-sprout/releases/$PREV/deploy/career-sprout
OVR=/opt/career-sprout/releases/$FRONT/frontend.override.yml
sudo docker compose --env-file "$OLD/career-sprout.env" -f "$OLD/compose.yml" -f "$OVR" up -d
sudo docker compose --env-file "$OLD/career-sprout.env" -f "$OLD/compose.yml" -f "$OVR" ps
echo ROLLBACK_STARTED
