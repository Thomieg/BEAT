#!/bin/sh
# Copy the files the website serves into a clone of JoM and stamp them: ./ship.sh ../../jom
set -e; cd "$(dirname "$0")"; to=$(cd "$1" && pwd)
code="index.html style.css app.webmanifest $(ls *.js)"; art=$(cd "$to" && find art -type f | sort); [ -f art/splat.webp ]
for f in $code $art; do mkdir -p "$to/$(dirname "$f")"; cp "$f" "$to/$f"; done; cd "$to"
v=$(cat $code $art | sha1sum | cut -c1-10); printf '{"v":"%s","files":[%s]}\n' "$v" "$(for f in $code $art; do case $f in index.html) ;; *) printf '"%s",' "$f";; esac; done | sed 's/,$//')" > version.json; cat version.json
