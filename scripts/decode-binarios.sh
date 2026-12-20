#!/usr/bin/env bash
set -euo pipefail
cat binarios/parte-*.b64 | base64 -d > /tmp/mansao-binarios.zip
rm -rf /tmp/pkg && mkdir -p /tmp/pkg
python3 -m zipfile -e /tmp/mansao-binarios.zip /tmp/pkg
cd /tmp/pkg && sha256sum -c SHA256SUMS.txt
cd "$OLDPWD"
mkdir -p assets/models assets/intro
cp /tmp/pkg/assets/models/*.glb assets/models/
cp /tmp/pkg/assets/intro/abertura.mp4 assets/intro/abertura.mp4
ls -lh assets/models/protagonist.glb assets/intro/abertura.mp4
if ls binarios-armas/parte-*.b64 >/dev/null 2>&1; then
  cat binarios-armas/parte-*.b64 | base64 -d > /tmp/armas.zip
  rm -rf /tmp/pkg-armas && mkdir -p /tmp/pkg-armas
  python3 -m zipfile -e /tmp/armas.zip /tmp/pkg-armas
  cd /tmp/pkg-armas && sha256sum -c SHA256SUMS.txt
  cd "$OLDPWD"
  cp /tmp/pkg-armas/assets/models/*.glb assets/models/
  ls -lh assets/models/weapon-knife.glb assets/models/weapon-flame.glb
fi
