#!/usr/bin/env bash
# Télécharge l'illustration titre déjà générée avec Kling (lien valable 24 h).
cd "$(dirname "$0")" && mkdir -p out
curl -sSL -o out/titre.png "https://s15-kling.klingai.com/klingai-stream-sgp/kling/agent/3e9d7f7ba8a3f28c04d0503a44fcf88a_c2pa_59c2d84ff001daa7a8888c53.png?x-kcdn-pid=112372"
