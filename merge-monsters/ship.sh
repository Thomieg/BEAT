#!/bin/sh
# Copy the files the website serves into a clone of JoM and stamp them: ./ship.sh ../../jom
set -e; cd "$(dirname "$0")"; to=$(cd "$1" && pwd)
./build.sh; code="index.html style.css app.webmanifest build.html builder.css build.webmanifest $(ls *.js)"; art=$(cd "$to" && find art -type f ! -path 'art/hd/*' | sort); hd=$(ls art/hd/*.webp 2>/dev/null || true); [ -f art/splat.webp ]
# art/hd belongs to New Graphics: copied, but left out of version.json so only phones that use it download it
# The build number in the cog menu: its last part goes up by one (0.7.01, 0.7.02 ...; set a new 0.8.01 by hand in index.html) whenever something changed since the last ship
num() { sed -n 's/.*id="build">Build \([0-9.]*\)<.*/\1/p' "$1"; }
was=$(num "$to/index.html"); now=$(num index.html); same=1; for f in $code $art $hd; do cmp -s "$f" "$to/$f" || same=0; done
if [ $same = 0 ] && [ "$was" = "$now" ]; then n=${now##*.}; new="${now%.*}.$(printf %02d $((${n#0} + 1)))"; sed -i "s/id=\"build\">Build [0-9.]*</id=\"build\">Build $new</" index.html; now=$new; ./build.sh; fi; echo "Build $now"
for f in $code $art $hd; do mkdir -p "$to/$(dirname "$f")"; cp "$f" "$to/$f"; done; cd "$to"
v=$(cat $code $art | sha1sum | cut -c1-10); printf '{"v":"%s","files":[%s]}\n' "$v" "$(for f in $code $art; do case $f in index.html) ;; *) printf '"%s",' "$f";; esac; done | sed 's/,$//')" > version.json; cat version.json
