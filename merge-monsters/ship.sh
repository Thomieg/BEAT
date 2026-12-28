#!/bin/sh
# Copy the files the website serves into a clone of JoM and stamp them: ./ship.sh ../../jom
set -e; cd "$(dirname "$0")"; to=$(cd "$1" && pwd)
code="index.html style.css app.webmanifest $(ls *.js)"; art=$(cd "$to" && find art -type f | sort); [ -f art/splat.webp ]
# The build number in the cog menu: its last part goes up by one (0.6.1, 0.6.2 ...; set a new 0.7 by hand in index.html) whenever something changed since the last ship
num() { sed -n 's/.*id="build">Build \([0-9.]*\)<.*/\1/p' "$1"; }
was=$(num "$to/index.html"); now=$(num index.html); same=1; for f in $code $art; do cmp -s "$f" "$to/$f" || same=0; done
if [ $same = 0 ] && [ "$was" = "$now" ]; then new="${now%.*}.$((${now##*.} + 1))"; sed -i "s/id=\"build\">Build [0-9.]*</id=\"build\">Build $new</" index.html; now=$new; fi; echo "Build $now"
for f in $code $art; do mkdir -p "$to/$(dirname "$f")"; cp "$f" "$to/$f"; done; cd "$to"
v=$(cat $code $art | sha1sum | cut -c1-10); printf '{"v":"%s","files":[%s]}\n' "$v" "$(for f in $code $art; do case $f in index.html) ;; *) printf '"%s",' "$f";; esac; done | sed 's/,$//')" > version.json; cat version.json
