#!/bin/sh
# build.html, the Level Builder, is index.html with its own name, icon and one more style sheet: ./build.sh (ship.sh runs it too)
set -e; cd "$(dirname "$0")"
sed -e 's/<html lang="en">/<html lang="en" data-build="home">/' -e 's#<title>[^<]*</title>#<title>Level Builder</title>#' -e '/name="claude:search"/d' -e 's/\(apple-mobile-web-app-title" content="\)[^"]*/\1Level Builder/' -e 's/app.webmanifest/build.webmanifest/' -e 's#art/icon-180.png#art/build-180.png#g' -e 's#<link rel="stylesheet" href="style.css">#&\n<link rel="stylesheet" href="builder.css">#' index.html > build.html
sed -e 's/"Jar of Weirdos"/"Level Builder"/g' -e 's#"id": "./"#"id": "./build.html"#' -e 's#"start_url": "./"#"start_url": "./build.html"#' -e 's#art/icon-#art/build-#g' app.webmanifest > build.webmanifest
