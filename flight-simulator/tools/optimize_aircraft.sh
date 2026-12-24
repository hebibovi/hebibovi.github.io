#!/usr/bin/env bash
# Sketchfab GLB modelini oyun üçün hazırlayır:
#  1) KHR_materials_pbrSpecularGlossiness → metal/roughness (istənilən three.js versiyası oxusun)
#  2) bütün teksturaları maksimum 2048x2048-ə (2K) endirir
# Ölçü/istiqamət dəyişmir: bunu oyun özü edir (index.html → fitModel).
#
# İstifadə:
#   flight-simulator/tools/optimize_aircraft.sh ~/Downloads/a320-200_with_cockpit_ver_viii.glb flight-simulator/assets/aircraft/A320.glb
#   flight-simulator/tools/optimize_aircraft.sh ~/Downloads/delta_airlines_airbus_a350-900.glb  flight-simulator/assets/aircraft/A350.glb
set -euo pipefail
src="$1"; dst="$2"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
GT="npx -y @gltf-transform/cli@4"
$GT metalrough "$src" "$tmp/a.glb" || cp "$src" "$tmp/a.glb"   # spec/gloss yoxdursa olduğu kimi
$GT resize "$tmp/a.glb" "$dst" --width 2048 --height 2048
ls -lh "$src" "$dst"
