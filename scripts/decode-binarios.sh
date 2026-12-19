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
